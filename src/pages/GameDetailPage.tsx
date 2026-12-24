import { usePreferences } from '../context/Preferences';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Cpu,
  ExternalLink,
  Gamepad2,
  Globe,
  HardDrive,
  Info,
  Laptop,
  Layers,
  Maximize2,
  MemoryStick,
  Monitor,
  Play,
  RotateCw,
  Smartphone,
  Tag,
  User,
} from 'lucide-react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import type { GameSpecs, PlatformAvailabilityItem } from '../types/portfolio';
import { resolveAssetUrl } from '../utils/assetUrl';

function renderPlatformIcon(item: PlatformAvailabilityItem) {
  const lower = item.platform.toLowerCase();
  if (item.icon === 'globe' || lower.includes('browser') || lower.includes('web')) {
    return <Globe className="h-4 w-4 text-slate-300" />;
  }
  if (item.icon === 'android' || item.icon === 'apple' || lower.includes('mobile') || lower.includes('android') || lower.includes('ios')) {
    return <Smartphone className="h-4 w-4 text-slate-300" />;
  }
  return <Monitor className="h-4 w-4 text-slate-300" />;
}

function buildSpecChips(specs?: GameSpecs) {
  if (!specs) return [];
  const chips: { key: string; label: string; value: string; icon: typeof Cpu }[] = [];
  if (specs.os) chips.push({ key: 'os', label: 'OS / Browser', value: specs.os, icon: Laptop });
  if (specs.processor) chips.push({ key: 'cpu', label: 'Prosesor', value: specs.processor, icon: Cpu });
  if (specs.memory) chips.push({ key: 'ram', label: 'Memori (RAM)', value: specs.memory, icon: MemoryStick });
  if (specs.graphics) chips.push({ key: 'gpu', label: 'Grafis', value: specs.graphics, icon: Layers });
  if (specs.storage) chips.push({ key: 'storage', label: 'Penyimpanan', value: specs.storage, icon: HardDrive });
  if (specs.notes) chips.push({ key: 'notes', label: 'Catatan', value: specs.notes, icon: Info });
  return chips;
}

