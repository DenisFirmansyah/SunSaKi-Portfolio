import { ArrowDownRight } from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';

export function HeroSection() {
  const { dataset } = usePortfolioData();
  const {
    profile,
    settings,
    websites,
    models3d,
    artworks2d,
    games,
    novels,
    achievements,
  } = dataset;

  const visibleAchievementsCount = achievements.filter(
    (item) => settings.achievements[item.category]
  ).length;

  const stats = [
    ...(settings.showcase.website ? [{ label: 'Website', value: websites.length }] : []),
    ...(settings.showcase['3d'] ? [{ label: 'Model 3D', value: models3d.length }] : []),
    ...(settings.showcase['2d'] ? [{ label: 'Karya 2D', value: artworks2d.length }] : []),
    ...(settings.showcase.game ? [{ label: 'Game', value: games.length }] : []),
    ...(settings.showcase.novel ? [{ label: 'Novel', value: novels.length }] : []),
    ...(Object.values(settings.achievements).some(Boolean)
      ? [{ label: 'Pencapaian', value: visibleAchievementsCount }]
      : []),
  ];

  const hasShowcase = Object.values(settings.showcase).some(Boolean);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="tentang"
      className="border-b border-white/[0.08] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-400">
            <span className="text-amber-400">{profile.penName}</span>
            <span>•</span>
            <span>{profile.location}</span>
            <span>•</span>
            <span>{profile.availability}</span>
          </div>

          <h1 className="font-display mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {profile.fullName}
          </h1>

          <p className="mt-4 text-base font-medium leading-relaxed text-slate-300 sm:text-lg">
            {profile.headline}
          </p>

          <div className="mt-6 space-y-3 text-sm leading-relaxed text-slate-400 sm:text-base">
            {profile.bio.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {hasShowcase && (
              <button
                type="button"
                onClick={() => scrollTo('karya')}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200 cursor-pointer"
              >
                Lihat Karya
                <ArrowDownRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => scrollTo('keahlian')}
              className="rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:border-white/30 hover:text-white cursor-pointer"
            >
              Daftar Keahlian
            </button>
          </div>
        </div>

        {stats.length > 0 && (
          <div className="mt-14 grid grid-cols-2 gap-6 border-t border-white/[0.08] pt-8 sm:grid-cols-3 lg:grid-cols-6">
            {stats.map((st) => (
              <div key={st.label}>
                <span className="font-display block text-2xl font-bold text-white">
                  {st.value}
                </span>
                <span className="mt-0.5 block text-xs text-slate-400">
                  {st.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
