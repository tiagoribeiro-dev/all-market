import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/db';
import ProApplication from '@/lib/models/ProApplication';
import { isObjectId } from '@/lib/validation';
import { dueRewards } from '@/lib/referralRewards';

// PUT: record that the owner delivered this invite's reward (admin only). `id` is the
// invited Pro's application.
export async function PUT(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if ((session.user as { role: string }).role !== 'admin') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        const { id } = await params;
        if (!isObjectId(id)) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }

        await dbConnect();
        const due = (await dueRewards()).rewards.find((r) => r.id === id.toLowerCase());
        if (!due || due.capped) {
            return NextResponse.json({ error: 'This reward is not due' }, { status: 409 });
        }
        const res = await ProApplication.updateOne(
            { _id: id, referralReward: { $exists: false } },
            { $set: { referralReward: due.reward, referralRewardedAt: new Date() } }
        );
        if (!res.modifiedCount) {
            return NextResponse.json({ error: 'This reward is not due' }, { status: 409 });
        }
        return NextResponse.json({ message: 'Reward recorded' });
    } catch (error) {
        console.error('Error recording invite reward:', error);
        return NextResponse.json({ error: 'Failed to record reward' }, { status: 500 });
    }
}
