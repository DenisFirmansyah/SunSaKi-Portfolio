import { usePreferences } from '../../context/Preferences';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Languages, Moon, Sun, Menu, RotateCcw, X } from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';

export function Navbar() {
  const { dataset, isUsingLocalDraft, resetDraft } = usePortfolioData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const hasShowcase = Object.values(dataset.settings.showcase).some(Boolean);
  const hasAchievements = Object.values(dataset.settings.achievements).some(Boolean);

  const { dark, english, t, toggleTheme, toggleLanguage } = usePreferences();
  const themeLabel = dark ? t('Tema terang', 'Light theme') : t('Tema gelap', 'Dark theme');
  const showSkills = dataset.profile.skillGroups.some(g => !dataset.settings.hiddenGroups?.includes(g.id));
  const navItems = [
    { id: 'tentang', label: t('Tentang', 'About') },
    ...(showSkills ? [{ id: 'keahlian', label: t('Keahlian', 'Skills') }] : []),
    ...(hasShowcase ? [{ id: 'karya', label: t('Karya', 'Work') }] : []),
    ...(hasAchievements ? [{ id: 'pencapaian', label: t('Pencapaian', 'Achievements') }] : []),
    { id: 'kontak', label: t('Kontak', 'Contact') },
  ];

  const handleSectionNav = (sectionId: string) => {
    setMobileOpen(false);
    if (sectionId === 'kontak') {
      const footerEl = document.getElementById('kontak');
      if (footerEl) {
        footerEl.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }

    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const target = document.getElementById(sectionId);
        target?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }

    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-page/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2.5 focus:outline-none"
          aria-label={`${t('Beranda','Home')} ${dataset.profile.penName}`}
        >
          <span className="brand">
            {dataset.profile.penName}
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label={t('Navigasi utama', 'Main navigation')}>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSectionNav(item.id)}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-400 transition-colors hover:text-white cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button className="toolbar" onClick={toggleLanguage} aria-label={english ? 'Bahasa Indonesia' : 'English'} title={english ? 'Bahasa Indonesia' : 'English'}>
            <Languages size={17} /> {english ? 'EN' : 'ID'}
          </button>
          <button className="toolbar" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {isUsingLocalDraft && (
            <div className="hidden items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-200 xl:flex">
              <span>{t('Draft Lokal', 'Local draft')}</span>
              <button
                type="button"
                onClick={resetDraft}
                title={t('Kembalikan ke data JSON asli','Restore original JSON')}
                className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-100 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-lg border border-white/[0.08] p-2 text-slate-300 hover:bg-white/5 lg:hidden cursor-pointer"
            aria-label={mobileOpen ? t('Tutup menu','Close menu') : t('Buka menu','Open menu')}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-inset px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSectionNav(item.id)}
                className="rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            {isUsingLocalDraft && (
              <button
                type="button"
                onClick={() => {
                  resetDraft();
                  setMobileOpen(false);
                }}
                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('Reset Draft Lokal', 'Reset local draft')}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
