import { usePreferences } from '../context/Preferences';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Lock,
  Minus,
  Plus,
} from 'lucide-react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import { sanitizeRichHtml } from '../utils/richText';

type ReaderTheme = 'dark' | 'sepia' | 'light';

export function NovelChapterPage() {
  const { t } = usePreferences();
  const { slug, chapterNumber } = useParams<{
    slug: string;
    chapterNumber: string;
  }>();
  const { dataset } = usePortfolioData();
  const novel = dataset.novels.find((n) => n.slug === slug);

  const [fontSize, setFontSize] = useState(18);
  const [theme, setTheme] = useState<ReaderTheme>('dark');

  if (!novel) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-white">
          {t('Novel Tidak Ditemukan', 'Novel not found')}
        </h1>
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

  // Proteksi jika isReadable false
  if (!novel.isReadable) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-amber-400/30 bg-panel p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-bold text-white">
            {t('Novel Ini Memerlukan Akses Baca', 'Reading access required')}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {t('Chapter tidak tersedia untuk pembacaan publik.', 'These chapters are unavailable for public reading.')}
          </p>
          <Link
            to={`/novel/${novel.slug}`}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('Kembali ke Detail Novel', 'Back to novel details')}
          </Link>
        </div>
      </main>
    );
  }

  const num = Number(chapterNumber);
  const currentIndex = novel.chapters.findIndex((c) => c.number === num);
  const chapter = currentIndex >= 0 ? novel.chapters[currentIndex] : undefined;

  if (!chapter) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-white">
          {t('Chapter Tidak Ditemukan', 'Chapter not found')}
        </h1>
        <Link
          to={`/novel/${novel.slug}`}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Kembali ke Daftar Chapter', 'Back to chapters')}
        </Link>
      </main>
    );
  }

  const prevChapter =
    currentIndex > 0 ? novel.chapters[currentIndex - 1] : null;
  const nextChapter =
    currentIndex < novel.chapters.length - 1
      ? novel.chapters[currentIndex + 1]
      : null;

  const themeClass =
    theme === 'sepia'
      ? 'bg-[#F4ECD8] text-[#2C2216] border-[#DFD2B5]'
      : theme === 'light'
        ? 'bg-[#F8FAFC] text-[#0F172A] border-slate-200'
        : 'bg-[#10141F] text-[#E2E8F0] border-white/10';

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top reader toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-panel px-4 py-3">
        <Link
          to={`/novel/${novel.slug}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-amber-300"
        >
          <ArrowLeft className="h-4 w-4" />
          {novel.title}
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-inset px-2 py-1">
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(14, s - 1))}
              aria-label={t('Perkecil teks', 'Decrease text size')}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-xs font-semibold text-slate-200">
              {fontSize}px
            </span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(24, s + 1))}
              aria-label={t('Perbesar teks', 'Increase text size')}
              className="p-1 text-slate-300 hover:text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-inset p-1">
            {(
              [
                ['dark', t('Gelap','Dark')],
                ['sepia', 'Sepia'],
                ['light', t('Terang','Light')],
              ] as [ReaderTheme, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTheme(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  theme === key
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Article body */}
      <article
        className={`mt-6 rounded-3xl border px-6 py-10 shadow-2xl transition-colors sm:px-12 sm:py-14 ${themeClass}`}
      >
        <header className="border-b border-current/15 pb-6">
          <p className="text-xs font-bold tracking-widest uppercase opacity-75">
            {novel.title} • Chapter {chapter.number}
          </p>
          <h1 className="font-display mt-2 text-2xl font-bold sm:text-3xl">
            {chapter.title}
          </h1>
          {chapter.publishedAt && (
            <p className="mt-2 text-xs opacity-65">{chapter.publishedAt}</p>
          )}
        </header>

        {chapter.contentHtml ? (
          <div
            style={{ fontSize: `${fontSize}px` }}
            className="novel-prose font-serif-reading mt-8 leading-[1.9]"
            dangerouslySetInnerHTML={{
              __html: sanitizeRichHtml(chapter.contentHtml),
            }}
          />
        ) : (
          <div
            style={{ fontSize: `${fontSize}px` }}
            className="font-serif-reading mt-8 space-y-6 leading-[1.9]"
          >
            {chapter.content.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        )}
      </article>

      {/* Bottom Navigation */}
      <nav className="mt-6 flex flex-wrap items-center justify-between gap-3">
        {prevChapter ? (
          <Link
            to={`/novel/${novel.slug}/chapter/${prevChapter.number}`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-panel px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-amber-400/50 hover:text-amber-300"
          >
            <ChevronLeft className="h-4 w-4" />
            Ch. {prevChapter.number}: {prevChapter.title}
          </Link>
        ) : (
          <span />
        )}

        {nextChapter ? (
          <Link
            to={`/novel/${novel.slug}/chapter/${nextChapter.number}`}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            Ch. {nextChapter.number}: {nextChapter.title}
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link
            to={`/novel/${novel.slug}`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-panel px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-violet-400/50"
          >
            {t('Kembali ke Daftar Chapter', 'Back to chapters')}
          </Link>
        )}
      </nav>
    </main>
  );
}