export function GameDetailPage() {
  const { t } = usePreferences();
  const { slug } = useParams<{ slug: string }>();
  const { dataset } = usePortfolioData();
  const game = dataset.games.find((g) => g.slug === slug);

  const [started, setStarted] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const playerWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setStarted(false);
    setReloadKey(0);
  }, [slug]);

  const handleFullscreen = () => {
    const el = playerWrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  if (!game) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-bold text-white">
          {t('Game Tidak Ditemukan', 'Game not found')}
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          {t('Karya game yang Anda cari tidak tersedia atau telah dipindahkan.', 'This game is unavailable or has moved.')}
        </p>
        <Link
          to="/?tab=game"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Kembali ke Library Game', 'Back to games')}
        </Link>
      </main>
    );
  }

  const playableSrc = resolveAssetUrl(game.playableUrl);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/?tab=game"
        className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-panel px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-amber-400/40 hover:text-amber-300"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Kembali ke Library Game', 'Back to games')}
      </Link>

      {/* Browser Game Player */}
      <section className="mt-6 overflow-hidden rounded-3xl border border-white/15 bg-inset shadow-2xl">
        <div
          ref={playerWrapperRef}
          className="relative aspect-[16/9] w-full bg-inset"
        >
          {started ? (
            <iframe
              key={reloadKey}
              src={playableSrc}
              title={`Mainkan ${game.title}`}
              className="h-full w-full border-0"
              allow="autoplay; fullscreen; gamepad"
              allowFullScreen
            />
          ) : (
            <div className="relative h-full w-full">
              <img
                src={resolveAssetUrl(game.thumbnail)}
                alt={game.title}
                className="h-full w-full object-cover opacity-55"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-[#090B10] via-[#090B10]/65 to-transparent p-6 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200">
                  <Gamepad2 className="h-3.5 w-3.5" />
                  {t('Versi Browser Playable', 'Browser version')}
                </span>
                <h1 className="font-display mt-3 text-3xl font-bold text-white sm:text-4xl">
                  {game.title}
                </h1>
                <button
                  type="button"
                  onClick={() => setStarted(true)}
                  className="mt-6 inline-flex items-center gap-2.5 rounded-2xl bg-amber-400 px-7 py-3.5 text-base font-bold text-slate-950 shadow-xl shadow-amber-500/25 transition-transform hover:scale-105 hover:bg-amber-300 cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-current" />
                  {t('Klik untuk Memainkan', 'Play game')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Player Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-inset px-5 py-3">
          <p className="text-xs text-slate-300">
            <strong className="text-amber-300">{t('Kontrol:', 'Controls:')}</strong>{' '}
            {game.controlsHint ||
              'Gunakan keyboard / mouse di dalam area permainan.'}
          </p>
          <div className="flex items-center gap-2">
            {started && (
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
                {t('Muat Ulang', 'Reload')}
              </button>
            )}
            <button
              type="button"
              onClick={handleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              {t('Layar Penuh', 'Full screen')}
            </button>
          </div>
        </div>
      </section>

      {/* Game Details Section */}
      <section className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          {/* Logo bersebelahan dengan Nama Game */}
          <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-white/[0.08] bg-panel p-6">
            <img
              src={resolveAssetUrl(game.logo)}
              alt={`Logo ${game.title}`}
              className="h-20 w-20 shrink-0 rounded-2xl border border-white/15 bg-inset object-cover shadow-lg sm:h-24 sm:w-24"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-0.5 text-xs font-semibold text-amber-300">
                  {game.creationCategory}
                </span>
                {game.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-slate-300"
                  >
                    {genre}
                  </span>
                ))}
              </div>
              <h2 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">
                {game.title}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {t('Dikembangkan oleh', 'Developed by')} <strong className="text-slate-200">{game.developer}</strong> • {t('Tahun','Year')} {game.year}
              </p>
            </div>
          </div>

          {/* Tentang Game */}
          <div className="rounded-2xl border border-white/[0.08] bg-panel p-6">
            <h3 className="font-display text-xl font-bold text-white">
              {t('Tentang Game', 'About this game')}
            </h3>
            <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-slate-300 sm:text-base">
              {game.about.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {game.features && game.features.length > 0 && (
              <div className="mt-6 border-t border-white/10 pt-5">
                <h4 className="text-xs font-bold tracking-wider text-amber-400 uppercase">
                  {t('Sorotan Fitur', 'Highlights')}
                </h4>
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  {game.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Ketersediaan Platform */}
          <div className="rounded-2xl border border-white/[0.08] bg-panel p-6">
            <h3 className="font-display text-lg font-semibold text-white">
              {t('Ketersediaan Platform', 'Available platforms')}
            </h3>

            <ul className="mt-4 divide-y divide-white/[0.06]">
              {(game.platformAvailability && game.platformAvailability.length > 0
                ? game.platformAvailability
                : game.platforms.map((plat) => ({
                    platform: plat,
                    minSpecs: game.specs,
                  }))
              ).map((entry) => {
                const chips = buildSpecChips(entry.minSpecs);
                return (
                  <li key={entry.platform} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                      {renderPlatformIcon(entry)}
                      <span>{entry.platform}</span>
                    </div>

                    {chips.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-2 pl-6.5 text-[11px] text-slate-400">
                        {chips.map((chip) => {
                          const ChipIcon = chip.icon;
                          return (
                            <span
                              key={chip.key}
                              title={chip.label}
                              className="inline-flex items-center gap-1.5"
                            >
                              <ChipIcon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                              <span>{chip.value}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Sidebar Info */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-white/[0.08] bg-panel p-6">
            <h3 className="font-display text-lg font-bold text-white">
              {t('Informasi Produksi', 'Production details')}
            </h3>
            <dl className="mt-4 space-y-4">
              <div className="flex items-start gap-3">
                <Tag className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <dt className="text-xs text-slate-400">Genre</dt>
                  <dd className="text-sm font-semibold text-white">
                    {game.genres.join(', ')}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <div>
                  <dt className="text-xs text-slate-400">Developer</dt>
                  <dd className="text-sm font-semibold text-white">
                    {game.developer}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                <div>
                  <dt className="text-xs text-slate-400">{t('Tahun Dibuat', 'Year created')}</dt>
                  <dd className="text-sm font-semibold text-white">
                    {game.year}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Gamepad2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <dt className="text-xs text-slate-400">
                    {t('Kategori Pembuatan', 'Production category')}
                  </dt>
                  <dd className="text-sm font-semibold text-white">
                    {game.creationCategory}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Blok Publish: hanya muncul jika game sudah dipublish */}
          {game.isPublished && (
            <div className="rounded-2xl border border-amber-400/25 bg-panel p-6">
              <div className="flex items-center gap-2 text-amber-300">
                <Globe className="h-4 w-4" />
                <h3 className="font-display text-lg font-bold text-white">
                  {t('Informasi Publikasi', 'Publication details')}
                </h3>
              </div>

              <dl className="mt-4 space-y-4">
                {game.publisher?.name && (
                  <div className="flex items-start gap-3">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <div>
                      <dt className="text-xs text-slate-400">Publisher</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-white">
                        {game.publisher.url ? (
                          <a
                            href={game.publisher.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-amber-300 underline decoration-amber-400/50 underline-offset-4 hover:text-amber-200"
                          >
                            {game.publisher.name}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          game.publisher.name
                        )}
                      </dd>
                    </div>
                  </div>
                )}

                {game.releaseDate && (
                  <div className="flex items-start gap-3">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <div>
                      <dt className="text-xs text-slate-400">{t('Tanggal Rilis', 'Release date')}</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-white">
                        {game.releaseDate}
                      </dd>
                    </div>
                  </div>
                )}
              </dl>

              {game.publishLinks && game.publishLinks.length > 0 && (
                <div className="mt-5 border-t border-white/10 pt-4">
                  <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    {t('Halaman Publikasi (Page View)', 'Publication page')}
                  </span>
                  <div className="mt-3 flex flex-col gap-2.5">
                    {game.publishLinks.map((linkItem, idx) => (
                      <a
                        key={`${linkItem.platform}-${idx}`}
                        href={linkItem.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-inset px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:border-amber-400/50 hover:text-amber-300"
                      >
                        <span>
                          {linkItem.label || `Buka di ${linkItem.platform}`}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-amber-300">
                          {linkItem.platform}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      </section>
    </main>
  );
}
