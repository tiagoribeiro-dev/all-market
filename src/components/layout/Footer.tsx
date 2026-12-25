'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { launchCategories } from '@/lib/launch';
import { LEGAL } from '@/lib/legal';

export default function Footer() {
  const t = useTranslations('footer');
  const locale = useLocale();

  return (
    <footer
      style={{
        borderTop: '1px solid var(--border)',
        padding: '40px 24px 20px',
        marginTop: 'auto',
      }}
    >
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '32px',
          paddingBottom: '32px',
          borderBottom: '1px solid var(--border)'
        }}
      >
        {/* Categories */}
        <div style={{ minWidth: '160px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
            {t('colCategories')}
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {launchCategories.map((c) => (
              <Link key={c.key} href={`/requests?category=${c.key}`} style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>{locale === 'pt' ? c.labelPT : c.labelEN}</Link>
            ))}
          </div>
        </div>

        {/* For Clients */}
        <div style={{ minWidth: '160px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
            {t('colClients')}
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('clientLinks.howItWorks')}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('clientLinks.success')}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('clientLinks.quality')}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('clientLinks.trust')}</span>
          </div>
        </div>

        {/* For Professionals */}
        <div style={{ minWidth: '160px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
            {t('colPros')}
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link href="/pro" style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('proLinks.becomePro')}</Link>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('proLinks.neederPro')}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('proLinks.community')}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('proLinks.resources')}</span>
          </div>
        </div>

        {/* Company */}
        <div style={{ minWidth: '160px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
            {t('colCompany')}
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('companyLinks.about')}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('companyLinks.news')}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('companyLinks.careers')}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('companyLinks.partners')}</span>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', cursor: 'pointer' }}>{t('companyLinks.investors')}</span>
          </div>
        </div>

        {/* Support */}
        <div style={{ minWidth: '160px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '16px', color: 'var(--text-primary)' }}>
            {t('colSupport')}
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <a href={`mailto:${LEGAL.email}`} style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('supportLinks.contact')}</a>
            <Link href="/terms" style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('supportLinks.terms')}</Link>
            <Link href="/privacy" style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('supportLinks.privacy')}</Link>
            <a href={LEGAL.complaintsBookUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '14px', color: 'var(--text-secondary)', textDecoration: 'none' }}>{t('supportLinks.complaints')}</a>
          </div>
        </div>
      </div>

      {/* Copyright & Brand Row */}
      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          paddingTop: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '24px',
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
            }}
          >
            <span>needer</span>
          </div>
          <span style={{ fontSize: '14px', color: 'var(--text-tertiary)' }}>
            © {new Date().getFullYear()} Needer
          </span>
        </div>

        {/* Socials / Extra */}
        <div style={{ fontSize: '13px', color: 'var(--text-tertiary)' }}>
          {t('rights')}
        </div>
      </div>
    </footer>
  );
}
