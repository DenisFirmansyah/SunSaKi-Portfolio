import translations from '../../data/skills.en.json';
import { usePreferences } from '../../context/Preferences';
import {
  BookOpen,
  Box,
  Code2,
  FileSpreadsheet,
  Gamepad2,
  Palette,
} from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import type { SkillGroup } from '../../types/portfolio';

const ICON_MAP: Record<SkillGroup['icon'], typeof Code2> = {
  code: Code2,
  box: Box,
  palette: Palette,
  gamepad: Gamepad2,
  book: BookOpen,
  'file-spreadsheet': FileSpreadsheet,
};

export function SkillsSection() {
  const { dataset } = usePortfolioData();
  const { t } = usePreferences();
  const translate = (value: string) => t(value, (translations as Record<string, string>)[value] ?? value);
  const skillGroups = dataset.profile.skillGroups.filter(g => !dataset.settings.hiddenGroups?.includes(g.id));
  if (!skillGroups.length) return null;

  return (
    <section id="keahlian" className="border-b border-white/[0.08] py-12 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <p className="text-xs font-medium tracking-widest text-amber-400 uppercase">
            {t('Keahlian', 'Skills')}
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">
            {t('Bidang Keahlian', 'Areas of expertise')}
          </h2>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skillGroups.map((group) => {
            const Icon = ICON_MAP[group.icon] ?? Code2;
            return (
              <article
                key={group.id}
                className="flex flex-col rounded-xl border border-white/[0.08] bg-panel p-5 transition-colors hover:border-white/20"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-slate-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {translate(group.title)}
                  </h3>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  {translate(group.summary)}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5 pt-1">
                  {group.skills.filter(skill => !dataset.settings.hiddenSkills?.[group.id]?.includes(skill)).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-slate-300"
                    >
                      {translate(skill)}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
