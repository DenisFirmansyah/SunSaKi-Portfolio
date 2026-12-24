import { useEffect, useState } from 'react';
import { ArrowDown, BookOpen, Box, Gamepad2, Globe, Image, Mail, Trophy, Waves } from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { usePreferences } from '../../context/Preferences';
import { resolveAssetUrl } from '../../utils/assetUrl';

function TypedTitle({ title }: { title: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(title.length);
      return;
    }
    let index = 0;
    const timer = setInterval(() => {
      setCount(++index);
      if (index >= title.length) clearInterval(timer);
    }, 37);
    return () => clearInterval(timer);
  }, [title]);
  return <p className="typed">
    <span className="invisible">{title}</span>
    <span aria-hidden="true" className="absolute inset-0">{title.slice(0, count)}<i /></span>
    <span className="sr-only">{title}</span>
  </p>;
}

export function HeroSection() {
  const { dataset, defaultDataset } = usePortfolioData();
  const { t } = usePreferences();
  const { profile, settings, websites, models3d, artworks2d, games, novels, achievements } = dataset;
  const { showcase } = settings;
  const stats = [
    { show: showcase.website, label: 'Website', count: websites.length, Icon: Globe },
    { show: showcase['3d'], label: t('Model 3D','3D models'), count: models3d.length, Icon: Box },
    { show: showcase['2d'], label: t('Karya 2D','2D artwork'), count: artworks2d.length, Icon: Image },
    { show: showcase.game, label: 'Game', count: games.length, Icon: Gamepad2 },
    { show: showcase.novel, label: 'Novel', count: novels.length, Icon: BookOpen },
    { show: Object.values(settings.achievements).some(Boolean), label: t('Pencapaian','Achievements'),
      count: achievements.filter(a => settings.achievements[a.category]).length, Icon: Trophy },
  ].filter(stat => stat.show);
  const title = t(profile.headline, profile.headline.replace('Novelis', 'Novelist'));
  const scroll = (id: string) => document.getElementById(id)?.scrollIntoView();

  return <section id="tentang">
    <div className="seascape">
      <div className="hero-inner mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="intro">
          <div className="eyebrow"><Waves size={23} /> {t('Portofolio','Portfolio')}</div>
          <h1>{profile.fullName}</h1>
          <TypedTitle title={title} key={title} />
          {profile.bio.map((p, i) => <p key={i} className="bio">{p === defaultDataset.profile.bio[0]
            ? t(p, 'I’m a student who builds web apps, creates illustrations and 3D models, develops games, and writes fiction under the pen name SunSaKi.') : p}</p>)}
          <div className="actions">
            {Object.values(showcase).some(Boolean) && <button onClick={() => scroll('karya')}>
              {t('Lihat Karya','View work')} <ArrowDown size={17}/>
            </button>}
            <button onClick={() => scroll('kontak')}><Mail size={17}/> {t('Hubungi Saya','Contact me')}</button>
          </div>
        </div>
        <div className="portrait">
          <div className="compass" aria-hidden="true" />
          <img src={resolveAssetUrl('Denis F.png')} alt={profile.fullName} fetchPriority="high"/>
        </div>
      </div>
    </div>
    {stats.length > 0 && <div className="statistics">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {stats.map(({label, count, Icon}) => <div key={label}>
          <Icon/><strong>{count}</strong><span>{label}</span>
        </div>)}
      </div>
    </div>}
  </section>;
}
