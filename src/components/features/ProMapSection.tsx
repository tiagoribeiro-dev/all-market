'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { districts } from '@/lib/districts';
import { launchDistrictNames } from '@/lib/launch';
import { districtPaths, PORTUGAL_VIEWBOX } from '@/lib/portugalMap';

// Below this many Pros the homepage asks for professionals instead of showing the total
// (owner, 2026-12: "the number later on, for now we are looking for professionals").
const SHOW_TOTAL_FROM = 50;

// Fewest → most Pros. The middle red keeps the in-between districts red, not brown.
const LIGHTEST = '#ffd6d1';
const MIDDLE = '#d9291c';
const DARKEST = '#5c0000';
const ISLANDS = ['acores', 'madeira'];
const [, , MAP_W, MAP_H] = PORTUGAL_VIEWBOX.split(' ').map(Number);

export default function ProMapSection() {
  const locale = useLocale();
  const pt = locale === 'pt';
  // null until loaded (or if it fails): the map then shows names only, never a false zero.
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [active, setActive] = useState<{ key: string; x: number; y: number } | null>(null);

  useEffect(() => {
    fetch('/api/pros/coverage')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setCounts(d.districts))
      .catch(() => {});
  }, []);

  const values = districts.map((d) => counts?.[d.key] ?? 0);
  const total = values.reduce((a, b) => a + b, 0);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const fill = (n: number) => {
    const share = max > min ? (n - min) / (max - min) : 0;
    return share <= 0.5
      ? `color-mix(in oklab, ${MIDDLE} ${share * 200}%, ${LIGHTEST})`
      : `color-mix(in oklab, ${DARKEST} ${(share - 0.5) * 200}%, ${MIDDLE})`;
  };

  const label = (n: number) => {
    if (!counts) return '';
    if (n === 0) return pt ? 'Ainda sem profissionais' : 'No professionals yet';
    if (n === 1) return pt ? '1 profissional' : '1 professional';
    return pt ? `${n} profissionais` : `${n} professionals`;
  };

  const show = (key: string) => (e: React.SyntheticEvent<SVGGElement>) => {
    const b = e.currentTarget.getBBox();
    // Kept away from the sides so the tooltip never leaves a phone screen.
    const x = Math.min(75, Math.max(25, ((b.x + b.width / 2) / MAP_W) * 100));
    setActive({ key, x, y: (b.y / MAP_H) * 100 });
  };
  const hide = () => setActive(null);
  const activeDistrict = districts.find((d) => d.key === active?.key);

  return (
    <section className="pm-section">
      <div className="grid-container pm-inner">
        <div className="pm-text">
          <h2 className="pm-title">
            {total >= SHOW_TOTAL_FROM
              ? pt ? `Já somos ${total} profissionais` : `${total} professionals and counting`
              : pt ? 'Estamos à procura de profissionais' : 'We are looking for professionals'}
          </h2>
          <p className="pm-lead">
            {pt ? 'Completamente grátis.' : 'Completely free.'}
          </p>
          <p className="pm-body">
            {pt
              ? `Candidatas-te, a equipa Needer confirma os teus dados e passas a responder aos pedidos de clientes. Distritos já abertos a pedidos: ${launchDistrictNames(true)}. Aceitamos candidaturas de todo o país.`
              : `You apply, the Needer team confirms your details, and you start answering client requests. Districts already open for requests: ${launchDistrictNames(false)}. We accept applications from the whole country.`}
          </p>
          <Link href="/pro" className="pm-cta">
            {pt ? 'Quero ser profissional' : 'Become a professional'} <ArrowRight size={16} />
          </Link>
        </div>

        <figure className="pm-figure">
          <div className="pm-map">
            <svg viewBox={PORTUGAL_VIEWBOX} role="group" aria-label={pt ? 'Profissionais por distrito' : 'Professionals per district'}>
              {districts.map((d, i) => (
                <g
                  key={d.key}
                  className="pm-district"
                  role="img"
                  tabIndex={0}
                  aria-label={[pt ? d.labelPT : d.labelEN, label(values[i])].filter(Boolean).join(': ')}
                  onMouseEnter={show(d.key)}
                  onMouseLeave={hide}
                  onFocus={show(d.key)}
                  onBlur={hide}
                  onClick={show(d.key)}
                >
                  {/* The islands are tiny: their whole inset box reacts to the pointer. */}
                  {d.key === 'acores' && <rect x="2" y="12" width="196" height="146" rx="8" className="pm-inset" />}
                  {d.key === 'madeira' && <rect x="2" y="850" width="166" height="130" rx="8" className="pm-inset" />}
                  <path
                    d={districtPaths[d.key]}
                    fill={fill(values[i])}
                    // Outlined in their own colour, or the smallest islands would vanish.
                    style={ISLANDS.includes(d.key) ? { stroke: fill(values[i]), strokeWidth: 5 } : undefined}
                  />
                </g>
              ))}
            </svg>
            {active && activeDistrict && (
              <div className="pm-tip" style={{ left: `${active.x}%`, top: `${active.y}%` }} aria-hidden>
                <strong>{pt ? activeDistrict.labelPT : activeDistrict.labelEN}</strong>
                <span>{label(counts?.[activeDistrict.key] ?? 0)}</span>
              </div>
            )}
          </div>
          <figcaption className="pm-legend">
            <span>{pt ? 'Menos' : 'Fewer'}</span>
            <span className="pm-scale" />
            <span>{pt ? 'Mais profissionais' : 'More professionals'}</span>
          </figcaption>
        </figure>
      </div>

      <style>{`
        .pm-section { background: var(--bg-secondary); padding: 72px 0; }
        .pm-inner { display: flex; align-items: center; justify-content: space-between; gap: 56px; flex-wrap: wrap; }
        .pm-text { flex: 1 1 340px; max-width: 540px; }
        .pm-title {
          font-family: var(--font-display); font-size: clamp(30px, 4vw, 44px); font-weight: 600;
          line-height: 1.12; letter-spacing: -0.02em;
        }
        .pm-lead { font-size: 20px; font-weight: 600; color: #c0261c; margin: 12px 0 14px; }
        [data-theme="dark"] .pm-lead { color: #ff8a7d; }
        .pm-body { font-size: 16px; color: var(--text-secondary); line-height: 1.65; margin-bottom: 26px; }
        .pm-cta {
          display: inline-flex; align-items: center; gap: 8px; padding: 13px 22px;
          border-radius: var(--radius-md); background: var(--accent); color: #fff;
          font-size: 15px; font-weight: 600; text-decoration: none; transition: background var(--transition-fast);
        }
        .pm-cta:hover { background: var(--accent-hover); }

        .pm-figure { flex: 0 1 350px; margin: 0 auto; }
        .pm-map { position: relative; }
        .pm-map svg { display: block; width: 100%; height: auto; }
        .pm-district { cursor: pointer; outline: none; }
        .pm-district path {
          stroke: var(--bg-secondary); stroke-width: 2.5; stroke-linejoin: round;
          transition: filter var(--transition-fast);
        }
        .pm-inset { fill: transparent; stroke: var(--border-hover); stroke-width: 1.5; }
        .pm-district:hover path, .pm-district:focus-visible path { filter: brightness(0.9) saturate(1.6); }
        .pm-district:focus-visible path { stroke: var(--text-primary); }
        .pm-tip {
          position: absolute; transform: translate(-50%, calc(-100% - 6px)); pointer-events: none; z-index: 2;
          display: flex; flex-direction: column; padding: 8px 12px; white-space: nowrap;
          border-radius: var(--radius-md); background: var(--text-primary); color: var(--bg-primary);
          font-size: 13px; line-height: 1.4; box-shadow: var(--shadow-lg);
        }
        .pm-tip strong { font-size: 14px; }
        .pm-legend {
          display: flex; align-items: center; justify-content: center; gap: 10px;
          margin-top: 18px; font-size: 13px; color: var(--text-secondary);
        }
        .pm-scale {
          width: 120px; height: 10px; border-radius: var(--radius-full);
          background: linear-gradient(in oklab to right, ${LIGHTEST}, ${MIDDLE}, ${DARKEST});
        }
      `}</style>
    </section>
  );
}
