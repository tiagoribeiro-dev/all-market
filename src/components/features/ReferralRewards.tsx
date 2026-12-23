'use client';

import { useEffect, useState } from 'react';
import { Check, Gift } from 'lucide-react';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { MAX_VOUCHERS, VOUCHER_EUR } from '@/lib/referral';

interface Reward {
  id: string;
  reward: 'voucher' | 'month';
  capped: boolean;
  referrer: { name: string; email: string };
  invited: { name: string; email: string };
}

// Admin: invite rewards to deliver by hand (see src/lib/referral.ts for the rules).
export default function ReferralRewards({ pt }: { pt: boolean }) {
  const [rewards, setRewards] = useState<Reward[] | null>(null);
  const [vouchers, setVouchers] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    fetch('/api/admin/referrals')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        setRewards(d.rewards);
        setVouchers(d.vouchers);
      })
      .catch(() => {
        setRewards((prev) => prev ?? []);
        setError(pt ? 'Não foi possível carregar as recompensas.' : 'Could not load the rewards.');
      });
  }, [pt, reload]);

  const deliver = async (id: string) => {
    setBusy(id);
    setError('');
    try {
      const res = await fetch(`/api/admin/referrals/${id}`, { method: 'PUT' });
      if (!res.ok) throw new Error(String(res.status));
    } catch {
      setError(pt ? 'Não foi possível guardar. Tenta de novo.' : 'Could not save. Please try again.');
    } finally {
      setBusy(null);
      setReload((n) => n + 1); // the limits may have changed for the other rows
    }
  };

  return (
    <section style={{ marginBottom: '48px' }}>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 800, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Gift size={22} color="var(--accent)" />
        {pt ? 'Recompensas de convites' : 'Invite rewards'}
      </h2>
      <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
        {pt
          ? `Convidados aprovados que já enviaram uma proposta. Entrega a recompensa e depois marca-a aqui. Vales entregues: ${vouchers} de ${MAX_VOUCHERS}.`
          : `Invited Pros who were approved and sent a proposal. Deliver the reward, then mark it here. Vouchers delivered: ${vouchers} of ${MAX_VOUCHERS}.`}
      </p>
      {error && <p role="alert" style={{ color: 'var(--error)', fontSize: '13px', marginBottom: '16px' }}>{error}</p>}
      {rewards === null ? (
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{pt ? 'A carregar...' : 'Loading...'}</p>
      ) : rewards.length === 0 ? (
        <Card hover={false} style={{ padding: '28px', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{pt ? 'Não há recompensas por entregar.' : 'No rewards to deliver.'}</p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {rewards.map((r) => (
            <Card key={r.id} variant="glass" hover={false} style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '13px', lineHeight: 1.6, wordBreak: 'break-word' }}>
                <div style={{ fontWeight: 700 }}>
                  {r.reward === 'voucher' ? (pt ? `Vale de ${VOUCHER_EUR} €` : `€${VOUCHER_EUR} voucher`) : pt ? '1 mês de Needer+' : '1 month of Needer+'}
                  {' → '}{r.referrer.name} ({r.referrer.email})
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  {pt ? 'Convidou' : 'Invited'} {r.invited.name} ({r.invited.email})
                </div>
              </div>
              {r.capped ? (
                <span style={{ fontSize: '13px', color: 'var(--text-tertiary)' }}>{pt ? 'Limite atingido' : 'Limit reached'}</span>
              ) : (
                <Button size="sm" loading={busy === r.id} disabled={busy !== null} onClick={() => deliver(r.id)} icon={<Check size={14} />}>
                  {pt ? 'Já entreguei' : 'Delivered'}
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
