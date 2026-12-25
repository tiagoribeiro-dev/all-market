'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { ArrowRight } from 'lucide-react';
import RequestGrid, { type RequestItem } from '@/components/features/RequestGrid';

// ─────────────────────────────────────────────────────────────────────────────
// LiveNeedsFeed — "what people need today"
// The homepage face of the reverse marketplace: the thing on display is DEMAND,
// not a directory of professionals. Pros scan this to find work to bid on.
// Public on purpose — GET /api/requests serves open requests without a session.
// ─────────────────────────────────────────────────────────────────────────────

const LIMIT = 10;

export default function LiveNeedsFeed() {
    const locale = useLocale() as 'pt' | 'en';
    const [items, setItems] = useState<RequestItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        fetch(`/api/requests?status=open&limit=${LIMIT}`)
            .then(r => (r.ok ? r.json() : null))
            .then(data => {
                if (cancelled || !data) return;
                setItems(data.requests ?? []);
            })
            .catch(() => { /* homepage section — stay silent, just render nothing */ })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, []);

    // The feed sits right under the hero, so it must never vanish: when there are
    // no open requests, say so honestly and invite the visitor to post the first.
    const isEmpty = !loading && items.length === 0;

    return (
        <section style={{ padding: '40px 0 56px', background: 'var(--bg-primary)' }}>
            <div className="grid-container">
                {/* Header */}
                <div style={{
                    display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',
                    gap: '20px', flexWrap: 'wrap', marginBottom: '28px',
                }}>
                    <div>
                        <div style={{
                            display: 'inline-flex', alignItems: 'center', gap: '7px',
                            marginBottom: '10px',
                        }}>
                            <span style={{
                                width: '7px', height: '7px', borderRadius: '50%',
                                background: 'var(--accent)',
                                boxShadow: '0 0 0 3px var(--accent-light)',
                            }} />
                            <span style={{
                                fontSize: '11px', fontWeight: 700, letterSpacing: '0.09em',
                                textTransform: 'uppercase', color: 'var(--text-tertiary)',
                            }}>
                                {locale === 'pt' ? 'Ao vivo' : 'Live'}
                            </span>
                        </div>
                        <h2 style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: 'clamp(26px, 4vw, 38px)',
                            fontWeight: 600, lineHeight: 1.1,
                            letterSpacing: '-0.02em',
                            color: 'var(--text-primary)',
                        }}>
                            {locale === 'pt' ? 'Pedidos recentes' : 'Recent requests'}
                        </h2>
                    </div>

                    <Link
                        href="/requests"
                        className="nav-hover"
                        style={{
                            display: 'inline-flex', alignItems: 'center', gap: '6px',
                            padding: '9px 16px',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--border)',
                            fontSize: '13px', fontWeight: 600,
                            color: 'var(--text-secondary)',
                            textDecoration: 'none',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {locale === 'pt' ? 'Ver todos os pedidos' : 'See all requests'}
                        <ArrowRight size={14} />
                    </Link>
                </div>

                {isEmpty && (
                    <div style={{
                        padding: '32px 20px', textAlign: 'center',
                        borderRadius: 'var(--radius-lg)',
                        background: 'var(--bg-card)',
                        border: '1px dashed var(--border)',
                    }}>
                        <p style={{ fontSize: '15px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                            {locale === 'pt'
                                ? 'Ainda não há pedidos abertos. Precisas de alguma coisa?'
                                : 'No open requests yet. Need something?'}
                        </p>
                        <Link
                            href="/concierge"
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: '6px',
                                padding: '10px 18px', borderRadius: 'var(--radius-md)',
                                background: 'var(--accent)', color: '#fff',
                                fontSize: '14px', fontWeight: 600, textDecoration: 'none',
                            }}
                        >
                            {locale === 'pt' ? 'Sê o primeiro a pedir' : 'Be the first to ask'}
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                )}

                <RequestGrid requests={loading ? null : items} placeholders={LIMIT} />
            </div>
        </section>
    );
}
