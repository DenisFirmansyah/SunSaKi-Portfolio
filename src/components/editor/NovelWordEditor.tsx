import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckCircle2,
  Download,
  FileJson,
  GitBranch,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Lock,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Pilcrow,
  Plus,
  Quote,
  Redo2,
  RemoveFormatting,
  Save,
  Search,
  Strikethrough,
  Trash2,
  Underline,
  Undo2,
  Unlock,
  X,
} from 'lucide-react';
import type {
  NovelBranchChoice,
  NovelBranchManifest,
  NovelChapter,
  NovelItem,
} from '../../types/portfolio';
import {
  clearNovelLoaderCache,
  getChapterKey,
  loadAllEpisodesForEditor,
  validateBranchingGraph,
} from '../../utils/novelLoader';
import {
  countTextMetrics,
  htmlToPlainParagraphs,
  paragraphsToHtml,
  sanitizeRichHtml,
} from '../../utils/richText';

interface NovelWordEditorProps {
  novels: NovelItem[];
  onChangeNovels: (next: NovelItem[]) => void;
  onDownloadNovelsJson: () => void;
  onStatusMessage: (msg: { type: 'ok' | 'err'; text: string }) => void;
}

type EditorSubTab = 'main' | 'choices' | 'after';

interface ActiveFormats {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  insertUnorderedList: boolean;
  insertOrderedList: boolean;
  justifyLeft: boolean;
  justifyCenter: boolean;
  justifyRight: boolean;
  justifyFull: boolean;
}

const DEFAULT_FORMATS: ActiveFormats = {
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  insertUnorderedList: false,
  insertOrderedList: false,
  justifyLeft: false,
  justifyCenter: false,
  justifyRight: false,
  justifyFull: false,
};

