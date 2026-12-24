import { usePreferences } from '../context/Preferences';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CloudUpload,
  Code2,
  Copy,
  Download,
  Eye,
  Info,
  RotateCcw,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import { usePortfolioData } from '../context/PortfolioDataContext';
import { NovelWordEditor } from '../components/editor/NovelWordEditor';
import type {
  PortfolioDataset,
  SkillCategoryKey,
  WorkCategoryKey,
} from '../types/portfolio';

type SectionKey = keyof PortfolioDataset;
type StudioTab = 'visibility' | 'novel-editor' | 'json';

const SHOWCASE_ITEMS: { key: WorkCategoryKey; label: string }[] = [
  { key: 'website', label: 'Website' },
  { key: '3d', label: 'Model 3D' },
  { key: '2d', label: 'Karya 2D' },
  { key: 'game', label: 'Game' },
  { key: 'novel', label: 'Novel' },
];

const ACHIEVEMENT_ITEMS: { key: SkillCategoryKey; label: string }[] = [
  { key: 'website', label: 'Website' },
  { key: '3d', label: 'Model 3D' },
  { key: '2d', label: 'Karya 2D' },
  { key: 'game', label: 'Game' },
  { key: 'novel', label: 'Novel' },
  { key: 'dokumen', label: 'Dokumen' },
];

