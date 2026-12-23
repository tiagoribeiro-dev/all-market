import ProApplication from '@/lib/models/ProApplication';
import Proposal from '@/lib/models/Proposal';
import '@/lib/models/User'; // registers the model populate() needs
import { MAX_FREE_MONTHS, MAX_VOUCHERS } from '@/lib/referral';

type Person = { _id: unknown; name: string; email: string; role: string };
type Row = { _id: unknown; userId: Person | null; referredBy: Person | null };

// Rewards the owner still has to deliver: an approved Pro, invited by someone, who has
// sent a proposal. `capped` marks those over the programme's limits.
export async function dueRewards() {
    const active = { isDeleted: { $ne: true }, suspendedAt: null };
    const apps = await ProApplication.find({ status: 'approved', referredBy: { $exists: true }, referralReward: { $exists: false } })
        .select('userId referredBy')
        .populate({ path: 'userId', select: 'name email role', match: active })
        .populate({ path: 'referredBy', select: 'name email role', match: { ...active, role: { $in: ['client', 'pro'] } } })
        .sort({ reviewedAt: 1 })
        .lean<Row[]>();
    const valid = apps.filter((a) => a.userId && a.referredBy);
    const proposers = new Set((await Proposal.distinct('proId', { proId: { $in: valid.map((a) => a.userId!._id) }, removedAt: null })).map(String));
    const vouchers = await ProApplication.countDocuments({ referralReward: 'voucher' });
    const months = await ProApplication.aggregate<{ _id: unknown; n: number }>([
        { $match: { referralReward: 'month' } },
        { $group: { _id: '$referredBy', n: { $sum: 1 } } },
    ]);

    const rewards = valid
        .filter((a) => proposers.has(String(a.userId!._id)))
        .map((a) => {
            const reward = a.referredBy!.role === 'pro' ? ('month' as const) : ('voucher' as const);
            const given = reward === 'voucher' ? vouchers : (months.find((m) => String(m._id) === String(a.referredBy!._id))?.n ?? 0);
            return {
                id: String(a._id),
                reward,
                capped: given >= (reward === 'voucher' ? MAX_VOUCHERS : MAX_FREE_MONTHS),
                referrer: { name: a.referredBy!.name, email: a.referredBy!.email },
                invited: { name: a.userId!.name, email: a.userId!.email },
            };
        });
    return { rewards, vouchers };
}
