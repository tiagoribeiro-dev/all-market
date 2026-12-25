'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, LayoutGrid, List, MapPin, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { Link, useRouter } from '@/i18n/navigation';
import Button from '@/components/ui/Button';
import RequestGrid, { type RequestItem } from '@/components/features/RequestGrid';
import { getCategoryByKey } from '@/lib/categories';
import { categoryIcon } from '@/lib/categoryIcons';
import { districtLabel } from '@/lib/districts';
import { launchCategories, launchDistricts } from '@/lib/launch';

const PAGE_SIZE = 24;
const FILTERS = ['q', 'category', 'subcategory', 'district', 'min', 'max', 'urgent'] as const;

interface Results {
  query: string;
  requests: RequestItem[];
  total: number;
  pages: number;
  failed?: boolean;
}

// Every filter lives in the URL: links from the rest of the site work, the back button
// undoes a filter, and a search can be shared. Filtering itself runs in the database.
export default function BrowseRequestsPage() {
  const locale = useLocale();
  const pt = locale === 'pt';
  const router = useRouter();
  const searchParams = useSearchParams();
  const get = (key: string) => searchParams.get(key) || '';

  const [results, setResults] = useState<Results | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false); // phones only

  const api = new URLSearchParams({ status: 'open', limit: String(PAGE_SIZE) });
  for (const key of [...FILTERS, 'sort', 'page']) if (get(key)) api.set(key, get(key));
  const query = api.toString();

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch(`/api/requests?${query}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => {
          if (!cancelled) setResults({ query, requests: d.requests, total: d.pagination.total, pages: d.pagination.pages });
        })
        .catch(() => {
          // A failed refresh keeps what is on screen; a failed first load says so.
          if (!cancelled) setResults((r) => (r?.query === query ? r : { query, requests: [], total: 0, pages: 0, failed: true }));
        });
    load();
    // New requests show up without reloading the page.
    const interval = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [query]);

  const loaded = results?.query === query ? results : null;

  // The current URL with some filters changed ('' removes one).
  const urlWith = (changes: Record<string, string>) => {
    const next = new URLSearchParams(searchParams.toString());
    if ('category' in changes) next.delete('subcategory');
    if (!('page' in changes) && !('view' in changes)) next.delete('page');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return next.size ? `/requests?${next}` : '/requests';
  };
  const apply = (changes: Record<string, string>) => router.push(urlWith(changes), { scroll: false });
  const clearAll = urlWith(Object.fromEntries(FILTERS.map((key) => [key, ''])));

  const category = getCategoryByKey(get('category'));
  const subcategory = category?.subcategories.find((s) => s.key === get('subcategory'));
  const label = (item: { labelPT: string; labelEN: string }) => (pt ? item.labelPT : item.labelEN);
  const view = get('view') === 'list' ? 'list' : 'grid';
  const page = Math.max(1, parseInt(get('page')) || 1);

  const chips = [
    get('q') && { key: 'q', text: `“${get('q')}”` },
    category && { key: 'category', text: label(category) },
    subcategory && { key: 'subcategory', text: label(subcategory) },
    get('district') && { key: 'district', text: districtLabel(get('district'), locale) || get('district') },
    get('min') && { key: 'min', text: pt ? `Desde ${get('min')} €` : `From €${get('min')}` },
    get('max') && { key: 'max', text: pt ? `Até ${get('max')} €` : `Up to €${get('max')}` },
    get('urgent') && { key: 'urgent', text: pt ? 'Urgentes' : 'Urgent' },
  ].filter((c) => !!c);

  const priceInput = (key: 'min' | 'max', text: string) => (
    <label className="br-price">
      <span>{text}</span>
      <input
        key={get(key)}
        name={key}
        type="number"
        min={0}
        inputMode="numeric"
        placeholder="€"
        defaultValue={get(key)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      />
    </label>
  );

  // Both prices are read together: applying one at a time let the second overwrite the
  // first when someone tabs quickly from one field to the other.
  const applyPrices = (e: React.FocusEvent<HTMLFormElement>) => {
    const form = new FormData(e.currentTarget);
    const min = String(form.get('min'));
    const max = String(form.get('max'));
    if (min !== get('min') || max !== get('max')) apply({ min, max });
  };

  const search = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    apply({ q: String(new FormData(e.currentTarget).get('q')).trim() });
  };

  return (
    <div className="br-page">
      <aside className="br-side">
        <h1 className="br-heading">{pt ? 'Pedidos' : 'Requests'}</h1>
        <p className="br-sub">
          {pt ? 'O que as pessoas procuram agora. Consegues ajudar?' : 'What people are looking for right now. Can you help?'}
        </p>

        <form className="br-search" role="search" onSubmit={search}>
          <input
            key={get('q')}
            name="q"
            type="search"
            defaultValue={get('q')}
            placeholder={pt ? 'Pesquisar nos pedidos' : 'Search the requests'}
            aria-label={pt ? 'Pesquisar pedidos' : 'Search requests'}
          />
          <button type="submit" aria-label={pt ? 'Pesquisar' : 'Search'}><Search size={17} aria-hidden /></button>
        </form>

        <button className="br-toggle" aria-expanded={filtersOpen} aria-controls="br-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
          <SlidersHorizontal size={16} aria-hidden /> {pt ? 'Categorias e filtros' : 'Categories and filters'}
          {chips.length > 0 && <span className="br-badge">{chips.length}</span>}
        </button>

        <div id="br-filters" className={`br-filters${filtersOpen ? ' br-filters--open' : ''}`}>
          <nav aria-label={pt ? 'Categorias' : 'Categories'}>
            <Link href={urlWith({ category: '' })} scroll={false} className="br-cat" aria-current={!category || undefined}>
              <span className="br-cat-icon"><LayoutGrid size={17} aria-hidden /></span>
              {pt ? 'Ver tudo' : 'Browse all'}
            </Link>
            {launchCategories.map((c) => {
              const Icon = categoryIcon(c.key);
              const active = c.key === category?.key;
              return (
                <div key={c.key}>
                  <Link href={urlWith({ category: c.key })} scroll={false} className="br-cat" aria-current={active || undefined}>
                    <span className="br-cat-icon"><Icon size={17} aria-hidden /></span>
                    {label(c)}
                  </Link>
                  {active &&
                    c.subcategories.map((s) => {
                      const on = s.key === subcategory?.key;
                      return (
                        <Link key={s.key} href={urlWith({ subcategory: on ? '' : s.key })} scroll={false} className="br-subcat" aria-current={on || undefined}>
                          {label(s)}
                        </Link>
                      );
                    })}
                </div>
              );
            })}
          </nav>

          <div className="br-group">
            <h2>{pt ? 'Localização' : 'Location'}</h2>
            {launchDistricts.length > 1 ? (
              <select value={get('district')} onChange={(e) => apply({ district: e.target.value })} aria-label={pt ? 'Distrito' : 'District'}>
                <option value="">{pt ? 'Todos os distritos' : 'All districts'}</option>
                {launchDistricts.map((d) => (
                  <option key={d.key} value={d.key}>{label(d)}</option>
                ))}
              </select>
            ) : (
              <p className="br-place">
                <MapPin size={15} aria-hidden /> {launchDistricts.map(label)}
                <span>{pt ? '(para já)' : '(for now)'}</span>
              </p>
            )}
          </div>

          <div className="br-group">
            <h2>{pt ? 'Orçamento' : 'Budget'}</h2>
            <form className="br-prices" onBlur={applyPrices}>
              {priceInput('min', pt ? 'De' : 'From')}
              {priceInput('max', pt ? 'Até' : 'To')}
            </form>
            <label className="br-check">
              <input type="checkbox" checked={get('urgent') === '1'} onChange={(e) => apply({ urgent: e.target.checked ? '1' : '' })} />
              {pt ? 'Só pedidos urgentes' : 'Urgent requests only'}
            </label>
          </div>

          <button className="br-done" onClick={() => { setFiltersOpen(false); window.scrollTo({ top: 0 }); }}>
            {pt ? 'Ver resultados' : 'See results'}{loaded && !loaded.failed && ` (${loaded.total})`}
          </button>
        </div>

        <Link href="/concierge" className="br-post">
          <Plus size={17} aria-hidden /> {pt ? 'Criar pedido' : 'Post a request'}
        </Link>
      </aside>

      <section className="br-main">
        <div className="br-bar">
          <h2 className="br-title" aria-live="polite">
            {subcategory ? label(subcategory) : category ? label(category) : pt ? 'Todos os pedidos' : 'All requests'}
            {loaded && !loaded.failed && (
              <span>
                {loaded.total} {loaded.total === 1 ? (pt ? 'pedido' : 'request') : pt ? 'pedidos' : 'requests'}
              </span>
            )}
          </h2>
          <div className="br-tools">
            <select value={get('sort')} onChange={(e) => apply({ sort: e.target.value })} aria-label={pt ? 'Ordenar por' : 'Sort by'}>
              <option value="">{pt ? 'Mais recentes' : 'Newest'}</option>
              <option value="price_desc">{pt ? 'Maior orçamento' : 'Highest budget'}</option>
              <option value="price_asc">{pt ? 'Menor orçamento' : 'Lowest budget'}</option>
            </select>
            <Link href={urlWith({ view: '' })} scroll={false} className="br-view" aria-current={view === 'grid' || undefined} aria-label={pt ? 'Ver em grelha' : 'Grid view'}>
              <LayoutGrid size={18} aria-hidden />
            </Link>
            <Link href={urlWith({ view: 'list' })} scroll={false} className="br-view" aria-current={view === 'list' || undefined} aria-label={pt ? 'Ver em lista' : 'List view'}>
              <List size={18} aria-hidden />
            </Link>
          </div>
        </div>

        {chips.length > 0 && (
          <div className="br-chips">
            {chips.map((c) => (
              <Link key={c.key} href={urlWith({ [c.key]: '' })} scroll={false} className="br-chip" aria-label={`${pt ? 'Remover filtro' : 'Remove filter'}: ${c.text}`}>
                {c.text} <X size={13} aria-hidden />
              </Link>
            ))}
            <Link href={clearAll} scroll={false} className="br-clear">{pt ? 'Limpar filtros' : 'Clear filters'}</Link>
          </div>
        )}

        {loaded && loaded.requests.length === 0 ? (
          <div className="br-empty">
            <Search size={40} aria-hidden />
            {loaded.failed ? (
              <p>{pt ? 'Não foi possível carregar os pedidos. Tentamos de novo dentro de segundos.' : 'Could not load the requests. Trying again in a few seconds.'}</p>
            ) : chips.length > 0 ? (
              <>
                <p>{pt ? 'Nenhum pedido corresponde a estes filtros.' : 'No request matches these filters.'}</p>
                <Link href={clearAll} style={{ textDecoration: 'none' }}><Button>{pt ? 'Limpar filtros' : 'Clear filters'}</Button></Link>
              </>
            ) : (
              <>
                <p>{pt ? 'Ainda não há pedidos abertos. Sê o primeiro a pedir.' : 'No open requests yet. Be the first to ask.'}</p>
                <Link href="/concierge" style={{ textDecoration: 'none' }}><Button>{pt ? 'Criar pedido' : 'Post a request'}</Button></Link>
              </>
            )}
          </div>
        ) : (
          <RequestGrid requests={loaded && loaded.requests} view={view} />
        )}

        {loaded && loaded.pages > 1 && (
          <nav className="br-pages" aria-label={pt ? 'Páginas' : 'Pages'}>
            {page > 1 && (
              <Link href={urlWith({ page: page > 2 ? String(page - 1) : '' })}><ChevronLeft size={16} aria-hidden /> {pt ? 'Anterior' : 'Previous'}</Link>
            )}
            <span>{pt ? `Página ${page} de ${loaded.pages}` : `Page ${page} of ${loaded.pages}`}</span>
            {page < loaded.pages && (
              <Link href={urlWith({ page: String(page + 1) })}>{pt ? 'Seguinte' : 'Next'} <ChevronRight size={16} aria-hidden /></Link>
            )}
          </nav>
        )}
      </section>

      <style>{`
        .br-page { max-width: 1600px; margin: 0 auto; padding: 24px 24px 64px; display: flex; align-items: flex-start; gap: 32px; }
        .br-page select, .br-page input:not([type="checkbox"]) {
          height: 42px; padding: 0 12px; font: inherit; font-size: 14px; color: var(--text-primary);
          background: var(--bg-card); border: 1px solid var(--border-hover); border-radius: var(--radius-md);
        }
        .br-page select { cursor: pointer; }

        .br-side {
          flex: 0 0 300px; position: sticky; top: 112px; max-height: calc(100vh - 128px); overflow-y: auto;
          padding: 2px 10px 2px 2px; display: flex; flex-direction: column;
          scrollbar-width: thin; scrollbar-color: transparent transparent;
        }
        .br-side:hover, .br-side:focus-within { scrollbar-color: var(--border-hover) transparent; }
        .br-heading { font-family: var(--font-display); font-size: 28px; font-weight: 700; line-height: 1.2; }
        .br-sub { font-size: 14px; color: var(--text-secondary); margin: 4px 0 16px; }
        .br-search { display: flex; gap: 6px; }
        .br-page .br-search input { flex: 1; min-width: 0; }
        .br-search button {
          width: 46px; display: flex; align-items: center; justify-content: center; border: 0; border-radius: var(--radius-md); background: var(--accent); color: #fff; cursor: pointer;
        }
        .br-search button:hover { background: var(--accent-hover); }
        .br-toggle, .br-done { display: none; }

        .br-filters { margin-top: 14px; }
        .br-cat, .br-subcat { display: flex; align-items: center; color: var(--text-primary); text-decoration: none; border-radius: var(--radius-md); }
        .br-cat { gap: 12px; padding: 6px 8px; font-size: 15px; font-weight: 500; }
        .br-cat-icon {
          width: 34px; height: 34px; flex-shrink: 0; border-radius: 50%; background: var(--bg-tertiary);
          display: flex; align-items: center; justify-content: center;
        }
        .br-cat:hover, .br-subcat:hover { background: var(--bg-secondary); }
        .br-cat[aria-current] { background: var(--accent-light); font-weight: 600; }
        .br-cat[aria-current] .br-cat-icon { background: var(--accent); color: #fff; }
        .br-subcat { margin-left: 46px; padding: 6px 10px; font-size: 14px; color: var(--text-secondary); }
        .br-subcat[aria-current] { color: var(--text-primary); font-weight: 600; background: var(--accent-light); }

        .br-group { border-top: 1px solid var(--border); margin-top: 14px; padding-top: 14px; }
        .br-group h2 { font-size: 15px; font-weight: 600; margin-bottom: 8px; }
        .br-group select { width: 100%; }
        .br-place { display: flex; align-items: center; gap: 6px; font-size: 14px; }
        .br-place span { color: var(--text-secondary); }
        .br-prices { display: flex; gap: 8px; }
        .br-price { flex: 1; min-width: 0; font-size: 13px; color: var(--text-secondary); }
        .br-page .br-price input { width: 100%; }
        .br-check { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: 14px; cursor: pointer; }
        .br-check input { width: 18px; height: 18px; accent-color: var(--accent); }
        .br-post {
          display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 16px; padding: 10px; flex-shrink: 0;
          border-radius: var(--radius-md); background: var(--nav-hover-bg); color: var(--text-primary);
          font-size: 15px; font-weight: 600; text-decoration: none;
        }
        .br-post:hover { background: var(--accent); color: #fff; }

        .br-main { flex: 1; min-width: 0; }
        .br-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px 16px; flex-wrap: wrap; margin-bottom: 14px; }
        .br-title { font-size: 21px; font-weight: 700; line-height: 1.3; }
        .br-title span { margin-left: 10px; font-size: 14px; font-weight: 400; color: var(--text-secondary); }
        .br-tools { display: flex; align-items: center; gap: 4px; }
        .br-tools select { margin-right: 6px; }
        .br-view {
          width: 42px; height: 42px; display: flex; align-items: center; justify-content: center;
          border-radius: var(--radius-md); color: var(--text-secondary);
        }
        .br-view:hover { background: var(--bg-secondary); }
        .br-view[aria-current] { background: var(--accent-light); color: var(--text-primary); }

        .br-chips { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
        .br-chip {
          display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: var(--radius-full);
          background: var(--accent-light); border: 1px solid var(--border-accent); color: var(--text-primary);
          font-size: 13px; text-decoration: none;
        }
        .br-chip:hover { background: var(--nav-hover-bg); }
        .br-clear { padding: 6px; font-size: 13px; color: var(--text-secondary); }

        .br-empty { text-align: center; padding: 72px 24px; color: var(--text-secondary); font-size: 16px; }
        .br-empty svg { margin: 0 auto 14px; opacity: 0.6; }
        .br-empty p { margin-bottom: 18px; }

        .br-pages { display: flex; align-items: center; justify-content: center; gap: 18px; margin-top: 36px; font-size: 14px; color: var(--text-secondary); }
        .br-pages a {
          display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; border: 1px solid var(--border-hover);
          border-radius: var(--radius-md); color: var(--text-primary); font-weight: 600; text-decoration: none;
        }
        .br-pages a:hover { background: var(--bg-secondary); }

        @media (max-width: 860px) {
          .br-page { flex-direction: column; align-items: stretch; gap: 20px; padding: 20px 16px 48px; }
          .br-side { flex: none; position: static; max-height: none; overflow: visible; padding: 0; }
          .br-toggle {
            display: flex; align-items: center; justify-content: center; gap: 8px; height: 44px; margin-top: 10px;
            border: 1px solid var(--border-hover); border-radius: var(--radius-md); background: var(--bg-card);
            color: var(--text-primary); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer;
          }
          .br-badge { min-width: 20px; padding: 0 6px; border-radius: var(--radius-full); background: var(--accent); color: #fff; font-size: 12px; }
          .br-filters { display: none; }
          .br-filters--open { display: block; }
          .br-done {
            display: block; width: 100%; height: 46px; margin-top: 18px; border: 0; border-radius: var(--radius-md);
            background: var(--accent); color: #fff; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer;
          }
          .br-post { margin-top: 10px; }
          .br-main { flex: none; }
        }
      `}</style>
    </div>
  );
}
