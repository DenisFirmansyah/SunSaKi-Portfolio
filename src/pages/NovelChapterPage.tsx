import { usePreferences } from '../context/Preferences';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Loader2,
  Lock,
  Minus,
  Plus,
  Sparkles,
} from 'lucide-react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import type { NovelBranchManifest, NovelChapter } from '../types/portfolio';
import {
  getChapterKey,
  loadEpisodeContent,
  loadNovelManifest,
} from '../utils/novelLoader';
import {
  getNovelProgress,
  recordEpisodeChoice,
  recordEpisodeVisit,
} from '../utils/novelProgress';
import { sanitizeRichHtml } from '../utils/richText';

type ReaderTheme = 'dark' | 'sepia' | 'light';

export function NovelChapterPage() {
  const { t } = usePreferences();
  const { slug, chapterNumber } = useParams<{
    slug: string;
    chapterNumber: string;
  }>();
  const { dataset, isUsingLocalDraft } = usePortfolioData();
  const novel = dataset.novels.find((n) => n.slug === slug);

  const [fontSize, setFontSize] = useState(18);
  const [theme, setTheme] = useState<ReaderTheme>('dark');

  const [manifest, setManifest] = useState<NovelBranchManifest | null>(null);
  const [chapter, setChapter] = useState<NovelChapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [prevVisitedKey, setPrevVisitedKey] = useState<string | null>(null);

  const isBranching = novel?.storyMode === 'branching';

  useEffect(() => {
    if (!novel || !novel.isReadable) {
      setLoading(false);
      setManifest(null);
      setChapter(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    const preferInline = isUsingLocalDraft && novel.chapters.length > 0;

    loadNovelManifest(novel, preferInline)
      .then(async (loadedManifest) => {
        if (cancelled) return;
        setManifest(loadedManifest);

        const param = chapterNumber ?? '';
        const foundMeta =
          loadedManifest.episodes.find((ep) => getChapterKey(ep) === param) ||
          loadedManifest.episodes.find((ep) => String(ep.number) === param);

        if (!foundMeta) {
          setChapter(null);
          return;
        }

        const fullEp = await loadEpisodeContent(foundMeta, preferInline);
        if (cancelled) return;
        setChapter(fullEp);

        if (isBranching) {
          const epKey = getChapterKey(fullEp);
          const prog = recordEpisodeVisit(novel.slug, epKey, Boolean(fullEp.isEnding));
          const savedChoice = prog.choicesMade[epKey] ?? null;
          setSelectedChoiceId(savedChoice);

          const visitIdx = prog.visitedNodeIds.indexOf(epKey);
          setPrevVisitedKey(
            visitIdx > 0 ? prog.visitedNodeIds[visitIdx - 1] : null
          );
        } else {
          setSelectedChoiceId(null);
          setPrevVisitedKey(null);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError((err as Error).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [novel, chapterNumber, isBranching, isUsingLocalDraft]);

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
            {t(
              'Chapter tidak tersedia untuk pembacaan publik.',
              'These chapters are unavailable for public reading.'
            )}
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

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-24 text-center text-sm text-slate-400">
        <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-amber-400" />
        {t('Memuat isi episode...', 'Loading episode...')}
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/10 p-6 text-sm text-rose-200">
          {loadError}
        </div>
        <Link
          to={`/novel/${novel.slug}`}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Kembali ke Detail Novel', 'Back to novel details')}
        </Link>
      </main>
    );
  }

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

  const episodes = manifest?.episodes ?? novel.chapters;
  const activeKey = getChapterKey(chapter);
  const currentIndex = episodes.findIndex((c) => getChapterKey(c) === activeKey);

  // Branching choice resolution
  const hasChoices = Boolean(
    isBranching && chapter.choices && chapter.choices.length > 0
  );
  const selectedChoice = hasChoices
    ? chapter.choices?.find((c) => c.id === selectedChoiceId) ?? null
    : null;

  const findEpisodeByKey = (key?: string | null) =>
    key ? episodes.find((e) => getChapterKey(e) === key) ?? null : null;

  // Linear nav fallback
  const linearPrev = currentIndex > 0 ? episodes[currentIndex - 1] : null;
  const linearNext =
    currentIndex >= 0 && currentIndex < episodes.length - 1
      ? episodes[currentIndex + 1]
      : null;

  const resolvedPrevEp = isBranching
    ? findEpisodeByKey(prevVisitedKey)
    : linearPrev;

  const resolvedNextId = isBranching
    ? selectedChoice?.nextNodeId || (!hasChoices ? chapter.nextNodeId : undefined)
    : undefined;
  const resolvedNextEp = isBranching
    ? findEpisodeByKey(resolvedNextId)
    : linearNext;

  const handleSelectChoice = (choiceId: string) => {
    setSelectedChoiceId(choiceId);
    if (isBranching) {
      recordEpisodeChoice(novel.slug, activeKey, choiceId);
      const saved = getNovelProgress(novel.slug);
      const visitIdx = saved?.visitedNodeIds.indexOf(activeKey) ?? -1;
      if (visitIdx > 0 && saved) {
        setPrevVisitedKey(saved.visitedNodeIds[visitIdx - 1]);
      }
    }
  };

  const themeClass =
    theme === 'sepia'
      ? 'bg-[#F4ECD8] text-[#2C2216] border-[#DFD2B5]'
      : theme === 'light'
        ? 'bg-[#F8FAFC] text-[#0F172A] border-slate-200'
        : 'bg-[#10141F] text-[#E2E8F0] border-white/10';

  const choiceBoxClass =
    theme === 'sepia'
      ? 'bg-[#EAE0C8]/75 border-[#CBBBA0] text-[#2C2216]'
      : theme === 'light'
        ? 'bg-slate-100 border-slate-300 text-slate-900'
        : 'bg-white/[0.04] border-white/15 text-slate-100';

  const choiceBtnIdle =
    theme === 'sepia'
      ? 'border-[#CBBBA0] bg-[#F4ECD8] hover:border-[#8C6A2E]'
      : theme === 'light'
        ? 'border-slate-300 bg-white hover:border-sky-600'
        : 'border-white/10 bg-[#0A0F1A] hover:border-amber-400/60';

  const choiceBtnActive =
    theme === 'sepia'
      ? 'border-[#8C6A2E] bg-[#8C6A2E]/15 ring-1 ring-[#8C6A2E]/40'
      : theme === 'light'
        ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-500/30'
        : 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/40';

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
                ['dark', t('Gelap', 'Dark')],
                ['sepia', 'Sepia'],
                ['light', t('Terang', 'Light')],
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
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-widest uppercase opacity-75">
            <span>
              {novel.title} • Chapter {chapter.number}
            </span>
            {chapter.routeLabel && (
              <span className="inline-flex items-center gap-1 rounded-full border border-current/25 px-2.5 py-0.5 text-[10px] tracking-normal normal-case">
                <GitBranch className="h-3 w-3" />
                {chapter.routeLabel}
              </span>
            )}
          </div>
          <h1 className="font-display mt-2 text-2xl font-bold sm:text-3xl">
            {chapter.title}
          </h1>
          {chapter.publishedAt && (
            <p className="mt-2 text-xs opacity-65">{chapter.publishedAt}</p>
          )}
        </header>

        {/* Main story content */}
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

        {/* Branching Choice Block */}
        {hasChoices && chapter.choices && (
          <section className={`mt-10 rounded-2xl border p-5 sm:p-6 ${choiceBoxClass}`}>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase opacity-80">
              <GitBranch className="h-4 w-4" />
              <span>
                {chapter.choicePrompt ||
                  t('Pilih Alur Cerita', 'Choose Your Path')}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {chapter.choices.map((choice) => {
                const isSelected = selectedChoiceId === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    onClick={() => handleSelectChoice(choice.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all cursor-pointer ${
                      isSelected ? choiceBtnActive : choiceBtnIdle
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">
                      {isSelected ? (
                        <CheckCircle2 className="h-4 w-4 text-amber-400" />
                      ) : (
                        <span className="block h-4 w-4 rounded-full border border-current/35" />
                      )}
                    </span>
                    <span className="leading-relaxed">{choice.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedChoice?.responseHtml && (
              <div
                style={{ fontSize: `${Math.max(15, fontSize - 1)}px` }}
                className="novel-prose font-serif-reading mt-5 border-t border-current/15 pt-5 leading-[1.85]"
                dangerouslySetInnerHTML={{
                  __html: sanitizeRichHtml(selectedChoice.responseHtml),
                }}
              />
            )}
          </section>
        )}

        {/* Continuation text after choice (only shown once choice made, or immediately if no choices) */}
        {selectedChoice && chapter.afterChoiceHtml && (
          <div
            style={{ fontSize: `${fontSize}px` }}
            className="novel-prose font-serif-reading mt-10 border-t border-current/15 pt-8 leading-[1.9]"
            dangerouslySetInnerHTML={{
              __html: sanitizeRichHtml(chapter.afterChoiceHtml),
            }}
          />
        )}

        {/* Ending Banner */}
        {isBranching && chapter.isEnding && (
          <div className="mt-10 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-center">
            <Sparkles className="mx-auto h-5 w-5 text-emerald-400" />
            <p className="font-display mt-2 text-base font-bold">
              {chapter.endingTitle || t('Akhir Cabang Cerita', 'Branch Ending')}
            </p>
            <p className="mt-1 text-xs opacity-75">
              {t(
                'Kembali ke halaman novel untuk melihat Peta Rute atau menjelajahi pilihan lain.',
                'Return to the novel page to explore the Route Map or try another path.'
              )}
            </p>
          </div>
        )}
      </article>

      {/* Bottom Navigation */}
      <nav className="mt-6 flex flex-wrap items-center justify-between gap-3">
        {resolvedPrevEp ? (
          <Link
            to={`/novel/${novel.slug}/chapter/${getChapterKey(resolvedPrevEp)}`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-panel px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-amber-400/50 hover:text-amber-300"
          >
            <ChevronLeft className="h-4 w-4" />
            Ch. {resolvedPrevEp.number}: {resolvedPrevEp.title}
          </Link>
        ) : (
          <span />
        )}

        {hasChoices && !selectedChoice ? (
          <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-panel px-4 py-2.5 text-xs font-medium text-slate-400">
            {t(
              'Pilih salah satu opsi di atas untuk melanjutkan',
              'Choose an option above to continue'
            )}
          </span>
        ) : resolvedNextEp ? (
          <Link
            to={`/novel/${novel.slug}/chapter/${getChapterKey(resolvedNextEp)}`}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            <span>
              Ch. {resolvedNextEp.number}: {resolvedNextEp.title}
              {resolvedNextEp.routeLabel && isBranching
                ? ` (${resolvedNextEp.routeLabel})`
                : ''}
            </span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <Link
            to={`/novel/${novel.slug}`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-panel px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-violet-400/50"
          >
            {isBranching
              ? t('Lihat Peta Rute Novel', 'View Route Map')
              : t('Kembali ke Daftar Chapter', 'Back to chapters')}
          </Link>
        )}
      </nav>
    </main>
  );
}
