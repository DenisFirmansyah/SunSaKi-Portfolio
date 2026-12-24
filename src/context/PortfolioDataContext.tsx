import { usePreferences } from './Preferences';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import settingsJson from '../data/settings.json';
import profileJson from '../data/profile.json';
import achievementsJson from '../data/achievements.json';
import websitesJson from '../data/websites.json';
import models3dJson from '../data/models3d.json';
import artworks2dJson from '../data/artworks2d.json';
import gamesJson from '../data/games.json';
import novelsJson from '../data/novels.json';
import type { PortfolioDataset, VisibilitySettings } from '../types/portfolio';
import { IS_STUDIO_ENABLED } from '../utils/studioAccess';

const DRAFT_STORAGE_KEY = 'sunsaki_portfolio_draft_v1';

const DEFAULT_DATASET: PortfolioDataset = {
  settings: settingsJson as VisibilitySettings,
  profile: profileJson as PortfolioDataset['profile'],
  achievements: achievementsJson as PortfolioDataset['achievements'],
  websites: websitesJson as PortfolioDataset['websites'],
  models3d: models3dJson as PortfolioDataset['models3d'],
  artworks2d: artworks2dJson as PortfolioDataset['artworks2d'],
  games: gamesJson as PortfolioDataset['games'],
  novels: novelsJson as PortfolioDataset['novels'],
};

interface PortfolioDataContextValue {
  dataset: PortfolioDataset;
  defaultDataset: PortfolioDataset;
  isUsingLocalDraft: boolean;
  updateDataset: (next: PortfolioDataset) => void;
  updateSection: <K extends keyof PortfolioDataset>(
    key: K,
    value: PortfolioDataset[K]
  ) => void;
  resetDraft: () => void;
}

const PortfolioDataContext = createContext<PortfolioDataContextValue | null>(null);

function loadInitialDataset(): { data: PortfolioDataset; hasDraft: boolean } {
  if (!IS_STUDIO_ENABLED) {
    return { data: DEFAULT_DATASET, hasDraft: false };
  }
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return { data: DEFAULT_DATASET, hasDraft: false };
    const parsed = JSON.parse(raw) as Partial<PortfolioDataset>;
    const mergedSettings: VisibilitySettings = {
      ...parsed.settings,
      showcase: {
        ...DEFAULT_DATASET.settings.showcase,
        ...(parsed.settings?.showcase ?? {}),
      },
      achievements: {
        ...DEFAULT_DATASET.settings.achievements,
        ...(parsed.settings?.achievements ?? {}),
      },
    };
    if (parsed.profile?.headline?.startsWith('Mahasiswa Multi-Disiplin: Web Developer,')) {
      parsed.profile.headline = profileJson.headline;
    }
    return {
      data: {
        settings: mergedSettings,
        profile: parsed.profile ?? DEFAULT_DATASET.profile,
        achievements: parsed.achievements ?? DEFAULT_DATASET.achievements,
        websites: parsed.websites ?? DEFAULT_DATASET.websites,
        models3d: parsed.models3d ?? DEFAULT_DATASET.models3d,
        artworks2d: parsed.artworks2d ?? DEFAULT_DATASET.artworks2d,
        games: parsed.games ?? DEFAULT_DATASET.games,
        novels: parsed.novels ?? DEFAULT_DATASET.novels,
      },
      hasDraft: true,
    };
  } catch {
    return { data: DEFAULT_DATASET, hasDraft: false };
  }
}

export function PortfolioDataProvider({ children }: { children: React.ReactNode }) {
  const { english } = usePreferences();
  const initial = useMemo(() => loadInitialDataset(), []);
  const [dataset, setDataset] = useState<PortfolioDataset>(initial.data);
  const [isUsingLocalDraft, setIsUsingLocalDraft] = useState<boolean>(initial.hasDraft);

  useEffect(() => {
    document.title = `${dataset.profile.penName} — ${english ? 'Portfolio' : 'Portofolio'} ${dataset.profile.fullName}`;
  }, [english, dataset.profile.penName, dataset.profile.fullName]);

  const persistDraft = (next: PortfolioDataset) => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
      setIsUsingLocalDraft(true);
    } catch {
      // Abaikan jika storage penuh/dibatasi browser
    }
  };

  const updateDataset = (next: PortfolioDataset) => {
    setDataset(next);
    persistDraft(next);
  };

  const updateSection = <K extends keyof PortfolioDataset>(
    key: K,
    value: PortfolioDataset[K]
  ) => {
    setDataset((prev) => {
      const next = { ...prev, [key]: value };
      persistDraft(next);
      return next;
    });
  };

  const resetDraft = () => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Abaikan
    }
    setDataset(DEFAULT_DATASET);
    setIsUsingLocalDraft(false);
  };

  return (
    <PortfolioDataContext.Provider
      value={{
        dataset,
        defaultDataset: DEFAULT_DATASET,
        isUsingLocalDraft,
        updateDataset,
        updateSection,
        resetDraft,
      }}
    >
      {children}
    </PortfolioDataContext.Provider>
  );
}

export function usePortfolioData(): PortfolioDataContextValue {
  const ctx = useContext(PortfolioDataContext);
  if (!ctx) {
    throw new Error('usePortfolioData harus digunakan di dalam PortfolioDataProvider');
  }
  return ctx;
}
