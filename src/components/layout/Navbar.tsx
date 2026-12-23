'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Link, useRouter, usePathname } from '@/i18n/navigation';

import { useSession, signOut } from 'next-auth/react';
import { Menu, X, MessageSquare, Search, Settings, Globe, User as UserIcon } from 'lucide-react';
import NotificationBell from '@/components/layout/NotificationBell';


export default function Navbar() {
  const t = useTranslations('nav');
  const th = useTranslations('hero');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrollY, setScrollY] = useState(0);



  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isHomePage = pathname === '/';
  const showSearch = !isHomePage || scrollY > 300;


  const switchLocale = () => {
    const next = locale === 'pt' ? 'en' : 'pt';
    // Keep the query: filters and ?ref/?callbackUrl must survive a language change.
    router.replace(pathname + window.location.search, { locale: next });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/requests?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const isLoggedIn = !!session?.user;
  const isPro = (session?.user as { role?: string })?.role === 'pro';
  const userId = (session?.user as { id?: string })?.id;

  return (
    <>
      <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        background: 'var(--bg-primary)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <nav
        style={{
          maxWidth: 'var(--grid-max)',
          margin: '0 auto',
          padding: '0 var(--grid-px)',
          height: '56px',
          display: 'flex',
          alignItems: 'center',
          gap: '24px',
        }}
      >
        {/* Logo */}
        <Link
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            textDecoration: 'none',
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: '28px',
            color: 'var(--text-primary)',
            letterSpacing: '-0.02em',
            flexShrink: 0,
            marginRight: 'auto',
          }}
        >
          <span>needer</span>
        </Link>

        {/* Search Bar (desktop) — big white input + black flush button */}
        <form
          onSubmit={handleSearch}
          style={{
            width: '100%',
            maxWidth: '500px',
            display: 'flex',
            alignItems: 'stretch',
            borderRadius: '8px',
            border: '1px solid var(--border)',
            overflow: 'hidden',
            transition: 'opacity 0.3s ease, transform 0.3s ease',
            opacity: showSearch ? 1 : 0,
            pointerEvents: showSearch ? 'auto' : 'none',
            transform: showSearch ? 'translateY(0)' : 'translateY(10px)',
          }}
          className="desktop-search"
        >
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={locale === 'pt' ? 'O que procuras?' : 'What do you need?'}
            style={{
              flex: 1,
              padding: '8px 14px',
              fontSize: '13px',
              fontFamily: 'var(--font-sans)',
              background: 'var(--bg-card)',
              border: 'none',
              color: 'var(--text-primary)',
              outline: 'none',
              minWidth: 0,
            }}
          />
          <button
            type="submit"
            style={{
              padding: '0 18px',
              background: 'var(--accent)',
              color: '#ffffff',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Search size={16} />
          </button>
        </form>

        {/* Right Controls */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
          className="desktop-nav"
        >

          {/* ✦ Post-a-request CTA → /concierge (AI-assisted request creation).
              Labelled "create a request", not "find a pro": clients post needs and
              pros come to them. Browsing professionals is not a flow this product has. */}
          <Link
            id="find-pro-btn"
            href="/concierge"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 16px',
              background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
              border: '1px solid var(--border-accent)',
              borderRadius: '99px',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
              letterSpacing: '0.01em',
              textDecoration: 'none',
              boxShadow: '0 0 12px rgba(0,80,20,0.30)',
              transition: 'all 0.2s ease',
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.boxShadow = '0 0 22px rgba(0,100,30,0.55)';
              (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.boxShadow = '0 0 12px rgba(0,80,20,0.30)';
              (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
            }}
          >
            <span>✦</span>
            <span>{locale === 'pt' ? 'Criar pedido' : 'Post a request'}</span>
          </Link>

          {/* Auth Area */}
          {isLoggedIn ? (
            <>
              <NotificationBell />
              <Link
                href="/messages"
                className="nav-hover"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '32px',
                  height: '32px',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  textDecoration: 'none',
                  color: 'var(--text-tertiary)',
                }}
                title={locale === 'pt' ? 'Mensagens' : 'Messages'}
              >
                <MessageSquare size={15} />
              </Link>
              <Link
                href="/dashboard"
                style={{
                  padding: '6px 12px',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'white',
                  background: 'var(--accent)',
                  borderRadius: 'var(--radius-md)',
                  textDecoration: 'none',
                  transition: 'background var(--transition-fast)',
                  marginLeft: '4px',
                }}
              >
                {t('dashboard')}
              </Link>
              {isPro && userId && (
                <Link
                  href={`/users/${userId}`}
                  className="nav-hover"
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    width: '32px', height: '32px',
                    border: 'none',
                    borderRadius: 'var(--radius-md)', textDecoration: 'none',
                    color: 'var(--text-tertiary)',
                  }}
                  title={locale === 'pt' ? 'O meu perfil público' : 'My public profile'}
                >
                  <UserIcon size={15} />
                </Link>
              )}
              <Link
                href="/settings"
                className="nav-hover"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '32px', height: '32px',
                  border: 'none',
                  borderRadius: 'var(--radius-md)', textDecoration: 'none',
                  color: 'var(--text-tertiary)',
                }}
                title={locale === 'pt' ? 'Definições' : 'Settings'}
              >
                <Settings size={15} />
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: '/' })}
                className="nav-hover"
                style={{
                  padding: '6px 12px',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text-tertiary)',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                }}
              >
                {t('logout')}
              </button>
            </>
          ) : (
            <>
              {/* Become a Professional */}
              <Link
                href="/pro"
                className="nav-hover"
                style={{
                  padding: '6px 10px',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text-secondary)',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                {locale === 'pt' ? 'Torne-se um Profissional' : 'Become a Professional'}
              </Link>

              <Link
                href="/auth/login"
                className="nav-hover"
                style={{
                  padding: '6px 12px',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text-secondary)',
                  textDecoration: 'none',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                {t('login')}
              </Link>
              <Link
                href="/auth/register"
                style={{
                  padding: '6px 12px',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--text-primary)',
                  borderRadius: 'var(--radius-md)',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.background = 'var(--text-primary)';
                  (e.currentTarget as HTMLElement).style.color = 'var(--bg-primary)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background = 'var(--bg-primary)';
                  (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
                }}
              >
                {t('register')}
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          style={{
            display: 'none',
            alignItems: 'center',
            justifyContent: 'center',
            width: '36px',
            height: '36px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-primary)',
            marginLeft: 'auto',
          }}
          className="mobile-menu-btn"
        >
          {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div
          style={{
            padding: '16px 24px 24px',
            background: 'var(--bg-primary)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
          className="mobile-menu"
        >
          {/* Mobile Search */}
          <form
            onSubmit={handleSearch}
            style={{
              display: 'flex',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              overflow: 'hidden',
            }}
          >
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={th('searchPlaceholder')}
              style={{
                flex: 1,
                padding: '10px 14px',
                fontSize: '14px',
                fontFamily: 'var(--font-sans)',
                background: 'var(--bg-input)',
                border: 'none',
                color: 'var(--text-primary)',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              style={{
                margin: '4px',
                padding: '8px 14px',
                background: 'var(--accent)',
                border: 'none',
                color: '#ffffff',
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
              }}
            >
              <Search size={16} />
            </button>
          </form>

          {/* ✦ Post-a-request CTA — mirrors the desktop pill */}
          <Link
            href="/concierge"
            onClick={() => setIsMenuOpen(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '10px 16px',
              background: 'linear-gradient(135deg, var(--accent), var(--accent-hover))',
              border: '1px solid var(--border-accent)',
              borderRadius: '99px',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: 600,
              textDecoration: 'none',
              fontFamily: 'var(--font-sans)',
            }}
          >
            <span>✦</span>
            <span>{locale === 'pt' ? 'Criar pedido' : 'Post a request'}</span>
          </Link>

          <Link
            href="/"
            onClick={() => setIsMenuOpen(false)}
            style={{ textDecoration: 'none', fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)', padding: '8px 0' }}
          >
            {t('home')}
          </Link>
          <Link
            href="/requests"
            onClick={() => setIsMenuOpen(false)}
            style={{ textDecoration: 'none', fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)', padding: '8px 0' }}
          >
            {t('requests')}
          </Link>

          <div style={{ display: 'flex', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--border)' }}>
            <button
              onClick={switchLocale}
              style={{ padding: '6px 12px', fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
            >
              <Globe size={13} style={{ marginRight: '4px' }} />
              {locale.toUpperCase()}
            </button>
            <Link
              href="/settings"
              onClick={() => setIsMenuOpen(false)}
              style={{ padding: '6px 12px', fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '5px' }}
            >
              <Settings size={13} />
              {locale === 'pt' ? 'Definições' : 'Settings'}
            </Link>
          </div>

          {isLoggedIn ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Link href="/dashboard" onClick={() => setIsMenuOpen(false)} style={{ padding: '8px 14px', background: 'var(--text-primary)', color: 'var(--bg-primary)', borderRadius: 'var(--radius-md)', textDecoration: 'none', fontSize: '14px', fontWeight: 500, textAlign: 'center' }}>
                {t('dashboard')}
              </Link>
              {isPro && userId && (
                <Link href={`/users/${userId}`} onClick={() => setIsMenuOpen(false)} style={{ padding: '8px 14px', border: '1px solid var(--border)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', textDecoration: 'none', fontSize: '14px', fontWeight: 500, textAlign: 'center' }}>
                  {locale === 'pt' ? 'O meu perfil público' : 'My public profile'}
                </Link>
              )}
              <button onClick={() => { signOut({ callbackUrl: '/' }); setIsMenuOpen(false); }} style={{ padding: '8px 14px', background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-secondary)', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
                {t('logout')}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Link href="/pro" onClick={() => setIsMenuOpen(false)} style={{ padding: '8px 14px', background: 'var(--accent)', color: '#ffffff', borderRadius: 'var(--radius-md)', textDecoration: 'none', fontSize: '14px', fontWeight: 700, textAlign: 'center' }}>
                {locale === 'pt' ? 'Torne-se um Profissional' : 'Become a Professional'}
              </Link>
              <Link href="/auth/login" onClick={() => setIsMenuOpen(false)} style={{ padding: '8px 14px', textDecoration: 'none', border: '1px solid var(--border)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 500, textAlign: 'center' }}>
                {t('login')}
              </Link>
              <Link href="/auth/register" onClick={() => setIsMenuOpen(false)} style={{ padding: '8px 14px', background: 'var(--bg-primary)', color: 'var(--text-primary)', border: '1px solid var(--text-primary)', borderRadius: 'var(--radius-md)', textDecoration: 'none', fontSize: '14px', fontWeight: 500, textAlign: 'center', transition: 'all 0.2s ease' }}>
                {t('register')}
              </Link>
            </div>
          )}
        </div>
      )}

      <style>{`
        /* Soft green wash that fades in behind plain navbar items on hover.
           Applied via a class rather than onMouseEnter/Leave handlers so the
           fade-out animates too — inline style swaps jump instantly. Elements
           using this must NOT set an inline background, since inline styles
           beat this rule and the hover would never show. */
        .nav-hover {
          background-color: transparent;
          transition: background-color 0.2s ease, color 0.2s ease;
        }
        .nav-hover:hover {
          background-color: var(--nav-hover-bg);
        }

        @media (max-width: 768px) {
          .desktop-nav { display: none !important; }
          .desktop-search { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </header>
      <div style={{ height: '56px', flexShrink: 0 }} />
    </>
  );
}
