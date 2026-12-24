import { usePreferences } from '../context/Preferences';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ChevronRight,
  ExternalLink,
  GitBranch,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import type { NovelBranchManifest } from '../types/portfolio';
import {
  buildMailtoUrl,
  buildWhatsAppUrl,
  resolveAssetUrl,
} from '../utils/assetUrl';
import { getChapterKey, loadNovelManifest } from '../utils/novelLoader';
import {
  getNovelProgress,
  resetNovelProgress,
  type NovelReadingProgress,
} from '../utils/novelProgress';

type DetailTab = 'episodes' | 'routemap';

export function NovelDetailPage() {
  const { t } = usePreferences();
  const { slug } = useParams<{ slug: string }>();
  const { dataset, isUsingLocalDraft } = usePortfolioData();
  const novel = dataset.novels.find((n) => n.slug === slug);

  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [manifest, setManifest] = useState<NovelBranchManifest | null>(null);
  const [loadingManifest, setLoadingManifest] = useState(false);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [progress, setProgress] = useState<NovelReadingProgress | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('episodes');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setConfirmReset(false);
    setActiveTab('episodes');
    if (!novel) {
      setManifest(null);
      setProgress(null);
      return;
    }

    setProgress(getNovelProgress(novel.slug));

    let cancelled = false;
    setLoadingManifest(true);
    setManifestError(null);

    loadNovelManifest(novel, isUsingLocalDraft && novel.chapters.length > 0)
      .then((res) => {
        if (cancelled) return;
        setManifest(res);
      })
      .catch((err) => {
        if (cancelled) return;
        setManifestError((err as Error).message);
      })
      .finally(() => {
        if (!cancelled) setLoadingManifest(false);
      });

    return () => {
      cancelled = true;
    };
  }, [novel, isUsingLocalDraft]);

  const episodes = manifest?.episodes ?? novel?.chapters ?? [];
  const isBranching = novel?.storyMode === 'branching';
  const startNodeId =
    manifest?.startNodeId ||
    novel?.startNodeId ||
    (episodes[0] ? getChapterKey(episodes[0]) : '');

  const episodeByKey = useMemo(() => {
    const map = new Map<string, (typeof episodes)[number]>();
    for (const ep of episodes) {
      map.set(getChapterKey(ep), ep);
    }
    return map;
  }, [episodes]);

  const totalEndings = useMemo(
    () => episodes.filter((ep) => ep.isEnding).length,
    [episodes]
  );

  const visitedSet = useMemo(() => {
    const s = new Set<string>(progress?.visitedNodeIds ?? []);
    if (startNodeId) s.add(startNodeId);
    return s;
  }, [progress, startNodeId]);

  const unlockedEpisodes = useMemo(() => {
    if (!isBranching) return episodes;
    return episodes.filter((ep) => visitedSet.has(getChapterKey(ep)));
  }, [isBranching, episodes, visitedSet]);

  if (!novel) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-bold text-white">
          {t('Novel Tidak Ditemukan', 'Novel not found')}
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          {t(
            'Karya novel yang Anda cari tidak tersedia atau telah dihapus.',
            'This novel is no longer available.'
          )}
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

  const handleResetProgress = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetNovelProgress(novel.slug);
    setProgress(null);
    setConfirmReset(false);
  };

  const lastVisitedValid =
    progress?.lastNodeId && episodeByKey.has(progress.lastNodeId)
      ? episodeByKey.get(progress.lastNodeId)
      : undefined;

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
              {isBranching && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 text-xs font-semibold text-amber-200">
                  <GitBranch className="h-3 w-3" />
                  {t('Cerita Bercabang', 'Branching Story')}
                </span>
              )}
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
              {t('Ditulis oleh', 'Written by')}{' '}
              <strong className="text-amber-300">{penName}</strong> ({fullName})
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

          {novel.isReadable && startNodeId && (
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
              {isBranching && lastVisitedValid ? (
                <>
                  <Link
                    to={`/novel/${novel.slug}/chapter/${getChapterKey(lastVisitedValid)}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {t('Lanjutkan:', 'Continue:')} Ch. {lastVisitedValid.number}
                  </Link>
                  <Link
                    to={`/novel/${novel.slug}/chapter/${startNodeId}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10"
                  >
                    <BookOpen className="h-4 w-4" />
                    {t('Mulai dari Awal', 'Start over')}
                  </Link>
                </>
              ) : (
                <Link
                  to={`/novel/${novel.slug}/chapter/${startNodeId}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-300"
                >
                  <BookOpen className="h-4 w-4" />
                  {t('Mulai Membaca Chapter', 'Start reading chapter')}{' '}
                  {episodes[0]?.number ?? 1}
                </Link>
              )}

              {isBranching && progress && (
                <button
                  type="button"
                  onClick={handleResetProgress}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium cursor-pointer ${
                    confirmReset
                      ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                      : 'border-white/10 text-slate-400 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {confirmReset
                    ? t('Klik lagi untuk reset', 'Click again to reset')
                    : t('Reset Progres', 'Reset progress')}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Chapter List / Route Map OR Access Request */}
      <section className="mt-8">
        {novel.isReadable ? (
          <div className="rounded-2xl border border-white/[0.08] bg-panel p-6 sm:p-8">
            {loadingManifest ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
                {t('Memuat daftar episode...', 'Loading episodes...')}
              </div>
            ) : manifestError ? (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">
                {manifestError}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      {isBranching
                        ? t('Alur & Episode Terbuka', 'Routes & Unlocked Episodes')
                        : t('Daftar Chapter', 'Chapters')}
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {isBranching
                        ? t(
                            'Hanya episode yang sudah Anda lalui yang ditampilkan agar bebas spoiler.',
                            'Only visited episodes are revealed to prevent spoilers.'
                          )
                        : t(
                            'Pilih chapter di bawah untuk mulai membaca.',
                            'Choose a chapter to start reading.'
                          )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isBranching && totalEndings > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">
                        <Sparkles className="h-3.5 w-3.5" />
                        {progress?.unlockedEndings.length ?? 0}/{totalEndings}{' '}
                        {t('Ending', 'Endings')}
                      </span>
                    )}
                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
                      {isBranching
                        ? `${unlockedEpisodes.length}/${episodes.length} ${t('Episode', 'Episodes')}`
                        : `${episodes.length} Chapter`}
                    </span>
                  </div>
                </div>

                {/* Branching Sub-Tabs */}
                {isBranching && (
                  <div className="mt-5 flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('episodes')}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                        activeTab === 'episodes'
                          ? 'border-white bg-ink text-page'
                          : 'border-white/[0.08] text-slate-400 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      {t('Episode Terbuka', 'Unlocked Episodes')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('routemap')}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                        activeTab === 'routemap'
                          ? 'border-white bg-ink text-page'
                          : 'border-white/[0.08] text-slate-400 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <GitBranch className="h-3.5 w-3.5" />
                      {t('Peta Rute', 'Route Map')}
                    </button>
                  </div>
                )}

                {(!isBranching || activeTab === 'episodes') && (
                  <div className="mt-5 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-inset">
                    {unlockedEpisodes.map((ch) => {
                      const key = getChapterKey(ch);
                      const chosenId = progress?.choicesMade[key];
                      const chosenOpt = chosenId
                        ? ch.choices?.find((o) => o.id === chosenId)
                        : undefined;
                      return (
                        <Link
                          key={key}
                          to={`/novel/${novel.slug}/chapter/${key}`}
                          className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-white/5"
                        >
                          <div className="flex min-w-0 items-center gap-4">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 font-display text-sm font-bold text-violet-300">
                              {ch.number}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-semibold text-amber-300/90">
                                  Chapter {ch.number}
                                </span>
                                {ch.routeLabel && (
                                  <span className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                                    {ch.routeLabel}
                                  </span>
                                )}
                                {ch.isEnding && (
                                  <span className="rounded border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                    Ending
                                  </span>
                                )}
                              </div>
                              <span className="font-display block truncate text-base font-bold text-white transition-colors group-hover:text-violet-300">
                                {ch.title}
                              </span>
                              {chosenOpt && (
                                <span className="mt-0.5 block truncate text-[11px] text-slate-400">
                                  {t('Pilihan Anda:', 'Your choice:')} {chosenOpt.label}
                                </span>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="h-5 w-5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-violet-300" />
                        </Link>
                      );
                    })}
                  </div>
                )}

                {isBranching && activeTab === 'routemap' && (
                  <div className="mt-5 space-y-4">
                    {unlockedEpisodes.map((ep) => {
                      const key = getChapterKey(ep);
                      const chosenId = progress?.choicesMade[key];
                      const hasChoices = ep.choices && ep.choices.length > 0;
                      const linearNext = ep.nextNodeId
                        ? episodeByKey.get(ep.nextNodeId)
                        : undefined;

                      return (
                        <div
                          key={key}
                          className="rounded-xl border border-white/10 bg-inset p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Link
                              to={`/novel/${novel.slug}/chapter/${key}`}
                              className="group inline-flex flex-wrap items-center gap-2"
                            >
                              <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                                Ch. {ep.number}
                              </span>
                              <span className="font-display text-sm font-bold text-white group-hover:text-amber-300">
                                {ep.title}
                              </span>
                              {ep.routeLabel && (
                                <span className="text-[11px] text-slate-400">
                                  · {ep.routeLabel}
                                </span>
                              )}
                            </Link>
                            {ep.isEnding && (
                              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                                {ep.endingTitle || 'Ending'}
                              </span>
                            )}
                          </div>

                          {hasChoices && (
                            <div className="mt-3 ml-3 space-y-2 border-l-2 border-white/10 pl-4">
                              {ep.choices!.map((choice) => {
                                const isChosen = chosenId === choice.id;
                                const targetUnlocked = choice.nextNodeId
                                  ? visitedSet.has(choice.nextNodeId)
                                  : false;
                                const targetEp = choice.nextNodeId
                                  ? episodeByKey.get(choice.nextNodeId)
                                  : undefined;

                                return (
                                  <div
                                    key={choice.id}
                                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                                      isChosen
                                        ? 'border-amber-400/35 bg-amber-500/10 text-amber-100'
                                        : 'border-white/[0.06] bg-panel/60 text-slate-400'
                                    }`}
                                  >
                                    <span className="min-w-0 flex-1">
                                      {isChosen ? '✓ ' : '• '}
                                      {choice.label}
                                    </span>

                                    {choice.nextNodeId && targetUnlocked && targetEp ? (
                                      <Link
                                        to={`/novel/${novel.slug}/chapter/${choice.nextNodeId}`}
                                        className="shrink-0 font-semibold text-amber-300 hover:underline"
                                      >
                                        → Ch. {targetEp.number} ({targetEp.routeLabel || targetEp.title})
                                      </Link>
                                    ) : (
                                      <span className="shrink-0 text-[11px] text-slate-500">
                                        {t('Belum dieksplorasi', 'Unexplored')}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {!hasChoices && linearNext && (
                            <div className="mt-2.5 ml-3 border-l-2 border-white/10 pl-4 text-xs text-slate-400">
                              {visitedSet.has(getChapterKey(linearNext)) ? (
                                <Link
                                  to={`/novel/${novel.slug}/chapter/${getChapterKey(linearNext)}`}
                                  className="hover:text-amber-300"
                                >
                                  → Ch. {linearNext.number}: {linearNext.title}
                                </Link>
                              ) : (
                                <span>→ {t('Belum dibaca', 'Not read yet')}</span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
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
              {t('Kirim permintaan akses kepada', 'Request access from')}{' '}
              {penName} ({fullName}):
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
                  <span>
                    {t('Formulir Permintaan Eksternal', 'External request form')}
                  </span>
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
