import { usePreferences } from '../../context/Preferences';
import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import type { SkillCategoryKey } from '../../types/portfolio';

const CATEGORY_LABELS: Record<SkillCategoryKey | 'semua', string> = {
  semua: 'Semua',
  website: 'Website',
  '3d': '3D',
  '2d': '2D',
  game: 'Game',
  novel: 'Novel',
  dokumen: 'Dokumen',
};

const ALL_CATEGORIES: SkillCategoryKey[] = [
  'website',
  '3d',
  '2d',
  'game',
  'novel',
  'dokumen',
];

export function AchievementsSection() {
  const { t } = usePreferences();
  const label = (key: keyof typeof CATEGORY_LABELS) =>
    t(CATEGORY_LABELS[key], key === 'semua' ? 'All' : key === 'dokumen' ? 'Documents' : CATEGORY_LABELS[key]);
  const { dataset } = usePortfolioData();
  const { achievements: visibilityMap } = dataset.settings;
  const [activeFilter, setActiveFilter] = useState<SkillCategoryKey | 'semua'>(
    'semua'
  );

  const enabledCategories = ALL_CATEGORIES.filter((cat) => visibilityMap[cat]);

  useEffect(() => {
    if (activeFilter !== 'semua' && !visibilityMap[activeFilter]) {
      setActiveFilter('semua');
    }
  }, [activeFilter, visibilityMap]);

  if (enabledCategories.length === 0) {
    return null;
  }

  const visibleItems = dataset.achievements.filter(
    (item) => visibilityMap[item.category]
  );

  const filtered =
    activeFilter === 'semua'
      ? visibleItems
      : visibleItems.filter((item) => item.category === activeFilter);

  const filterKeys: (SkillCategoryKey | 'semua')[] = [
    'semua',
    ...enabledCategories,
  ];

  return (
    <section id="pencapaian" className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-widest text-amber-400 uppercase">
              {t('Rekam Jejak','Milestones')}
            </p>
            <h2 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">
              {t('Pencapaian & Pengalaman','Achievements & experience')}
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filterKeys.map((key) => {
              const active = activeFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveFilter(key)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-white bg-ink text-page'
                      : 'border-white/[0.08] text-slate-400 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {label(key)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {filtered.map((ach) => (
            <article
              key={ach.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-panel p-5 transition-colors hover:border-white/20"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-400">
                  <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-slate-300">
                    {label(ach.category)}
                  </span>
                  <span>{ach.year}</span>
                </div>

                <h3 className="font-display mt-3 text-base font-semibold text-white">
                  {ach.title}
                </h3>
                <p className="mt-0.5 text-xs text-amber-300/85">
                  {ach.organizer}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
                  {ach.description}
                </p>
              </div>

              {ach.credentialUrl && (
                <div className="mt-4">
                  <a
                    href={ach.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 underline decoration-white/25 underline-offset-4 hover:text-amber-300"
                  >
                    {t('Lihat Kredensial','View credential')}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
