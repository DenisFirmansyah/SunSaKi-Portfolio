import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Box,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  Layers,
} from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import type {
  Artwork2DItem,
  Model3DItem,
  WebsiteProject,
  WorkCategoryKey,
} from '../../types/portfolio';
import { resolveAssetUrl } from '../../utils/assetUrl';

type LibraryTab = 'semua' | WorkCategoryKey;

interface LibrarySectionProps {
  onSelectWebsite: (item: WebsiteProject) => void;
  onSelectModel3D: (item: Model3DItem) => void;
  onSelectArtwork2D: (item: Artwork2DItem) => void;
}

const WORK_CATEGORIES: WorkCategoryKey[] = [
  'website',
  '3d',
  '2d',
  'game',
  'novel',
];

export function LibrarySection({
  onSelectWebsite,
  onSelectModel3D,
  onSelectArtwork2D,
}: LibrarySectionProps) {
  const { dataset } = usePortfolioData();
  const { showcase } = dataset.settings;
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as LibraryTab | null;

  const enabledCategories = WORK_CATEGORIES.filter((cat) => showcase[cat]);

  const isTabAllowed = (tab: LibraryTab | null): tab is LibraryTab => {
    if (!tab) return false;
    if (tab === 'semua') return true;
    return Boolean(showcase[tab]);
  };

  const [activeTab, setActiveTab] = useState<LibraryTab>(
    isTabAllowed(tabParam) ? tabParam : 'semua'
  );

  useEffect(() => {
    if (isTabAllowed(tabParam)) {
      setActiveTab(tabParam);
    } else if (activeTab !== 'semua' && !showcase[activeTab]) {
      setActiveTab('semua');
      setSearchParams({}, { replace: true });
    }
  }, [tabParam, showcase]);

  // Sembunyikan seluruh seksi jika semua showcase dinonaktifkan dari Studio
  if (enabledCategories.length === 0) {
    return null;
  }

  const handleSelectTab = (tab: LibraryTab) => {
    setActiveTab(tab);
    if (tab === 'semua') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab }, { replace: true });
    }
  };

  const totalVisible =
    (showcase.website ? dataset.websites.length : 0) +
    (showcase['3d'] ? dataset.models3d.length : 0) +
    (showcase['2d'] ? dataset.artworks2d.length : 0) +
    (showcase.game ? dataset.games.length : 0) +
    (showcase.novel ? dataset.novels.length : 0);

  const tabs: {
    key: LibraryTab;
    label: string;
    count: number;
    icon: typeof Layers;
  }[] = [
    { key: 'semua', label: 'Semua', count: totalVisible, icon: Layers },
    ...(showcase.website
      ? [{ key: 'website' as LibraryTab, label: 'Website', count: dataset.websites.length, icon: Globe }]
      : []),
    ...(showcase['3d']
      ? [{ key: '3d' as LibraryTab, label: '3D', count: dataset.models3d.length, icon: Box }]
      : []),
    ...(showcase['2d']
      ? [{ key: '2d' as LibraryTab, label: '2D', count: dataset.artworks2d.length, icon: ImageIcon }]
      : []),
    ...(showcase.game
      ? [{ key: 'game' as LibraryTab, label: 'Game', count: dataset.games.length, icon: Gamepad2 }]
      : []),
    ...(showcase.novel
      ? [{ key: 'novel' as LibraryTab, label: 'Novel', count: dataset.novels.length, icon: BookOpen }]
      : []),
  ];

  const showCategory = (cat: WorkCategoryKey) =>
    showcase[cat] && (activeTab === 'semua' || activeTab === cat);

  return (
    <section id="karya" className="border-b border-white/[0.08] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div>
          <p className="text-xs font-medium tracking-widest text-amber-400 uppercase">
            Library
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">
            Karya Berdasarkan Kategori
          </h2>
        </div>

        {/* Minimalist Filter Tabs */}
        <div className="mt-7 flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleSelectTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'border-white bg-white text-slate-950'
                    : 'border-white/[0.08] bg-transparent text-slate-400 hover:border-white/25 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span
                  className={isActive ? 'text-slate-600' : 'text-slate-500'}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-12 space-y-14">
          {/* 1. WEBSITE */}
          {showCategory('website') && (
            <div>
              <h3 className="font-display mb-5 text-lg font-semibold text-white">
                Website
              </h3>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {dataset.websites.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectWebsite(item)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#111318] text-left transition-colors hover:border-white/25 cursor-pointer"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#090B0E]">
                      <img
                        src={resolveAssetUrl(item.thumbnail)}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <h4 className="font-display text-base font-semibold text-white group-hover:text-amber-300">
                        {item.name}
                      </h4>
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 2. 3D MODELS - HANYA Nama Model di bawah thumbnail */}
          {showCategory('3d') && (
            <div>
              <h3 className="font-display mb-5 text-lg font-semibold text-white">
                Model 3D
              </h3>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {dataset.models3d.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectModel3D(item)}
                    className="group overflow-hidden rounded-xl border border-white/[0.08] bg-[#111318] text-left transition-colors hover:border-white/25 cursor-pointer"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#090B0E]">
                      <img
                        src={resolveAssetUrl(item.thumbnail)}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute top-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-[#0A0B0E]/80 text-slate-200 backdrop-blur-sm"
                      >
                        <Box className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="px-4 py-3.5">
                      <h4 className="font-display text-sm font-semibold text-white group-hover:text-amber-300">
                        {item.name}
                      </h4>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. 2D ARTWORKS - HANYA Nama Gambar di bawah thumbnail */}
          {showCategory('2d') && (
            <div>
              <h3 className="font-display mb-5 text-lg font-semibold text-white">
                Karya 2D
              </h3>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {dataset.artworks2d.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectArtwork2D(item)}
                    className="group overflow-hidden rounded-xl border border-white/[0.08] bg-[#111318] text-left transition-colors hover:border-white/25 cursor-pointer"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#090B0E]">
                      <img
                        src={resolveAssetUrl(item.thumbnail)}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="px-4 py-3">
                      <h4 className="font-display text-sm font-semibold text-white group-hover:text-amber-300">
                        {item.name}
                      </h4>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. GAME - Nama Game, Genre, Kategori Pembuatan */}
          {showCategory('game') && (
            <div>
              <h3 className="font-display mb-5 text-lg font-semibold text-white">
                Game
              </h3>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {dataset.games.map((game) => (
                  <Link
                    key={game.id}
                    to={`/game/${game.slug}`}
                    className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#111318] transition-colors hover:border-white/25"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#090B0E]">
                      <img
                        src={resolveAssetUrl(game.thumbnail)}
                        alt={game.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h4 className="font-display text-base font-semibold text-white group-hover:text-amber-300">
                          {game.title}
                        </h4>
                        <p className="mt-1 text-xs text-slate-400">
                          {game.genres.join(', ')}
                        </p>
                      </div>
                      <div className="mt-3">
                        <span className="inline-flex items-center rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-amber-300">
                          {game.creationCategory}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* 5. NOVEL - Judul dan Genre */}
          {showCategory('novel') && (
            <div>
              <h3 className="font-display mb-5 text-lg font-semibold text-white">
                Novel
              </h3>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {dataset.novels.map((novel) => (
                  <Link
                    key={novel.id}
                    to={`/novel/${novel.slug}`}
                    className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#111318] transition-colors hover:border-white/25"
                  >
                    <div className="aspect-[2/3] w-full overflow-hidden bg-[#090B0E]">
                      <img
                        src={resolveAssetUrl(novel.cover)}
                        alt={novel.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-4">
                      <h4 className="font-display text-sm font-semibold text-white group-hover:text-amber-300">
                        {novel.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-400">
                        {novel.genres.join(' • ')}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
