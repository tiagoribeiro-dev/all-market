import { NextResponse } from 'next/server';
import { z } from 'zod';
import { avatarUrl, isObjectId, parseBody, skills, text } from '@/lib/validation';

const updateUserSchema = z.object({
    name: text(80, 2).optional(),
    bio: text(1000, 0).optional(),
    skills: skills.optional(),
    locationLabel: text(80, 0).optional(),
    avatar: avatarUrl.optional(),
});
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { UTApi } from 'uploadthing/server';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/db';
import User from '@/lib/models/User';
import RequestModel from '@/lib/models/Request';
import Proposal from '@/lib/models/Proposal';
import ProApplication from '@/lib/models/ProApplication';
import Upload from '@/lib/models/Upload';

// GET: Public profile
export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await dbConnect();
        const { id } = await params;
        if (!isObjectId(id)) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }

        const user = await User.findById(id)
            .select('name role isVerified bio skills location locationLabel avatar ratings rating proCategory hasSponsoredSpot createdAt suspendedAt')
            .lean();

        if (!user || (user as { suspendedAt?: Date }).suspendedAt) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        return NextResponse.json({ user });
    } catch (error) {
        console.error('Error fetching user:', error);
        return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
    }
}

// PUT: Update own profile
export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = await params;
        if (!isObjectId(id)) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }
        const currentUser = session.user as { id: string };

        if (currentUser.id !== id) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        await dbConnect();

        const { data: updateData, error } = await parseBody(request, updateUserSchema);
        if (error) return error;

        const user = await User.findByIdAndUpdate(id, updateData, { new: true })
            .select('name role isVerified bio skills locationLabel avatar')
            .lean();

        return NextResponse.json({ message: 'Profile updated', user });
    } catch (error) {
        console.error('Error updating profile:', error);
        return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
    }
}

// DELETE: Erase own account (GDPR right to erasure)
//
// We anonymize in place rather than removing the document outright: other users'
// requests, proposals, messages, and reviews hold ObjectId references to this user
// (via populate('userId', ...) etc.), and the app doesn't defensively null-check
// those everywhere. A hard delete would leave dangling references and could crash
// pages that render e.g. request.userId.name. Anonymizing satisfies the erasure
// requirement (all personal data is gone) while keeping the app's data model intact.
export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = await params;
        if (!isObjectId(id)) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }
        const currentUser = session.user as { id: string };

        if (currentUser.id !== id) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        await dbConnect();

        // Unusable password — random UUID hashed, never given to anyone — plus the
        // isDeleted flag (checked in NextAuth's authorize()) means this account can
        // never log in again even if the hash were somehow guessed.
        const unusablePassword = await bcrypt.hash(randomUUID(), 12);

        const user = await User.findByIdAndUpdate(id, {
            name: 'Deleted User',
            email: `deleted-${id}@needer.invalid`,
            password: unusablePassword,
            phone: '',
            bio: '',
            skills: [],
            avatar: '',
            locationLabel: '',
            proCategory: '',
            isVerified: false,
            verificationStatus: 'none',
            verificationData: undefined,
            isDeleted: true,
        });

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        // The Pro application holds full name, NIF, birth date and phone: erased with the
        // account (as the Privacy Policy says).
        await ProApplication.deleteOne({ userId: id });

        // Don't leave this person's activity live under "Deleted User" — close out
        // anything that's still open on their behalf. Reuses existing enum values
        // ('closed' / 'rejected') rather than adding new ones the rest of the app
        // doesn't know how to render.
        await RequestModel.updateMany(
            { userId: id, status: { $in: ['open', 'accepted', 'in_progress'] } },
            { status: 'closed' }
        );
        await Proposal.updateMany(
            { proId: id, status: 'pending' },
            { status: 'rejected' }
        );

        // Photos: off every request (closed ones included), then the files themselves.
        // shortcut: if Uploadthing fails, the Upload records stay and the error is only
        // logged; retry from the daily cron if that ever happens.
        await RequestModel.updateMany({ userId: id }, { images: [] });
        const uploads = await Upload.find({ userId: id }).select('key').lean();
        if (uploads.length > 0) {
            try {
                const { success } = await new UTApi().deleteFiles(uploads.map((u) => u.key));
                if (!success) throw new Error('Uploadthing refused the deletion');
                await Upload.deleteMany({ userId: id });
            } catch (error) {
                // Message only: the full error object carries our Uploadthing API key.
                console.error(`Photos of deleted account ${id} are still stored:`, (error as Error).message);
            }
        }

        return NextResponse.json({ message: 'Account deleted' });
    } catch (error) {
        console.error('Error deleting account:', error);
        return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
    }
}