function getChapterInitialHtml(chapter: NovelChapter): string {
  if (chapter.contentHtml && chapter.contentHtml.trim()) {
    return sanitizeRichHtml(chapter.contentHtml);
  }
  return paragraphsToHtml(chapter.content);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceTextInElement(
  root: HTMLElement,
  query: string,
  replacement: string,
  replaceAll: boolean
): number {
  if (!query) return 0;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let node = walker.nextNode();
  while (node) {
    textNodes.push(node as Text);
    node = walker.nextNode();
  }

  const regex = new RegExp(escapeRegExp(query), replaceAll ? 'gi' : 'i');
  let count = 0;

  for (const textNode of textNodes) {
    const val = textNode.nodeValue ?? '';
    if (!regex.test(val)) continue;
    regex.lastIndex = 0;

    if (replaceAll) {
      const updated = val.replace(regex, () => {
        count += 1;
        return replacement;
      });
      textNode.nodeValue = updated;
    } else {
      const updated = val.replace(regex, () => {
        count += 1;
        return replacement;
      });
      textNode.nodeValue = updated;
      break;
    }
  }

  return count;
}

function downloadJson(fileName: string, data: unknown) {
  const formatted = `${JSON.stringify(data, null, 2)}\n`;
  const blob = new Blob([formatted], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function NovelWordEditor({
  novels,
  onChangeNovels,
  onDownloadNovelsJson,
  onStatusMessage,
}: NovelWordEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [selectedNovelId, setSelectedNovelId] = useState<string>(
    () => novels[0]?.id ?? ''
  );
  const [selectedChapterIdx, setSelectedChapterIdx] = useState<number>(0);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [episodeSearch, setEpisodeSearch] = useState<string>('');
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null);
  const [loadingSplit, setLoadingSplit] = useState<boolean>(false);

  // Active sub-tab (main text / choices / continuation after choice)
  const [subTab, setSubTab] = useState<EditorSubTab>('main');
  const [showValidationPanel, setShowValidationPanel] = useState<boolean>(false);

  // Active chapter state buffers
  const [chapterId, setChapterId] = useState<string>('');
  const [chapterNumber, setChapterNumber] = useState<string>('1');
  const [chapterTitle, setChapterTitle] = useState<string>('');
  const [chapterRouteLabel, setChapterRouteLabel] = useState<string>('');
  const [chapterDate, setChapterDate] = useState<string>('');
  const [chapterIsEnding, setChapterIsEnding] = useState<boolean>(false);
  const [chapterEndingTitle, setChapterEndingTitle] = useState<string>('');
  const [chapterNextNodeId, setChapterNextNodeId] = useState<string>('');
  const [chapterChoicePrompt, setChapterChoicePrompt] = useState<string>('');
  const [chapterChoices, setChapterChoices] = useState<NovelBranchChoice[]>([]);

  const [mainHtml, setMainHtml] = useState<string>('');
  const [afterHtml, setAfterHtml] = useState<string>('');
  const [isDirty, setIsDirty] = useState<boolean>(false);

  // Toolbar state
  const [formats, setFormats] = useState<ActiveFormats>(DEFAULT_FORMATS);

  // Find & Replace bar
  const [showFind, setShowFind] = useState<boolean>(false);
  const [findQuery, setFindQuery] = useState<string>('');
  const [replaceQuery, setReplaceQuery] = useState<string>('');
  const [findNote, setFindNote] = useState<string>('');

  // Keep valid novel ID
  useEffect(() => {
    if (!novels.some((n) => n.id === selectedNovelId)) {
      setSelectedNovelId(novels[0]?.id ?? '');
      setSelectedChapterIdx(0);
    }
  }, [novels, selectedNovelId]);

  const activeNovel = novels.find((n) => n.id === selectedNovelId) ?? null;
  const isBranching = activeNovel?.storyMode === 'branching';

  // Auto-load split-file novel episodes when selected in Studio
  useEffect(() => {
    if (!activeNovel) return;
    if (!activeNovel.manifestUrl || activeNovel.chapters.length > 0) return;

    let cancelled = false;
    setLoadingSplit(true);

    loadAllEpisodesForEditor(activeNovel)
      .then(({ manifest, episodes }) => {
        if (cancelled) return;
        const nextNovels = novels.map((n) =>
          n.id === activeNovel.id
            ? {
                ...n,
                startNodeId: manifest.startNodeId,
                characters: manifest.characters ?? n.characters,
                chapters: episodes,
              }
            : n
        );
        onChangeNovels(nextNovels);
        setSelectedChapterIdx(0);
      })
      .catch((err) => {
        if (cancelled) return;
        onStatusMessage({
          type: 'err',
          text: `Gagal memuat episode split-file: ${(err as Error).message}`,
        });
      })
      .finally(() => {
        if (!cancelled) setLoadingSplit(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNovel?.id, activeNovel?.manifestUrl, activeNovel?.chapters.length]);

  const activeChapter =
    activeNovel && activeNovel.chapters[selectedChapterIdx]
      ? activeNovel.chapters[selectedChapterIdx]
      : null;

  // Load chapter fields ONLY when switching novel or chapter
  useEffect(() => {
    setConfirmDeleteIdx(null);
    setSubTab('main');
    if (!activeChapter) {
      setChapterId('');
      setChapterNumber('1');
      setChapterTitle('');
      setChapterRouteLabel('');
      setChapterDate('');
      setChapterIsEnding(false);
      setChapterEndingTitle('');
      setChapterNextNodeId('');
      setChapterChoicePrompt('');
      setChapterChoices([]);
      setMainHtml('');
      setAfterHtml('');
      setIsDirty(false);
      if (editorRef.current) editorRef.current.innerHTML = '';
      return;
    }

    const html = getChapterInitialHtml(activeChapter);
    const contHtml = activeChapter.afterChoiceHtml
      ? sanitizeRichHtml(activeChapter.afterChoiceHtml)
      : '';

    setChapterId(activeChapter.id ?? `ep_${activeChapter.number}`);
    setChapterNumber(String(activeChapter.number));
    setChapterTitle(activeChapter.title);
    setChapterRouteLabel(activeChapter.routeLabel ?? '');
    setChapterDate(activeChapter.publishedAt ?? '');
    setChapterIsEnding(Boolean(activeChapter.isEnding));
    setChapterEndingTitle(activeChapter.endingTitle ?? '');
    setChapterNextNodeId(activeChapter.nextNodeId ?? '');
    setChapterChoicePrompt(activeChapter.choicePrompt ?? '');
    setChapterChoices(activeChapter.choices ? activeChapter.choices.map((c) => ({ ...c })) : []);
    setMainHtml(html);
    setAfterHtml(contHtml);
    setIsDirty(false);
    if (editorRef.current) {
      editorRef.current.innerHTML = html;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNovelId, selectedChapterIdx, activeNovel?.chapters.length]);

  // Sync editor DOM innerHTML when switching between 'main' and 'after' sub-tabs
  useEffect(() => {
    if (!editorRef.current) return;
    if (subTab === 'main') {
      editorRef.current.innerHTML = mainHtml;
    } else if (subTab === 'after') {
      editorRef.current.innerHTML = afterHtml;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  // Update active toolbar highlight when selection changes
  useEffect(() => {
    const syncFormats = () => {
      const editorEl = editorRef.current;
      const sel = window.getSelection();
      if (!editorEl || !sel || !editorEl.contains(sel.anchorNode)) return;
      try {
        setFormats({
          bold: document.queryCommandState('bold'),
          italic: document.queryCommandState('italic'),
          underline: document.queryCommandState('underline'),
          strikeThrough: document.queryCommandState('strikeThrough'),
          insertUnorderedList: document.queryCommandState('insertUnorderedList'),
          insertOrderedList: document.queryCommandState('insertOrderedList'),
          justifyLeft: document.queryCommandState('justifyLeft'),
          justifyCenter: document.queryCommandState('justifyCenter'),
          justifyRight: document.queryCommandState('justifyRight'),
          justifyFull: document.queryCommandState('justifyFull'),
        });
      } catch {
        // Abaikan jika browser menolak queryCommandState
      }
    };

    document.addEventListener('selectionchange', syncFormats);
    return () => document.removeEventListener('selectionchange', syncFormats);
  }, []);

  const currentDocHtml = subTab === 'after' ? afterHtml : mainHtml;
  const metrics = useMemo(
    () => countTextMetrics(currentDocHtml),
    [currentDocHtml]
  );

  const validationIssues = useMemo(() => {
    if (!activeNovel || !isBranching) return [];
    return validateBranchingGraph(
      activeNovel.startNodeId,
      activeNovel.chapters
    );
  }, [activeNovel, isBranching]);

  const filteredChapters = useMemo(() => {
    if (!activeNovel) return [];
    const q = episodeSearch.trim().toLowerCase();
    return activeNovel.chapters
      .map((ch, idx) => ({ ch, idx }))
      .filter(({ ch }) => {
        if (!q) return true;
        return (
          String(ch.number).includes(q) ||
          ch.title.toLowerCase().includes(q) ||
          (ch.id ?? '').toLowerCase().includes(q) ||
          (ch.routeLabel ?? '').toLowerCase().includes(q)
        );
      });
  }, [activeNovel, episodeSearch]);

  const handleSubTabChange = (nextTab: EditorSubTab) => {
    if (nextTab === subTab) return;
    // Save active contentEditable buffer before swapping
    if (editorRef.current) {
      if (subTab === 'main') {
        setMainHtml(editorRef.current.innerHTML);
      } else if (subTab === 'after') {
        setAfterHtml(editorRef.current.innerHTML);
      }
    }
    setSubTab(nextTab);
  };

  const execCommand = (command: string, value?: string) => {
    const editorEl = editorRef.current;
    if (!editorEl) return;
    editorEl.focus();
    document.execCommand(command, false, value);
    if (subTab === 'after') {
      setAfterHtml(editorEl.innerHTML);
    } else {
      setMainHtml(editorEl.innerHTML);
    }
    setIsDirty(true);
  };

  const buildUpdatedChapter = (): NovelChapter | null => {
    if (!activeChapter) return null;
    const rawMain =
      subTab === 'main' && editorRef.current
        ? editorRef.current.innerHTML
        : mainHtml;
    const rawAfter =
      subTab === 'after' && editorRef.current
        ? editorRef.current.innerHTML
        : afterHtml;

    const cleanMain = sanitizeRichHtml(rawMain);
    const cleanAfter = rawAfter.trim() ? sanitizeRichHtml(rawAfter) : undefined;
    const plainParagraphs = htmlToPlainParagraphs(cleanMain);
    const parsedNum = Number(chapterNumber);
    const finalNum =
      Number.isFinite(parsedNum) && parsedNum > 0
        ? Math.floor(parsedNum)
        : activeChapter.number;

    const normalizedId = chapterId.trim() || `ep_${finalNum}`;
    const updated: NovelChapter = {
      ...activeChapter,
      id: isBranching ? normalizedId : activeChapter.id,
      number: finalNum,
      title: chapterTitle.trim() || `Episode ${finalNum}`,
      publishedAt: chapterDate.trim() || undefined,
      content: plainParagraphs.length > 0 ? plainParagraphs : [''],
      contentHtml: cleanMain,
    };

    if (isBranching) {
      updated.routeLabel = chapterRouteLabel.trim() || undefined;
      updated.isEnding = chapterIsEnding;
      updated.endingTitle = chapterIsEnding
        ? chapterEndingTitle.trim() || undefined
        : undefined;
      updated.nextNodeId = chapterNextNodeId.trim() || undefined;
      updated.choicePrompt = chapterChoicePrompt.trim() || undefined;
      updated.choices = chapterChoices.length > 0 ? chapterChoices : undefined;
      updated.afterChoiceHtml = cleanAfter;
    }

    return updated;
  };

  const handleSaveChapter = () => {
    if (!activeNovel || !activeChapter) return;
    const updatedChapter = buildUpdatedChapter();
    if (!updatedChapter) return;

    const nextNovels = novels.map((n) => {
      if (n.id !== activeNovel.id) return n;
      const nextChapters = [...n.chapters];
      nextChapters[selectedChapterIdx] = updatedChapter;
      return { ...n, chapters: nextChapters };
    });

    clearNovelLoaderCache();
    onChangeNovels(nextNovels);
    setMainHtml(updatedChapter.contentHtml ?? '');
    setAfterHtml(updatedChapter.afterChoiceHtml ?? '');
    setIsDirty(false);
    onStatusMessage({
      type: 'ok',
      text: `Episode ${updatedChapter.number} ("${updatedChapter.title}") disimpan ke preview lokal.`,
    });
  };

  // Ctrl+S shortcut
  const saveRef = useRef(handleSaveChapter);
  saveRef.current = handleSaveChapter;
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectChapter = (idx: number) => {
    if (isDirty && idx !== selectedChapterIdx) {
      handleSaveChapter();
    }
    setSelectedChapterIdx(idx);
  };

  const handleAddChapter = () => {
    if (!activeNovel) return;
    if (isDirty && activeChapter) {
      handleSaveChapter();
    }
    const maxNum = activeNovel.chapters.reduce(
      (max, c) => (c.number > max ? c.number : max),
      0
    );
    const nextNum = maxNum + 1;
    const nextId = `ep${String(nextNum).padStart(2, '0')}_${Date.now().toString(36).slice(-3)}`;
    const newChapter: NovelChapter = {
      id: isBranching ? nextId : undefined,
      number: nextNum,
      title: `Episode Baru ${nextNum}`,
      routeLabel: isBranching ? 'Rute Baru' : undefined,
      content: ['Mulai tulis isi episode di sini...'],
      contentHtml: '<p>Mulai tulis isi episode di sini...</p>',
    };

    const nextIdx = activeNovel.chapters.length;
    const nextNovels = novels.map((n) =>
      n.id === activeNovel.id
        ? {
            ...n,
            startNodeId:
              n.startNodeId || (isBranching ? nextId : undefined),
            chapters: [...n.chapters, newChapter],
          }
        : n
    );
    clearNovelLoaderCache();
    onChangeNovels(nextNovels);
    setSelectedChapterIdx(nextIdx);
    onStatusMessage({
      type: 'ok',
      text: `Episode ${nextNum} berhasil ditambahkan.`,
    });
  };

  const handleDeleteChapter = (idx: number) => {
    if (!activeNovel) return;
    if (confirmDeleteIdx !== idx) {
      setConfirmDeleteIdx(idx);
      return;
    }

    const removed = activeNovel.chapters[idx];
    const nextChapters = activeNovel.chapters.filter((_, i) => i !== idx);
    const nextNovels = novels.map((n) =>
      n.id === activeNovel.id ? { ...n, chapters: nextChapters } : n
    );
    clearNovelLoaderCache();
    onChangeNovels(nextNovels);
    setConfirmDeleteIdx(null);
    setSelectedChapterIdx((prev) =>
      Math.max(0, Math.min(prev, nextChapters.length - 1))
    );
    onStatusMessage({
      type: 'ok',
      text: `Episode ${removed?.number ?? ''} dihapus dari preview lokal.`,
    });
  };

  const handleToggleReadable = () => {
    if (!activeNovel) return;
    const nextNovels = novels.map((n) =>
      n.id === activeNovel.id ? { ...n, isReadable: !n.isReadable } : n
    );
    onChangeNovels(nextNovels);
    onStatusMessage({
      type: 'ok',
      text: `Status akses baca "${activeNovel.title}" diubah menjadi ${
        !activeNovel.isReadable ? 'Bisa Dibaca' : 'Terkunci'
      }.`,
    });
  };

  const handleToggleStoryMode = (mode: 'linear' | 'branching') => {
    if (!activeNovel) return;
    const updatedChapters =
      mode === 'branching'
        ? activeNovel.chapters.map((ch, idx) => ({
            ...ch,
            id: ch.id?.trim() || `ep${String(ch.number).padStart(2, '0')}_${idx + 1}`,
          }))
        : activeNovel.chapters;

    const firstId = updatedChapters[0]?.id;
    const nextNovels = novels.map((n) =>
      n.id === activeNovel.id
        ? {
            ...n,
            storyMode: mode,
            startNodeId: mode === 'branching' ? n.startNodeId || firstId : n.startNodeId,
            chapters: updatedChapters,
          }
        : n
    );
    onChangeNovels(nextNovels);
    if (mode !== 'branching') setSubTab('main');
    onStatusMessage({
      type: 'ok',
      text: `Mode novel "${activeNovel.title}" diubah menjadi ${
        mode === 'branching' ? 'Bercabang' : 'Linear'
      }.`,
    });
  };

  const handleDownloadActiveEpisode = () => {
    const updated = buildUpdatedChapter();
    if (!updated) return;
    const key = getChapterKey(updated);
    const { episodeFile: _omit, ...payload } = updated;
    downloadJson(`${key}.json`, payload);
    onStatusMessage({
      type: 'ok',
      text: `Berkas episode "${key}.json" diunduh. Simpan ke folder public/novels/${activeNovel?.slug}/episodes/.`,
    });
  };

  const handleDownloadManifest = () => {
    if (!activeNovel) return;
    const updatedActive = buildUpdatedChapter();
    const chapters = activeNovel.chapters.map((ch, idx) =>
      idx === selectedChapterIdx && updatedActive ? updatedActive : ch
    );

    const manifest: NovelBranchManifest = {
      startNodeId:
        activeNovel.startNodeId ||
        (chapters[0] ? getChapterKey(chapters[0]) : ''),
      characters: activeNovel.characters,
      episodes: chapters.map((ep) => {
        const key = getChapterKey(ep);
        return {
          id: key,
          number: ep.number,
          title: ep.title,
          routeLabel: ep.routeLabel,
          characterCodes: ep.characterCodes,
          publishedAt: ep.publishedAt,
          episodeFile:
            ep.episodeFile ||
            `novels/${activeNovel.slug}/episodes/${key}.json`,
          nextNodeId: ep.nextNodeId,
          isEnding: ep.isEnding,
          endingTitle: ep.endingTitle,
          choicePrompt: ep.choicePrompt,
          choices: ep.choices?.map((c) => ({
            id: c.id,
            label: c.label,
            characterCodes: c.characterCodes,
            nextNodeId: c.nextNodeId,
          })),
          content: [],
        };
      }),
    };

    downloadJson('manifest.json', manifest);
    onStatusMessage({
      type: 'ok',
      text: `Berkas "manifest.json" diunduh. Simpan ke public/novels/${activeNovel.slug}/manifest.json.`,
    });
  };

  const handleReplace = (replaceAll: boolean) => {
    const editorEl = editorRef.current;
    if (!editorEl || !findQuery) return;
    const replacedCount = replaceTextInElement(
      editorEl,
      findQuery,
      replaceQuery,
      replaceAll
    );
    if (replacedCount > 0) {
      if (subTab === 'after') setAfterHtml(editorEl.innerHTML);
      else setMainHtml(editorEl.innerHTML);
      setIsDirty(true);
      setFindNote(`${replacedCount} bagian diganti.`);
    } else {
      setFindNote('Teks tidak ditemukan.');
    }
  };

  const handleAddChoice = () => {
    const nextIdx = chapterChoices.length + 1;
    setChapterChoices((prev) => [
      ...prev,
      {
        id: `opt_${Date.now().toString(36).slice(-4)}`,
        label: `Opsi ${nextIdx}`,
        responseHtml: '',
        nextNodeId: '',
      },
    ]);
    setIsDirty(true);
  };

  const handleUpdateChoice = (
    idx: number,
    patch: Partial<NovelBranchChoice>
  ) => {
    setChapterChoices((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, ...patch } : c))
    );
    setIsDirty(true);
  };

  const handleRemoveChoice = (idx: number) => {
    setChapterChoices((prev) => prev.filter((_, i) => i !== idx));
    setIsDirty(true);
  };

  if (novels.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-panel p-10 text-center text-sm text-slate-400">
        Belum ada data novel. Tambahkan novel terlebih dahulu melalui tab JSON.
      </div>
    );
  }

  const toolBtn = (
    active: boolean,
    label: string,
    onClick: () => void,
    children: React.ReactNode
  ) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs transition-colors cursor-pointer ${
        active
          ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
          : 'border-transparent text-slate-300 hover:border-white/10 hover:bg-white/[0.06] hover:text-white'
      }`}
    >
      {children}
    </button>
  );

  const errorCount = validationIssues.filter((i) => i.level === 'error').length;
  const warnCount = validationIssues.filter((i) => i.level === 'warning').length;

  return (
    <section className="flex h-[80vh] min-h-[580px] max-h-[880px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-inset">
      {/* Fixed Top Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-panel px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={
              sidebarOpen
                ? 'Sembunyikan daftar episode'
                : 'Tampilkan daftar episode'
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <select
            value={selectedNovelId}
            onChange={(e) => {
              if (isDirty && activeChapter) handleSaveChapter();
              setSelectedNovelId(e.target.value);
              setSelectedChapterIdx(0);
              setShowValidationPanel(false);
            }}
            aria-label="Pilih Novel"
            className="max-w-[210px] rounded-lg border border-white/10 bg-page px-3 py-1.5 text-xs font-semibold text-white focus:border-amber-400 focus:outline-none"
          >
            {novels.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title} ({n.manifestUrl && n.chapters.length === 0 ? 'Split' : `${n.chapters.length} ep`})
              </option>
            ))}
          </select>

          {activeNovel && (
            <>
              <select
                value={activeNovel.storyMode ?? 'linear'}
                onChange={(e) =>
                  handleToggleStoryMode(e.target.value as 'linear' | 'branching')
                }
                aria-label="Mode cerita novel"
                className="rounded-lg border border-white/10 bg-page px-2.5 py-1.5 text-[11px] font-medium text-slate-200 focus:border-amber-400 focus:outline-none"
              >
                <option value="linear">Mode: Linear</option>
                <option value="branching">Mode: Bercabang</option>
              </select>

              <button
                type="button"
                onClick={handleToggleReadable}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer ${
                  activeNovel.isReadable
                    ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-400/25 bg-amber-500/10 text-amber-300'
                }`}
              >
                {activeNovel.isReadable ? (
                  <Unlock className="h-3.5 w-3.5" />
                ) : (
                  <Lock className="h-3.5 w-3.5" />
                )}
                {activeNovel.isReadable ? 'Publik' : 'Terkunci'}
              </button>

              {isBranching && (
                <button
                  type="button"
                  onClick={() => setShowValidationPanel((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    errorCount > 0
                      ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                      : warnCount > 0
                        ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                        : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {errorCount > 0 || warnCount > 0 ? (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Validasi ({errorCount + warnCount})
                </button>
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isBranching && activeChapter && (
            <>
              <button
                type="button"
                onClick={handleDownloadActiveEpisode}
                title="Unduh file episode JSON ini"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer"
              >
                <FileJson className="h-3.5 w-3.5" />
                Episode
              </button>
              <button
                type="button"
                onClick={handleDownloadManifest}
                title="Unduh manifest.json untuk arsitektur split-file"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer"
              >
                <GitBranch className="h-3.5 w-3.5" />
                Manifest
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onDownloadNovelsJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            novels.json
          </button>
          <button
            type="button"
            onClick={handleSaveChapter}
            disabled={!activeChapter}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan
          </button>
        </div>
      </div>

      {/* Collapsible Graph Validation Panel */}
      {showValidationPanel && isBranching && (
        <div className="shrink-0 max-h-40 overflow-y-auto border-b border-white/10 bg-[#0B0E14] px-4 py-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">
              Hasil Validasi Graf Percabangan ({activeNovel?.chapters.length ?? 0} node)
            </span>
            <button
              type="button"
              onClick={() => setShowValidationPanel(false)}
              className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {validationIssues.length === 0 ? (
            <p className="mt-1.5 text-emerald-300">
              Graf valid: semua ID unik, startNodeId tersedia, dan seluruh episode terjangkau tanpa tautan putus.
            </p>
          ) : (
            <ul className="mt-2 space-y-1">
              {validationIssues.map((issue, idx) => (
                <li
                  key={idx}
                  className={
                    issue.level === 'error' ? 'text-rose-300' : 'text-amber-200'
                  }
                >
                  [{issue.level === 'error' ? 'ERROR' : 'WARN'}] {issue.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Main Split Container */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar — Episode List */}
        {sidebarOpen && activeNovel && (
          <aside className="flex w-60 shrink-0 flex-col border-r border-white/10 bg-inset sm:w-64">
            <div className="shrink-0 space-y-2 border-b border-white/[0.08] p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={episodeSearch}
                  onChange={(e) => setEpisodeSearch(e.target.value)}
                  placeholder="Cari nomor / ID / judul..."
                  className="w-full rounded-lg border border-white/[0.08] bg-page py-1.5 pr-3 pl-8 text-xs text-slate-200 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleAddChapter}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] py-1.5 text-xs font-medium text-slate-200 hover:border-white/25 hover:bg-white/[0.08] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Episode Baru
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredChapters.map(({ ch, idx }) => {
                const isActive = idx === selectedChapterIdx;
                const confirming = confirmDeleteIdx === idx;
                return (
                  <div
                    key={`${ch.id ?? ch.number}-${idx}`}
                    className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 transition-colors ${
                      isActive
                        ? 'bg-white/10 text-white'
                        : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectChapter(idx)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-300/80">
                        <span>Ep {ch.number}</span>
                        {ch.id && isBranching && (
                          <span className="truncate font-mono text-slate-400">
                            {ch.id}
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-xs font-medium">
                        {ch.title}
                      </span>
                      {ch.choices && ch.choices.length > 0 && isBranching && (
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-amber-300/80">
                          <GitBranch className="h-2.5 w-2.5" />
                          {ch.choices.length} opsi
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteChapter(idx)}
                      title={
                        confirming ? 'Klik lagi untuk hapus' : 'Hapus episode'
                      }
                      className={`shrink-0 rounded p-1 transition-colors cursor-pointer ${
                        confirming
                          ? 'bg-rose-500/20 text-rose-300 opacity-100'
                          : 'text-slate-500 opacity-0 hover:bg-white/10 hover:text-rose-300 group-hover:opacity-100'
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}

              {filteredChapters.length === 0 && (
                <p className="px-3 py-6 text-center text-xs text-slate-500">
                  {loadingSplit ? 'Memuat episode...' : 'Episode tidak ditemukan.'}
                </p>
              )}
            </div>
          </aside>
        )}

        {/* Right Area */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {loadingSplit ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
              Memuat berkas episode split-file...
            </div>
          ) : activeChapter ? (
            <>
              {/* Fixed Metadata Strip */}
              <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/[0.08] bg-inset px-4 py-2.5">
                <input
                  type="number"
                  min={1}
                  value={chapterNumber}
                  onChange={(e) => {
                    setChapterNumber(e.target.value);
                    setIsDirty(true);
                  }}
                  aria-label="Nomor episode"
                  placeholder="No."
                  className="w-16 rounded-lg border border-white/10 bg-page px-2.5 py-1.5 text-xs font-semibold text-amber-300 focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={chapterTitle}
                  onChange={(e) => {
                    setChapterTitle(e.target.value);
                    setIsDirty(true);
                  }}
                  aria-label="Judul episode"
                  placeholder="Judul episode..."
                  className="min-w-[160px] flex-1 rounded-lg border border-white/10 bg-page px-3 py-1.5 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={chapterDate}
                  onChange={(e) => {
                    setChapterDate(e.target.value);
                    setIsDirty(true);
                  }}
                  aria-label="Tanggal terbit (opsional)"
                  placeholder="Tanggal (opsional)"
                  className="w-32 rounded-lg border border-white/10 bg-page px-3 py-1.5 text-xs text-slate-300 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />

                {isBranching && (
                  <div className="flex w-full flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={chapterId}
                      onChange={(e) => {
                        setChapterId(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="ID node unik (mis. ep02_indigo)"
                      aria-label="ID Node"
                      className="w-44 rounded-lg border border-white/10 bg-page px-2.5 py-1 font-mono text-[11px] text-amber-200 focus:border-amber-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={chapterRouteLabel}
                      onChange={(e) => {
                        setChapterRouteLabel(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="Label rute (opsional)"
                      aria-label="Label Rute"
                      className="w-40 rounded-lg border border-white/10 bg-page px-2.5 py-1 text-[11px] text-slate-200 focus:border-amber-400 focus:outline-none"
                    />
                    <select
                      value={chapterNextNodeId}
                      onChange={(e) => {
                        setChapterNextNodeId(e.target.value);
                        setIsDirty(true);
                      }}
                      aria-label="Next Node Default"
                      className="rounded-lg border border-white/10 bg-page px-2.5 py-1 text-[11px] text-slate-200 focus:border-amber-400 focus:outline-none"
                    >
                      <option value="">Next Default: (tidak ada)</option>
                      {activeNovel?.chapters.map((ep, i) => {
                        const key = getChapterKey(ep);
                        return (
                          <option key={`${key}-${i}`} value={key}>
                            → Ch. {ep.number}: {ep.title} [{key}]
                          </option>
                        );
                      })}
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={chapterIsEnding}
                        onChange={(e) => {
                          setChapterIsEnding(e.target.checked);
                          setIsDirty(true);
                        }}
                        className="accent-amber-400"
                      />
                      Ending
                    </label>
                    {chapterIsEnding && (
                      <input
                        type="text"
                        value={chapterEndingTitle}
                        onChange={(e) => {
                          setChapterEndingTitle(e.target.value);
                          setIsDirty(true);
                        }}
                        placeholder="Judul ending..."
                        className="w-44 rounded-lg border border-white/10 bg-page px-2.5 py-1 text-[11px] text-emerald-200 focus:border-amber-400 focus:outline-none"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Branching Sub-Tabs */}
              {isBranching && (
                <div className="flex shrink-0 flex-wrap gap-1.5 border-b border-white/[0.08] bg-panel px-4 py-2">
                  {(
                    [
                      ['main', 'Naskah Utama'],
                      ['choices', `Percabangan & Opsi (${chapterChoices.length})`],
                      ['after', 'Lanjutan Setelah Pilihan'],
                    ] as [EditorSubTab, string][]
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSubTabChange(key)}
                      className={`rounded-md border px-3 py-1 text-xs font-medium cursor-pointer ${
                        subTab === key
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                          : 'border-white/[0.08] text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {/* Content for 'main' or 'after' Word Editor Tabs */}
              {subTab !== 'choices' ? (
                <>
                  {/* Fixed Formatting Toolbar */}
                  <div className="flex shrink-0 flex-wrap items-center gap-0.5 border-b border-white/10 bg-inset px-3 py-1.5">
                    {toolBtn(false, 'Urungkan (Undo)', () => execCommand('undo'), <Undo2 className="h-3.5 w-3.5" />)}
                    {toolBtn(false, 'Ulangi (Redo)', () => execCommand('redo'), <Redo2 className="h-3.5 w-3.5" />)}

                    <span className="mx-1.5 h-5 w-px bg-white/10" />

                    {toolBtn(false, 'Paragraf Normal', () => execCommand('formatBlock', 'P'), <Pilcrow className="h-3.5 w-3.5" />)}
                    {toolBtn(false, 'Subjudul (H2)', () => execCommand('formatBlock', 'H2'), <Heading2 className="h-3.5 w-3.5" />)}
                    {toolBtn(false, 'Sub-bagian (H3)', () => execCommand('formatBlock', 'H3'), <Heading3 className="h-3.5 w-3.5" />)}

                    <span className="mx-1.5 h-5 w-px bg-white/10" />

                    {toolBtn(formats.bold, 'Tebal (Bold)', () => execCommand('bold'), <Bold className="h-3.5 w-3.5" />)}
                    {toolBtn(formats.italic, 'Miring (Italic)', () => execCommand('italic'), <Italic className="h-3.5 w-3.5" />)}
                    {toolBtn(formats.underline, 'Garis Bawah (Underline)', () => execCommand('underline'), <Underline className="h-3.5 w-3.5" />)}
                    {toolBtn(formats.strikeThrough, 'Coret (Strikethrough)', () => execCommand('strikeThrough'), <Strikethrough className="h-3.5 w-3.5" />)}

                    <span className="mx-1.5 h-5 w-px bg-white/10" />

                    {toolBtn(formats.justifyLeft, 'Rata Kiri', () => execCommand('justifyLeft'), <AlignLeft className="h-3.5 w-3.5" />)}
                    {toolBtn(formats.justifyCenter, 'Rata Tengah', () => execCommand('justifyCenter'), <AlignCenter className="h-3.5 w-3.5" />)}
                    {toolBtn(formats.justifyRight, 'Rata Kanan', () => execCommand('justifyRight'), <AlignRight className="h-3.5 w-3.5" />)}
                    {toolBtn(formats.justifyFull, 'Rata Kiri-Kanan', () => execCommand('justifyFull'), <AlignJustify className="h-3.5 w-3.5" />)}

                    <span className="mx-1.5 h-5 w-px bg-white/10" />

                    {toolBtn(false, 'Kutipan (Blockquote)', () => execCommand('formatBlock', 'BLOCKQUOTE'), <Quote className="h-3.5 w-3.5" />)}
                    {toolBtn(formats.insertUnorderedList, 'Daftar Poin', () => execCommand('insertUnorderedList'), <List className="h-3.5 w-3.5" />)}
                    {toolBtn(formats.insertOrderedList, 'Daftar Nomor', () => execCommand('insertOrderedList'), <ListOrdered className="h-3.5 w-3.5" />)}
                    {toolBtn(false, 'Pemisah Adegan', () => execCommand('insertHorizontalRule'), <Minus className="h-3.5 w-3.5" />)}
                    {toolBtn(false, 'Bersihkan Format', () => execCommand('removeFormat'), <RemoveFormatting className="h-3.5 w-3.5" />)}

                    <span className="mx-1.5 h-5 w-px bg-white/10" />

                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setShowFind((v) => !v);
                        setFindNote('');
                      }}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium cursor-pointer ${
                        showFind
                          ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                          : 'border-transparent text-slate-300 hover:border-white/10 hover:bg-white/[0.06]'
                      }`}
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Cari &amp; Ganti</span>
                    </button>
                  </div>

                  {/* Find & Replace Bar */}
                  {showFind && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 bg-inset px-4 py-2 text-xs">
                      <input
                        type="text"
                        value={findQuery}
                        onChange={(e) => setFindQuery(e.target.value)}
                        placeholder="Cari teks..."
                        className="w-40 rounded-md border border-white/10 bg-page px-2.5 py-1 text-white focus:border-amber-400 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={replaceQuery}
                        onChange={(e) => setReplaceQuery(e.target.value)}
                        placeholder="Ganti dengan..."
                        className="w-40 rounded-md border border-white/10 bg-page px-2.5 py-1 text-white focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleReplace(false)}
                        className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        Ganti 1
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReplace(true)}
                        className="rounded-md bg-amber-400/90 px-2.5 py-1 font-semibold text-slate-950 hover:bg-amber-300 cursor-pointer"
                      >
                        Ganti Semua
                      </button>
                      {findNote && (
                        <span className="text-[11px] text-amber-300">
                          {findNote}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowFind(false)}
                        aria-label="Tutup bar cari dan ganti"
                        className="ml-auto rounded p-1 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Scrollable Word-Style Canvas */}
                  <div className="flex-1 overflow-y-auto bg-page px-4 py-6 sm:px-8 sm:py-8">
                    <div className="mx-auto min-h-full max-w-3xl rounded-xl border border-white/[0.08] bg-panel px-6 py-8 shadow-sm sm:px-12 sm:py-10">
                      <p className="mb-4 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                        {subTab === 'after'
                          ? 'Teks Lanjutan Setelah Pembaca Memilih Opsi (Opsional)'
                          : 'Naskah Utama Episode'}
                      </p>
                      <div
                        ref={editorRef}
                        contentEditable
                        suppressContentEditableWarning
                        onInput={(e) => {
                          if (subTab === 'after') {
                            setAfterHtml(e.currentTarget.innerHTML);
                          } else {
                            setMainHtml(e.currentTarget.innerHTML);
                          }
                          setIsDirty(true);
                        }}
                        className="novel-prose font-serif-reading min-h-[360px] text-[17px] leading-[1.9] text-slate-100 focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              ) : (
                /* Branching Choices Editor Sub-Tab */
                <div className="flex-1 overflow-y-auto bg-page p-5 sm:p-6">
                  <div className="mx-auto max-w-3xl space-y-5">
                    <div className="rounded-xl border border-white/10 bg-panel p-4">
                      <label className="block text-xs font-semibold text-slate-300">
                        Judul / Prompt Pilihan
                      </label>
                      <input
                        type="text"
                        value={chapterChoicePrompt}
                        onChange={(e) => {
                          setChapterChoicePrompt(e.target.value);
                          setIsDirty(true);
                        }}
                        placeholder="Misal: Opsi Alur Cerita"
                        className="mt-2 w-full rounded-lg border border-white/10 bg-page px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-4">
                      {chapterChoices.map((choice, cIdx) => (
                        <div
                          key={choice.id}
                          className="rounded-xl border border-white/10 bg-panel p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-amber-300">
                              Opsi #{cIdx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveChoice(cIdx)}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-400/25 px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              Hapus Opsi
                            </button>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-3">
                            <input
                              type="text"
                              value={choice.id}
                              onChange={(e) =>
                                handleUpdateChoice(cIdx, { id: e.target.value })
                              }
                              placeholder="ID opsi (mis. opt_2a)"
                              className="rounded-lg border border-white/10 bg-page px-2.5 py-1.5 font-mono text-xs text-amber-200 focus:border-amber-400 focus:outline-none"
                            />
                            <select
                              value={choice.nextNodeId ?? ''}
                              onChange={(e) =>
                                handleUpdateChoice(cIdx, {
                                  nextNodeId: e.target.value || undefined,
                                })
                              }
                              className="rounded-lg border border-white/10 bg-page px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none sm:col-span-2"
                            >
                              <option value="">
                                Tujuan Next Episode (kosong = gunakan Next Default)
                              </option>
                              {activeNovel?.chapters.map((ep, i) => {
                                const key = getChapterKey(ep);
                                return (
                                  <option key={`${key}-${i}`} value={key}>
                                    → Ch. {ep.number}: {ep.title} [{key}]
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-slate-400">
                              Teks Tombol Pilihan
                            </label>
                            <input
                              type="text"
                              value={choice.label}
                              onChange={(e) =>
                                handleUpdateChoice(cIdx, {
                                  label: e.target.value,
                                })
                              }
                              className="mt-1 w-full rounded-lg border border-white/10 bg-page px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-slate-400">
                              Teks Respons Khusus (HTML / Paragraf)
                            </label>
                            <textarea
                              rows={3}
                              value={choice.responseHtml ?? ''}
                              onChange={(e) =>
                                handleUpdateChoice(cIdx, {
                                  responseHtml: e.target.value,
                                })
                              }
                              placeholder="<p>Reaksi cerita khusus jika pembaca memilih opsi ini...</p>"
                              className="mt-1 w-full rounded-lg border border-white/10 bg-page p-2.5 font-mono text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleAddChoice}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Tambah Opsi Percabangan
                    </button>
                  </div>
                </div>
              )}

              {/* Fixed Bottom Status Bar */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-panel px-4 py-2 text-[11px] text-slate-400">
                <div className="flex flex-wrap items-center gap-3">
                  <span>{metrics.words.toLocaleString('id-ID')} kata</span>
                  <span>•</span>
                  <span>{metrics.chars.toLocaleString('id-ID')} karakter</span>
                  <span>•</span>
                  <span>~{metrics.readMinutes} menit baca</span>
                </div>
                <span className={isDirty ? 'text-amber-300' : 'text-emerald-300'}>
                  {isDirty
                    ? 'Perubahan belum disimpan (Ctrl+S)'
                    : 'Tersimpan di preview lokal'}
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <p className="text-sm text-slate-400">
                Belum ada episode pada novel ini.
              </p>
              <button
                type="button"
                onClick={handleAddChapter}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Buat Episode Pertama
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
