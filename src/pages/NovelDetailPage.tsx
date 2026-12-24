import { usePreferences } from '../context/Preferences';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ChevronRight,
  ExternalLink,
  Lock,
  Mail,
  MessageCircle,
  X,
} from 'lucide-react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import {
  buildMailtoUrl,
  buildWhatsAppUrl,
  resolveAssetUrl,
} from '../utils/assetUrl';

export function NovelDetailPage() {
  const { t } = usePreferences();
  const { slug } = useParams<{ slug: string }>();
  const { dataset } = usePortfolioData();
  const novel = dataset.novels.find((n) => n.slug === slug);
  const [requestModalOpen, setRequestModalOpen] = useState(false);

  if (!novel) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-bold text-white">
          {t('Novel Tidak Ditemukan', 'Novel not found')}
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          {t('Karya novel yang Anda cari tidak tersedia atau telah dihapus.', 'This novel is no longer available.')}
        </p>
        <Link
          to="/?tab=novel"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Kembali ke Library Novel', 'Back to novels')}
        </Link>
      </main>
    );
  }

  const { contacts, penName, fullName } = dataset.profile;
  const waHref = buildWhatsAppUrl(
    contacts.whatsappNumber,
    `Halo ${fullName} (${penName}), saya tertarik membaca novel "${novel.title}" dan ingin meminta akses baca.`
  );
  const mailHref = buildMailtoUrl(
    contacts.email,
    `${t('Permintaan Akses Baca Novel', 'Reading access request')}: ${novel.title}`,
    `Halo ${penName},\n\nSaya melihat novel "${novel.title}" di website portofolio Anda dan ingin mengajukan permintaan akses baca.\n\nTerima kasih.`
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/?tab=novel"
        className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-panel px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-violet-400/40 hover:text-violet-300"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Kembali ke Library Novel', 'Back to novels')}
      </Link>

      {/* Novel Header / Detail */}
      <section className="mt-6 grid gap-8 rounded-2xl border border-white/[0.08] bg-panel p-6 sm:p-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <div className="mx-auto max-w-[260px] overflow-hidden rounded-2xl border border-white/15 bg-inset shadow-2xl md:max-w-none">
            <img
              src={resolveAssetUrl(novel.cover)}
              alt={`Sampul ${novel.title}`}
              className="aspect-[2/3] w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between md:col-span-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {novel.genres.map((g) => (
                <span
                  key={g}
                  className="rounded-full border border-violet-400/30 bg-violet-500/15 px-3 py-0.5 text-xs font-semibold text-violet-200"
                >
                  {g}
                </span>
              ))}
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-3 py-0.5 text-xs font-medium text-slate-300">
                <Calendar className="h-3 w-3 text-amber-400" />
                {t('Terbit', 'Published')} {novel.publishYear}
              </span>
            </div>

            <h1 className="font-display mt-4 text-3xl font-bold text-white sm:text-4xl">
              {novel.title}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Ditulis oleh <strong className="text-amber-300">{penName}</strong> ({fullName})
            </p>

            <div className="mt-6">
              <h2 className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                {t('Sinopsis', 'Synopsis')}
              </h2>
              <div className="mt-2.5 space-y-3 text-sm leading-relaxed text-slate-200 sm:text-base">
                {novel.synopsis.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>
          </div>

          {novel.isReadable && novel.chapters.length > 0 && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <Link
                to={`/novel/${novel.slug}/chapter/${novel.chapters[0].number}`}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300"
              >
                <BookOpen className="h-4 w-4" />
                {t('Mulai Membaca Chapter', 'Start reading chapter')} {novel.chapters[0].number}
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Chapter List OR Access Request */}
      <section className="mt-8">
        {novel.isReadable ? (
          <div className="rounded-2xl border border-white/[0.08] bg-panel p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {t('Daftar Chapter', 'Chapters')}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {t('Pilih chapter di bawah untuk mulai membaca.', 'Choose a chapter to start reading.')}
                </p>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
                {novel.chapters.length} Chapter
              </span>
            </div>

            <div className="mt-5 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-inset">
              {novel.chapters.map((ch) => (
                <Link
                  key={ch.number}
                  to={`/novel/${novel.slug}/chapter/${ch.number}`}
                  className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-white/5"
                >
                  <div className="flex items-center gap-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 font-display text-sm font-bold text-violet-300">
                      {ch.number}
                    </span>
                    <div>
                      <span className="block text-xs font-semibold text-amber-300/90">
                        Chapter {ch.number}
                      </span>
                      <span className="font-display block text-base font-bold text-white transition-colors group-hover:text-violet-300">
                        {ch.title}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-violet-300" />
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-400/25 bg-panel p-7 text-center sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="font-display mt-4 text-2xl font-bold text-white">
              {t('Akses Baca Terbatas', 'Restricted access')}
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-slate-300">
              {novel.accessRequestNote ||
                'Novel ini belum dibuka untuk pembacaan publik secara langsung. Anda dapat mengajukan permintaan akses baca langsung kepada penulis.'}
            </p>
            <button
              type="button"
              onClick={() => setRequestModalOpen(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition-all hover:bg-amber-300 cursor-pointer"
            >
              <Mail className="h-4 w-4" />
              {t('Minta Akses Baca', 'Request access')}
            </button>
          </div>
        )}
      </section>

      {/* Modal Minta Akses Baca */}
      {requestModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={t('Minta Akses Baca Novel', 'Request novel access')}
          onClick={() => setRequestModalOpen(false)}
        >
          <div
            className="animate-modal-in w-full max-w-md rounded-3xl border border-white/15 bg-inset p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-bold tracking-wider text-amber-400 uppercase">
                  {t('Permintaan Akses', 'Access request')}
                </span>
                <h3 className="font-display mt-1 text-xl font-bold text-white">
                  {novel.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRequestModalOpen(false)}
                aria-label={t('Tutup modal', 'Close dialog')}
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {t('Kirim permintaan akses kepada', 'Request access from')} {penName} ({fullName}):
            </p>

            <div className="mt-5 space-y-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-between rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-sm font-bold text-emerald-200 transition-colors hover:bg-emerald-500/25"
              >
                <span className="inline-flex items-center gap-2.5">
                  <MessageCircle className="h-5 w-5 text-emerald-400" />
                  {t('Minta via WhatsApp', 'Request via WhatsApp')}
                </span>
                <ExternalLink className="h-4 w-4" />
              </a>

              <a
                href={mailHref}
                className="flex w-full items-center justify-between rounded-2xl border border-amber-400/30 bg-amber-500/15 px-4 py-3 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Mail className="h-5 w-5 text-amber-400" />
                  {t('Minta via Email', 'Request by email')}
                </span>
                <ExternalLink className="h-4 w-4" />
              </a>

              {novel.accessRequestUrl && (
                <a
                  href={novel.accessRequestUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-between rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
                >
                  <span>{t('Formulir Permintaan Eksternal', 'External request form')}</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
