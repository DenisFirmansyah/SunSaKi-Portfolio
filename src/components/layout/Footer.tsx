import { usePreferences } from '../../context/Preferences';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Linkedin,
  Mail,
  MessageCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import {
  buildMailtoUrl,
  buildWhatsAppUrl,
} from '../../utils/assetUrl';
import { IS_STUDIO_ENABLED } from '../../utils/studioAccess';

export function Footer() {
  const { t } = usePreferences();
  const { dataset } = usePortfolioData();
  const { penName, fullName, contacts } = dataset.profile;

  const emailHref = buildMailtoUrl(
    contacts.email,
    t(`Halo ${penName} (${fullName}) — Kolaborasi / Pertanyaan Portofolio`, `Hello ${penName} — Portfolio inquiry`)
  );
  const waHref = buildWhatsAppUrl(
    contacts.whatsappNumber,
    t(`Halo ${fullName} (${penName}), saya melihat portofolio Anda dan ingin berdiskusi.`, `Hello ${fullName}, I saw your portfolio and would like to discuss a project.`)
  );
  const linkedinHref = contacts.linkedinUrl;

  const links = [
    {
      label: 'Email',
      value: contacts.email,
      href: emailHref,
      icon: Mail,
      external: false,
    },
    {
      label: 'WhatsApp',
      value: contacts.whatsappNumber,
      href: waHref,
      icon: MessageCircle,
      external: true,
    },
    {
      label: 'LinkedIn',
      value: contacts.linkedinName,
      href: linkedinHref,
      icon: Linkedin,
      external: true,
    },
  ];

  return (
    <footer
      id="kontak"
      className="border-t border-white/[0.08] bg-inset py-12 text-slate-400"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-3">
            <h2 className="font-display text-lg font-bold text-white">
              {penName}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">{fullName}</p>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-400">
              {t('Hubungi saya untuk membahas proyek atau kolaborasi.', 'Get in touch to discuss a project or collaboration.')}
            </p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3 lg:col-span-9">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  {...(item.external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                  className="group flex items-center justify-between rounded-xl border border-white/[0.08] bg-inset px-4 py-3 transition-colors hover:border-white/25"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-amber-300" />
                    <div className="min-w-0">
                      <span className="block text-[11px] text-slate-500">
                        {item.label}
                      </span>
                      <span className="block truncate text-xs font-medium text-slate-200 group-hover:text-white">
                        {item.value}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-600 group-hover:text-amber-300" />
                </a>
              );
            })}
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {penName} ({fullName}).
          </p>
          {IS_STUDIO_ENABLED && (
            <Link
              to="/editor"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] px-3 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:border-white/25 hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t('Studio Data Owner', 'Owner studio')}
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
