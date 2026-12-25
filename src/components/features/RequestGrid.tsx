'use client';

import { useLocale } from 'next-intl';
import { MapPin, Zap } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getCategoryByKey } from '@/lib/categories';
import { categoryIcon } from '@/lib/categoryIcons';

// Category tint behind the icon, for requests without a photo.
const CATEGORY_TINTS: Record<string, string> = {
  'home-repairs': '#f97316',
  'renovation': '#b45309',
  'cleaning': '#06b6d4',
  'moving': '#6366f1',
  'garden': '#22a052',
  'tech-digital': '#3b82f6',
  'tutoring': '#8b5cf6',
  'events': '#ec4899',
  'wellness': '#14b8a6',
  'equipment': '#6366f1',
  'business': '#64748b',
  'design': '#d946ef',
  'writing': '#f59e0b',
  'automotive': '#ef4444',
  'beauty': '#f43f5e',
};

export interface RequestItem {
  _id: string;
  title: string;
  category: string;
  budget: number;
  locationLabel?: string;
  urgency?: string;
  createdAt: string;
  images?: string[];
  proposalCount: number;
}

function timeAgo(iso: string, pt: boolean): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return pt ? 'agora' : 'just now';
  if (mins < 60) return pt ? `há ${mins} min` : `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return pt ? `há ${hours} h` : `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return pt ? `há ${days} d` : `${days}d ago`;
}

// The request cards of the search page and the homepage: photo, price, title, place.
// `requests` null = still loading (placeholders).
export default function RequestGrid({
  requests,
  view = 'grid',
  placeholders = 10,
}: {
  requests: RequestItem[] | null;
  view?: 'grid' | 'list';
  placeholders?: number;
}) {
  const pt = useLocale() === 'pt';

  const proposals = (n: number) => {
    if (n === 0) return pt ? 'Sem propostas' : 'No proposals';
    if (n === 1) return pt ? '1 proposta' : '1 proposal';
    return pt ? `${n} propostas` : `${n} proposals`;
  };

  return (
    <>
      <div className={`rq-items rq-${view}`} aria-busy={!requests}>
        {!requests
          ? Array.from({ length: placeholders }, (_, i) => (
              <div key={i} className="rq-card rq-placeholder" aria-hidden>
                <div className="rq-photo" />
                <div className="rq-info" />
              </div>
            ))
          : requests.map((r) => {
              const cat = getCategoryByKey(r.category);
              const Icon = categoryIcon(r.category);
              const tint = CATEGORY_TINTS[r.category] || '#8a7a63';
              const photo = r.images?.[0];
              return (
                <Link key={r._id} href={`/requests/${r._id}`} className="rq-card">
                  <div className="rq-photo" style={{ background: `linear-gradient(160deg, ${tint}33, ${tint}14)` }}>
                    {/* The photo covers the icon; if it fails to load, the icon is what's left. */}
                    <Icon size={44} color={tint} strokeWidth={1.5} aria-hidden />
                    {photo && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} />
                    )}
                    {r.urgency === 'Urgent' && (
                      <span className="rq-urgent">
                        <Zap size={11} aria-hidden /> {pt ? 'Urgente' : 'Urgent'}
                      </span>
                    )}
                  </div>
                  <div className="rq-info">
                    <span className="rq-price">
                      {r.budget > 0 ? `${r.budget.toLocaleString(pt ? 'pt-PT' : 'en-GB')} €` : pt ? 'A combinar' : 'Negotiable'}
                    </span>
                    <h3 className="rq-title">{r.title}</h3>
                    <span className="rq-meta">
                      {r.locationLabel && (
                        <span className="rq-place">
                          <MapPin size={12} aria-hidden /> {r.locationLabel}
                        </span>
                      )}
                      <span>{timeAgo(r.createdAt, pt)}</span>
                    </span>
                    <span className="rq-meta rq-extra">
                      <span className="rq-cat">{cat ? (pt ? cat.labelPT : cat.labelEN) : r.category}</span>
                      <span>{proposals(r.proposalCount)}</span>
                    </span>
                  </div>
                </Link>
              );
            })}
      </div>

      <style>{`
        .rq-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(210px, calc(50% - 6px)), 1fr)); gap: 20px 12px; }
        .rq-list { display: flex; flex-direction: column; gap: 12px; }
        .rq-card { display: block; min-width: 0; color: inherit; text-decoration: none; border-radius: var(--radius-lg); }
        .rq-photo {
          position: relative; aspect-ratio: 1; overflow: hidden; border-radius: var(--radius-lg);
          display: flex; align-items: center; justify-content: center; background: var(--bg-tertiary);
        }
        .rq-photo img[hidden] { display: none; }
        .rq-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform var(--transition-slow); }
        .rq-card:hover .rq-photo img { transform: scale(1.04); }
        .rq-card:hover .rq-title { text-decoration: underline; }
        .rq-urgent {
          position: absolute; top: 8px; left: 8px; display: flex; align-items: center; gap: 3px;
          padding: 3px 9px; border-radius: var(--radius-full); background: #b93a0b; color: #fff;
          font-size: 11px; font-weight: 700;
        }
        .rq-info { display: flex; flex-direction: column; gap: 2px; padding: 10px 2px 0; min-width: 0; }
        .rq-price { font-size: 18px; font-weight: 700; line-height: 1.3; }
        .rq-title {
          font-size: 15px; font-weight: 400; line-height: 1.35; overflow-wrap: anywhere;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
        }
        .rq-meta { display: flex; flex-wrap: wrap; gap: 0 10px; font-size: 13px; color: var(--text-secondary); }
        .rq-place { display: inline-flex; align-items: center; gap: 3px; }
        .rq-grid .rq-cat { display: none; }

        .rq-list .rq-card {
          display: flex; background: var(--bg-card); border: 1px solid var(--border); overflow: hidden;
          transition: border-color var(--transition-fast);
        }
        .rq-list .rq-card:hover { border-color: var(--border-accent); }
        .rq-list .rq-photo { flex: 0 0 clamp(104px, 24%, 190px); aspect-ratio: 4 / 3; border-radius: 0; }
        .rq-list .rq-info { position: relative; flex: 1; padding: 14px 16px; }
        .rq-list .rq-title { font-size: 17px; font-weight: 500; order: -1; }
        .rq-list .rq-extra { margin-top: auto; }
        @media (min-width: 640px) {
          .rq-list .rq-info { padding-right: 150px; }
          .rq-list .rq-price { position: absolute; top: 14px; right: 16px; }
        }

        .rq-placeholder { animation: rqPulse 1.6s ease-in-out infinite; }
        .rq-placeholder .rq-info { min-height: 84px; }
        @keyframes rqPulse { 50% { opacity: 0.45; } }
        @media (prefers-reduced-motion: reduce) { .rq-placeholder { animation: none; } }
      `}</style>
    </>
  );
}
