import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import dbConnect from '@/lib/db';
import { dueRewards } from '@/lib/referralRewards';

// GET: invite rewards waiting to be delivered (admin only).
export async function GET() {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if ((session.user as { role: string }).role !== 'admin') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        await dbConnect();
        return NextResponse.json(await dueRewards());
    } catch (error) {
        console.error('Error listing invite rewards:', error);
        return NextResponse.json({ error: 'Failed to list rewards' }, { status: 500 });
    }
}