const SECTION_META: {
  key: SectionKey;
  label: string;
  fileName: string;
  repoPath: string;
  description: string;
}[] = [
  {
    key: 'settings',
    label: 'Visibilitas',
    fileName: 'settings.json',
    repoPath: 'src/data/settings.json',
    description:
      'Status aktif/nonaktif showcase karya dan pencapaian per kategori.',
  },
  {
    key: 'profile',
    label: 'Profil & Skill',
    fileName: 'profile.json',
    repoPath: 'src/data/profile.json',
    description:
      'Edit nama pena, nama asli, bio perkenalan, kontak, serta daftar keahlian.',
  },
  {
    key: 'achievements',
    label: 'Pencapaian',
    fileName: 'achievements.json',
    repoPath: 'src/data/achievements.json',
    description: 'Tambah atau ubah daftar pencapaian per kategori.',
  },
  {
    key: 'websites',
    label: 'Website',
    fileName: 'websites.json',
    repoPath: 'src/data/websites.json',
    description: 'Atur daftar proyek website, deskripsi, thumbnail, dan URL.',
  },
  {
    key: 'models3d',
    label: 'Model 3D',
    fileName: 'models3d.json',
    repoPath: 'src/data/models3d.json',
    description: 'Kelola daftar model 3D (.glb/.gltf/.obj) dan metadatanya.',
  },
  {
    key: 'artworks2d',
    label: 'Karya 2D',
    fileName: 'artworks2d.json',
    repoPath: 'src/data/artworks2d.json',
    description: 'Kelola daftar ilustrasi 2D dan metadatanya.',
  },
  {
    key: 'games',
    label: 'Game',
    fileName: 'games.json',
    repoPath: 'src/data/games.json',
    description:
      'Kelola game browser playable, platformAvailability, dan info publikasi.',
  },
  {
    key: 'novels',
    label: 'Novel',
    fileName: 'novels.json',
    repoPath: 'src/data/novels.json',
    description: 'Kelola metadata novel, akses baca, dan episode.',
  },
];

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function downloadJsonFile(fileName: string, data: unknown) {
  const formatted = `${JSON.stringify(data, null, 2)}\n`;
  const blob = new Blob([formatted], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function EditorPage() {
  const { t } = usePreferences();
  const { dataset, isUsingLocalDraft, updateSection, resetDraft } =
    usePortfolioData();

  const [studioTab, setStudioTab] = useState<StudioTab>('visibility');
  const [activeKey, setActiveKey] = useState<SectionKey>('settings');
  const [jsonText, setJsonText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const [quickBio, setQuickBio] = useState('');

  // Optional GitHub Sync State (session-only)
  const [showGithubSync, setShowGithubSync] = useState(false);
  const [ghOwner, setGhOwner] = useState(
    () => sessionStorage.getItem('ssk_gh_owner') || ''
  );
  const [ghRepo, setGhRepo] = useState(
    () => sessionStorage.getItem('ssk_gh_repo') || ''
  );
  const [ghBranch, setGhBranch] = useState(
    () => sessionStorage.getItem('ssk_gh_branch') || 'main'
  );
  const [ghToken, setGhToken] = useState(
    () => sessionStorage.getItem('ssk_gh_token') || ''
  );
  const [pushing, setPushing] = useState(false);

  useEffect(() => {
    setJsonText(JSON.stringify(dataset[activeKey], null, 2));
  }, [activeKey, dataset]);

  useEffect(() => {
    setQuickBio(dataset.profile.bio.join('\n\n'));
  }, [dataset.profile.bio]);

  const currentMeta = SECTION_META.find((m) => m.key === activeKey)!;

  const parseCurrentJson = (): unknown | null => {
    try {
      return JSON.parse(jsonText);
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: `Format JSON tidak valid: ${(err as Error).message}`,
      });
      return null;
    }
  };

  const handleToggleShowcase = (key: WorkCategoryKey) => {
    const nextSettings = {
      ...dataset.settings,
      showcase: {
        ...dataset.settings.showcase,
        [key]: !dataset.settings.showcase[key],
      },
    };
    updateSection('settings', nextSettings);
    setStatusMsg({
      type: 'ok',
      text: `Showcase kategori "${key}" ${
        nextSettings.showcase[key] ? 'diaktifkan' : 'dinonaktifkan'
      } di preview lokal.`,
    });
  };

  const handleToggleAchievement = (key: SkillCategoryKey) => {
    const nextSettings = {
      ...dataset.settings,
      achievements: {
        ...dataset.settings.achievements,
        [key]: !dataset.settings.achievements[key],
      },
    };
    updateSection('settings', nextSettings);
    setStatusMsg({
      type: 'ok',
      text: `Pencapaian kategori "${key}" ${
        nextSettings.achievements[key] ? 'diaktifkan' : 'dinonaktifkan'
      } di preview lokal.`,
    });
  };

  const handleSetAllGroup = (
    group: 'showcase' | 'achievements',
    value: boolean
  ) => {
    if (group === 'showcase') {
      const next = {
        ...dataset.settings,
        showcase: {
          website: value,
          '3d': value,
          '2d': value,
          game: value,
          novel: value,
        },
      };
      updateSection('settings', next);
    } else {
      const next = {
        ...dataset.settings,
        achievements: {
          website: value,
          '3d': value,
          '2d': value,
          game: value,
          novel: value,
          dokumen: value,
        },
      };
      updateSection('settings', next);
    }
    setStatusMsg({
      type: 'ok',
      text: `Semua kategori ${group === 'showcase' ? 'showcase' : 'pencapaian'} ${
        value ? 'diaktifkan' : 'dinonaktifkan'
      }.`,
    });
  };

  const handleApplyLocal = () => {
    const parsed = parseCurrentJson();
    if (!parsed) return;
    updateSection(activeKey, parsed as PortfolioDataset[typeof activeKey]);
    setStatusMsg({
      type: 'ok',
      text: `Pratinjau lokal untuk ${currentMeta.fileName} berhasil diterapkan.`,
    });
  };

  const handleApplyQuickBio = () => {
    const paragraphs = quickBio
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
    const updatedProfile = {
      ...dataset.profile,
      bio: paragraphs.length > 0 ? paragraphs : dataset.profile.bio,
    };
    updateSection('profile', updatedProfile);
    setStatusMsg({
      type: 'ok',
      text: 'Perkenalan singkat diperbarui ke pratinjau lokal.',
    });
  };

  const handleToggleNovelReadable = (novelId: string) => {
    const updatedNovels = dataset.novels.map((n) =>
      n.id === novelId ? { ...n, isReadable: !n.isReadable } : n
    );
    updateSection('novels', updatedNovels);
    setStatusMsg({
      type: 'ok',
      text: 'Status akses baca novel diperbarui.',
    });
  };

  const handleDownloadJson = () => {
    const parsed = parseCurrentJson();
    if (!parsed) return;
    downloadJsonFile(currentMeta.fileName, parsed);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMsg({
        type: 'err',
        text: 'Gagal menyalin otomatis. Silakan salin manual dari kotak editor.',
      });
    }
  };

  const handlePushToGithub = async () => {
    const parsed = parseCurrentJson();
    if (!parsed) return;
    if (!ghOwner.trim() || !ghRepo.trim() || !ghToken.trim()) {
      setStatusMsg({
        type: 'err',
        text: 'Lengkapi Owner, Nama Repo, dan Fine-Grained Token terlebih dahulu.',
      });
      return;
    }

    sessionStorage.setItem('ssk_gh_owner', ghOwner.trim());
    sessionStorage.setItem('ssk_gh_repo', ghRepo.trim());
    sessionStorage.setItem('ssk_gh_branch', ghBranch.trim() || 'main');
    sessionStorage.setItem('ssk_gh_token', ghToken.trim());

    setPushing(true);
    setStatusMsg(null);

    const apiBase = `https://api.github.com/repos/${ghOwner.trim()}/${ghRepo.trim()}/contents/${currentMeta.repoPath}`;
    const branch = ghBranch.trim() || 'main';
    const headers = {
      Authorization: `Bearer ${ghToken.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    };

    try {
      let existingSha: string | undefined;
      const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(branch)}`, {
        headers,
      });
      if (getRes.ok) {
        const getJson = (await getRes.json()) as { sha?: string };
        existingSha = getJson.sha;
      } else if (getRes.status !== 404) {
        const errBody = await getRes.text();
        throw new Error(`HTTP ${getRes.status}: ${errBody}`);
      }

      const formatted = `${JSON.stringify(parsed, null, 2)}\n`;
      const putRes = await fetch(apiBase, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `chore(data): update ${currentMeta.fileName} via Studio Data Owner`,
          content: utf8ToBase64(formatted),
          branch,
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });

      if (!putRes.ok) {
        const errBody = await putRes.text();
        throw new Error(`HTTP ${putRes.status}: ${errBody}`);
      }

      updateSection(activeKey, parsed as PortfolioDataset[typeof activeKey]);
      setStatusMsg({
        type: 'ok',
        text: `Berhasil commit ${currentMeta.repoPath} ke GitHub.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: `Gagal push ke GitHub: ${(err as Error).message}`,
      });
    } finally {
      setPushing(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('Kembali ke Portofolio', 'Back to portfolio')}
          </Link>
          <h1 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">
            {t('Studio Data Owner', 'Owner studio')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-white/25 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" />
            {t('Pratinjau Situs', 'Preview site')}
          </Link>
          {isUsingLocalDraft && (
            <button
              type="button"
              onClick={() => {
                resetDraft();
                setStatusMsg({
                  type: 'ok',
                  text: 'Draft lokal dihapus. Data kembali ke berkas JSON repositori.',
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/25 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Draft
            </button>
          )}
        </div>
      </div>

      {/* Info Banner */}
      <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-panel px-4 py-3 text-xs leading-relaxed text-slate-400">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p>
          {t('Perubahan hanya tersimpan di browser ini. Untuk menerbitkan, gunakan sinkronisasi GitHub atau unduh JSON dan ganti berkas terkait di', 'Changes are saved in this browser. To publish, use GitHub sync or download the JSON and replace the matching file in')} <code>src/data/</code>.
        </p>
      </div>

      {/* Studio Primary Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {[
          {
            key: 'visibility' as StudioTab,
            label: t('Visibilitas & Ringkasan','Visibility & overview'),
            icon: SlidersHorizontal,
          },
          {
            key: 'novel-editor' as StudioTab,
            label: t('Editor Novel (Word Mode)','Novel editor (Word mode)'),
            icon: BookOpen,
          },
          {
            key: 'json' as StudioTab,
            label: 'JSON & GitHub Sync',
            icon: Code2,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = studioTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStudioTab(tab.key);
                setStatusMsg(null);
              }}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-white bg-ink text-page'
                  : 'border-white/[0.08] text-slate-400 hover:border-white/25 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div
          className={`mt-4 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            statusMsg.type === 'ok'
              ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-400/25 bg-rose-500/10 text-rose-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* TAB 1: VISIBILITAS & RINGKASAN */}
      {studioTab === 'visibility' && (
        <div className="mt-6 space-y-6">
          <section className="rounded-2xl border border-white/[0.08] bg-panel p-5">
            <h2 className="font-display text-lg font-bold">{t('Visibilitas Keahlian', 'Skill visibility')}</h2>
            <p className="my-2 text-sm text-slate-400">{t('Pilih bidang atau keahlian untuk menampilkan atau menyembunyikannya. Pilihan tersimpan di settings.json dalam draf lokal.', 'Select a field or skill to change its visibility. Choices are saved in your local settings.json draft.')}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {dataset.profile.skillGroups.map(({ id, title, skills }) => {
                const { settings } = dataset;
                const groups = settings.hiddenGroups ?? [];
                const hidden = groups.includes(id);
                const excluded = settings.hiddenSkills?.[id] ?? [];
                const toggle = (list: string[], item: string) =>
                  list.includes(item) ? list.filter(x => x !== item) : [...list, item];
                return <div key={id} className="skill-controls">
                  <button aria-pressed={!hidden} onClick={() => updateSection('settings', {
                    ...settings, hiddenGroups: toggle(groups, id)
                  })}>{title} · {hidden ? t('Tampilkan','Show') : t('Sembunyikan','Hide')}</button>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {skills.map(skill => <button key={skill} disabled={hidden}
                      aria-pressed={!excluded.includes(skill)}
                      onClick={() => updateSection('settings', { ...settings,
                        hiddenSkills: { ...settings.hiddenSkills, [id]: toggle(excluded, skill) }
                      })}>{skill}</button>)}
                  </div>
                </div>;
              })}
            </div>
          </section>
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Showcase Toggles */}
            <section className="rounded-2xl border border-white/[0.08] bg-panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    {t('Visibilitas Showcase Karya', 'Work visibility')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {t('Aktifkan atau sembunyikan kategori pada Library Karya.', 'Choose which categories appear in the library.')}
                  </p>
                </div>
                <div className="flex gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleSetAllGroup('showcase', true)}
                    className="rounded-md border border-white/10 px-2 py-1 text-slate-300 hover:bg-white/5 cursor-pointer"
                  >
                    {t('Semua ON', 'Show all')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetAllGroup('showcase', false)}
                    className="rounded-md border border-white/10 px-2 py-1 text-slate-400 hover:bg-white/5 cursor-pointer"
                  >
                    {t('Semua OFF', 'Hide all')}
                  </button>
                </div>
              </div>

              <div className="mt-4 divide-y divide-white/[0.06]">
                {SHOWCASE_ITEMS.map(({ key, label }) => {
                  const enabled = dataset.settings.showcase[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between py-3 first:pt-1 last:pb-1"
                    >
                      <span className="text-sm font-medium text-slate-200">
                        {label}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => handleToggleShowcase(key)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                          enabled ? 'bg-amber-400' : 'bg-white/15'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-slate-950 transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Achievement Toggles */}
            <section className="rounded-2xl border border-white/[0.08] bg-panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    {t('Visibilitas Pencapaian Karya', 'Achievement visibility')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {t('Aktifkan atau sembunyikan kategori pada seksi Pencapaian.', 'Choose which achievement categories appear.')}
                  </p>
                </div>
                <div className="flex gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleSetAllGroup('achievements', true)}
                    className="rounded-md border border-white/10 px-2 py-1 text-slate-300 hover:bg-white/5 cursor-pointer"
                  >
                    {t('Semua ON', 'Show all')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetAllGroup('achievements', false)}
                    className="rounded-md border border-white/10 px-2 py-1 text-slate-400 hover:bg-white/5 cursor-pointer"
                  >
                    {t('Semua OFF', 'Hide all')}
                  </button>
                </div>
              </div>

              <div className="mt-4 divide-y divide-white/[0.06]">
                {ACHIEVEMENT_ITEMS.map(({ key, label }) => {
                  const enabled = dataset.settings.achievements[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between py-3 first:pt-1 last:pb-1"
                    >
                      <span className="text-sm font-medium text-slate-200">
                        {label}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => handleToggleAchievement(key)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                          enabled ? 'bg-amber-400' : 'bg-white/15'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-slate-950 transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => downloadJsonFile('settings.json', dataset.settings)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {t('Unduh settings.json', 'Download settings.json')}
            </button>
          </div>

          {/* Quick Bio & Novel Access */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-panel p-5">
              <h2 className="font-display text-base font-semibold text-white">
                {t('Edit Cepat Perkenalan (Bio)', 'Edit introduction')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {t('Pisahkan paragraf dengan satu baris kosong.', 'Separate paragraphs with a blank line.')}
              </p>
              <textarea
                value={quickBio}
                onChange={(e) => setQuickBio(e.target.value)}
                rows={4}
                className="mt-3 w-full rounded-xl border border-white/10 bg-page p-3 text-sm text-slate-200 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyQuickBio}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {t('Simpan Bio ke Preview', 'Preview introduction')}
              </button>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-panel p-5">
              <h2 className="font-display text-base font-semibold text-white">
                {t('Akses Baca Novel', 'Novel access')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Atur apakah daftar chapter ditampilkan atau diganti tombol Minta
                Akses Baca.
              </p>
              <div className="mt-3 divide-y divide-white/[0.06]">
                {dataset.novels.map((novel) => (
                  <div
                    key={novel.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {novel.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {novel.isReadable ? 'Publik' : 'Terkunci'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleNovelReadable(novel.id)}
                      className={`shrink-0 rounded-lg border px-3 py-1 text-xs font-medium cursor-pointer ${
                        novel.isReadable
                          ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300'
                          : 'border-amber-400/25 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      {novel.isReadable ? 'Bisa Dibaca' : 'Terkunci'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WORD-STYLE NOVEL EDITOR */}
      {studioTab === 'novel-editor' && (
        <div className="mt-6">
          <NovelWordEditor
            novels={dataset.novels}
            onChangeNovels={(next) => updateSection('novels', next)}
            onDownloadNovelsJson={() => downloadJsonFile('novels.json', dataset.novels)}
            onStatusMessage={setStatusMsg}
          />
        </div>
      )}

      {/* TAB 3: JSON & GITHUB SYNC */}
      {studioTab === 'json' && (
        <section className="mt-6 rounded-2xl border border-white/[0.08] bg-panel p-5 sm:p-6">
          <div className="flex flex-wrap gap-1.5 border-b border-white/[0.08] pb-4">
            {SECTION_META.map((sec) => (
              <button
                key={sec.key}
                type="button"
                onClick={() => setActiveKey(sec.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  activeKey === sec.key
                    ? 'bg-ink text-page'
                    : 'border border-white/[0.08] text-slate-400 hover:text-white'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-white">
                <code className="text-amber-300">{currentMeta.repoPath}</code>
              </p>
              <p className="text-xs text-slate-400">{currentMeta.description}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/5 cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? 'Tersalin' : 'Salin'}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/5 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh {currentMeta.fileName}
              </button>
              <button
                type="button"
                onClick={handleApplyLocal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-slate-200 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                Terapkan Preview
              </button>
            </div>
          </div>

          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            spellCheck={false}
            rows={18}
            className="mt-4 w-full rounded-xl border border-white/10 bg-page p-4 font-mono text-xs leading-relaxed text-slate-200 focus:border-amber-400 focus:outline-none"
          />

          <div className="mt-6 border-t border-white/[0.08] pt-5">
            <button
              type="button"
              onClick={() => setShowGithubSync((v) => !v)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-amber-300 cursor-pointer"
            >
              <CloudUpload className="h-4 w-4" />
              {showGithubSync
                ? 'Sembunyikan Sinkronisasi GitHub API'
                : 'Opsional: Commit Langsung ke GitHub via Fine-Grained Token'}
            </button>

            {showGithubSync && (
              <div className="mt-4 rounded-xl border border-white/10 bg-page p-5">
                <p className="text-xs leading-relaxed text-slate-400">
                  Masukkan detail repo dan Fine-Grained Personal Access Token
                  (izin <code>Contents: Read &amp; Write</code>). Token hanya
                  disimpan di <code>sessionStorage</code> tab ini.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <input
                    type="text"
                    placeholder="Username GitHub"
                    value={ghOwner}
                    onChange={(e) => setGhOwner(e.target.value)}
                    className="rounded-lg border border-white/10 bg-panel px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Nama Repo"
                    value={ghRepo}
                    onChange={(e) => setGhRepo(e.target.value)}
                    className="rounded-lg border border-white/10 bg-panel px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Branch (main)"
                    value={ghBranch}
                    onChange={(e) => setGhBranch(e.target.value)}
                    className="rounded-lg border border-white/10 bg-panel px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                  <input
                    type="password"
                    placeholder="Fine-Grained PAT"
                    value={ghToken}
                    onChange={(e) => setGhToken(e.target.value)}
                    className="rounded-lg border border-white/10 bg-panel px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  disabled={pushing}
                  onClick={handlePushToGithub}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                >
                  <CloudUpload className="h-4 w-4" />
                  {pushing
                    ? 'Mengirim Commit...'
                    : `Commit ${currentMeta.repoPath}`}
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
