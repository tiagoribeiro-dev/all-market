'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useLocale } from 'next-intl';
import { Copy, UserPlus } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { launchDistrictNames } from '@/lib/launch';
import { FOUNDING_PROS, MAX_FREE_MONTHS, MAX_VOUCHERS, VOUCHER_EUR } from '@/lib/referral';

// "Know a good professional? Invite them": the signed-in person's own invite link.
// Logged-out visitors (homepage) are sent to sign in and land on their profile, where
// this same card shows the link. Never shows how many Pros there are.
export default function InviteProCard({ style }: { style?: React.CSSProperties }) {
  const { data: session, status } = useSession();
  const locale = useLocale();
  const pt = locale === 'pt';
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);

  const user = session?.user as { id?: string; role?: string } | undefined;
  if (status === 'loading' || user?.role === 'admin') return null;

  const copy = async () => {
    const url = `${window.location.origin}/${locale}/pro?ref=${user!.id}`;
    setLink(url); // shown too, so it can be copied by hand if the clipboard is blocked
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const voucher = pt
    ? `recebes um vale de ${VOUCHER_EUR} € (há ${MAX_VOUCHERS} no total)`
    : `you get a €${VOUCHER_EUR} voucher (${MAX_VOUCHERS} available in total)`;
  const month = pt
    ? `ganhas 1 mês grátis quando o Needer+ abrir (até ${MAX_FREE_MONTHS} meses)`
    : `you get 1 free month when Needer+ opens (up to ${MAX_FREE_MONTHS} months)`;

  return (
    <Card
      variant="glass"
      hover={false}
      style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap', ...style }}
    >
      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', flex: '1 1 260px' }}>
        <UserPlus size={20} color="var(--accent)" style={{ flexShrink: 0, marginTop: '2px' }} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '2px' }}>
            {pt ? 'Conheces um bom profissional? Convida-o.' : 'Know a good professional? Invite them.'}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {pt
              ? `Estamos a escolher os primeiros ${FOUNDING_PROS} profissionais (para já, ${launchDistrictNames(true)}). Quando o teu convidado for aprovado e enviar a primeira proposta, `
              : `We are choosing the first ${FOUNDING_PROS} professionals (${launchDistrictNames(false)} for now). When the person you invite is approved and sends a first proposal, `}
            {user?.role === 'pro' ? month : voucher}.{' '}
            <Link href="/terms#convites" style={{ color: 'var(--accent)' }}>
              {pt ? 'Ver regras' : 'See the rules'}
            </Link>
          </div>
          {link && <div style={{ fontSize: '12px', marginTop: '6px', wordBreak: 'break-all', userSelect: 'all' }}>{link}</div>}
        </div>
      </div>
      {user?.id ? (
        <Button size="sm" onClick={copy} icon={<Copy size={13} />}>
          <span aria-live="polite">{copied ? (pt ? 'Copiado!' : 'Copied!') : pt ? 'Copiar convite' : 'Copy invite'}</span>
        </Button>
      ) : (
        <Link href={`/auth/login?callbackUrl=${encodeURIComponent(`/${locale}/profile`)}`} style={{ textDecoration: 'none' }}>
          <Button size="sm">{pt ? 'Entrar para convidar' : 'Sign in to invite'}</Button>
        </Link>
      )}
    </Card>
  );
}
