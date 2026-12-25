import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import ProApplication from '@/lib/models/ProApplication';
import User from '@/lib/models/User';

// GET: how many approved Pros there are per district — public, for the homepage map.
// Numbers only, never who they are (there is no Pro directory). Suspended and deleted
// accounts don't count.
export async function GET() {
    try {
        await dbConnect();
        const active = await User.distinct('_id', { role: 'pro', isDeleted: { $ne: true }, suspendedAt: null });
        const rows = await ProApplication.aggregate<{ _id: string; n: number }>([
            { $match: { status: 'approved', userId: { $in: active } } },
            { $group: { _id: '$district', n: { $sum: 1 } } },
        ]);
        return NextResponse.json(
            { districts: Object.fromEntries(rows.map((r) => [r._id, r.n])) },
            { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } }
        );
    } catch (error) {
        console.error('Error counting pros per district:', error);
        return NextResponse.json({ error: 'Failed to load coverage' }, { status: 500 });
    }
}
