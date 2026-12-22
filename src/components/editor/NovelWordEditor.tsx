import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Download,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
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
import type { NovelChapter, NovelItem } from '../../types/portfolio';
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

  // Active chapter metadata fields
  const [chapterNumber, setChapterNumber] = useState<string>('1');
  const [chapterTitle, setChapterTitle] = useState<string>('');
  const [chapterDate, setChapterDate] = useState<string>('');
  const [currentHtml, setCurrentHtml] = useState<string>('');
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
  const activeChapter =
    activeNovel && activeNovel.chapters[selectedChapterIdx]
      ? activeNovel.chapters[selectedChapterIdx]
      : null;

  // Load chapter content into contentEditable ONLY when switching novel or chapter
  useEffect(() => {
    setConfirmDeleteIdx(null);
    if (!activeChapter) {
      setChapterNumber('1');
      setChapterTitle('');
      setChapterDate('');
      setCurrentHtml('');
      setIsDirty(false);
      if (editorRef.current) editorRef.current.innerHTML = '';
      return;
    }

    const html = getChapterInitialHtml(activeChapter);
    setChapterNumber(String(activeChapter.number));
    setChapterTitle(activeChapter.title);
    setChapterDate(activeChapter.publishedAt ?? '');
    setCurrentHtml(html);
    setIsDirty(false);
    if (editorRef.current) {
      editorRef.current.innerHTML = html;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedNovelId, selectedChapterIdx, activeNovel?.chapters.length]);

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

  const metrics = useMemo(() => countTextMetrics(currentHtml), [currentHtml]);

  const filteredChapters = useMemo(() => {
    if (!activeNovel) return [];
    const q = episodeSearch.trim().toLowerCase();
    return activeNovel.chapters
      .map((ch, idx) => ({ ch, idx }))
      .filter(({ ch }) => {
        if (!q) return true;
        return (
          String(ch.number).includes(q) ||
          ch.title.toLowerCase().includes(q)
        );
      });
  }, [activeNovel, episodeSearch]);

  const execCommand = (command: string, value?: string) => {
    const editorEl = editorRef.current;
    if (!editorEl) return;
    editorEl.focus();
    document.execCommand(command, false, value);
    setCurrentHtml(editorEl.innerHTML);
    setIsDirty(true);
  };

  const handleSaveChapter = () => {
    if (!activeNovel || !activeChapter || !editorRef.current) return;
    const rawHtml = editorRef.current.innerHTML;
    const cleanHtml = sanitizeRichHtml(rawHtml);
    const plainParagraphs = htmlToPlainParagraphs(cleanHtml);
    const parsedNum = Number(chapterNumber);
    const finalNum = Number.isFinite(parsedNum) && parsedNum > 0
      ? Math.floor(parsedNum)
      : activeChapter.number;

    const updatedChapter: NovelChapter = {
      ...activeChapter,
      number: finalNum,
      title: chapterTitle.trim() || `Episode ${finalNum}`,
      publishedAt: chapterDate.trim() || undefined,
      content: plainParagraphs.length > 0 ? plainParagraphs : [''],
      contentHtml: cleanHtml,
    };

    const nextNovels = novels.map((n) => {
      if (n.id !== activeNovel.id) return n;
      const nextChapters = [...n.chapters];
      nextChapters[selectedChapterIdx] = updatedChapter;
      return { ...n, chapters: nextChapters };
    });

    onChangeNovels(nextNovels);
    setCurrentHtml(cleanHtml);
    setIsDirty(false);
    onStatusMessage({
      type: 'ok',
      text: `Episode ${finalNum} ("${updatedChapter.title}") disimpan ke preview lokal.`,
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
    const newChapter: NovelChapter = {
      number: nextNum,
      title: `Episode Baru ${nextNum}`,
      content: ['Mulai tulis isi episode di sini...'],
      contentHtml: '<p>Mulai tulis isi episode di sini...</p>',
    };

    const nextIdx = activeNovel.chapters.length;
    const nextNovels = novels.map((n) =>
      n.id === activeNovel.id
        ? { ...n, chapters: [...n.chapters, newChapter] }
        : n
    );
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
    onChangeNovels(nextNovels);
    setConfirmDeleteIdx(null);
    setSelectedChapterIdx((prev) => Math.max(0, Math.min(prev, nextChapters.length - 1)));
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
      setCurrentHtml(editorEl.innerHTML);
      setIsDirty(true);
      setFindNote(`${replacedCount} bagian diganti.`);
    } else {
      setFindNote('Teks tidak ditemukan.');
    }
  };

  if (novels.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#111318] p-10 text-center text-sm text-slate-400">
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

  return (
    <section className="flex h-[78vh] min-h-[560px] max-h-[860px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0E1015]">
      {/* Fixed Top Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#111318] px-4 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Sembunyikan daftar episode' : 'Tampilkan daftar episode'}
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
            }}
            aria-label="Pilih Novel"
            className="max-w-[240px] rounded-lg border border-white/10 bg-[#0A0B0E] px-3 py-1.5 text-xs font-semibold text-white focus:border-amber-400 focus:outline-none"
          >
            {novels.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title} ({n.chapters.length} ep)
              </option>
            ))}
          </select>

          {activeNovel && (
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
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDownloadNovelsJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh JSON
          </button>
          <button
            type="button"
            onClick={handleSaveChapter}
            disabled={!activeChapter}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Episode
          </button>
        </div>
      </div>

      {/* Main Split Container (min-h-0 agar scroll internal bekerja!) */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar — Episode List */}
        {sidebarOpen && activeNovel && (
          <aside className="flex w-60 shrink-0 flex-col border-r border-white/10 bg-[#0C0E12] sm:w-64">
            <div className="shrink-0 space-y-2 border-b border-white/[0.08] p-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={episodeSearch}
                  onChange={(e) => setEpisodeSearch(e.target.value)}
                  placeholder="Cari nomor / judul..."
                  className="w-full rounded-lg border border-white/[0.08] bg-[#090A0D] py-1.5 pr-3 pl-8 text-xs text-slate-200 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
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
                    key={`${ch.number}-${idx}`}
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
                      <span className="block text-[10px] font-semibold text-amber-300/80">
                        Episode {ch.number}
                      </span>
                      <span className="block truncate text-xs font-medium">
                        {ch.title}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteChapter(idx)}
                      title={confirming ? 'Klik lagi untuk hapus' : 'Hapus episode'}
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
                  Episode tidak ditemukan.
                </p>
              )}
            </div>
          </aside>
        )}

        {/* Right Area — Metadata + Sticky Toolbar + Scrollable Document Canvas + Status Bar */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {activeChapter ? (
            <>
              {/* Fixed Metadata Strip */}
              <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/[0.08] bg-[#101217] px-4 py-2.5">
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
                  className="w-16 rounded-lg border border-white/10 bg-[#090A0D] px-2.5 py-1.5 text-xs font-semibold text-amber-300 focus:border-amber-400 focus:outline-none"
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
                  className="min-w-[180px] flex-1 rounded-lg border border-white/10 bg-[#090A0D] px-3 py-1.5 text-xs font-medium text-white focus:border-amber-400 focus:outline-none"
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
                  className="w-36 rounded-lg border border-white/10 bg-[#090A0D] px-3 py-1.5 text-xs text-slate-300 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {/* Fixed Formatting Toolbar — Selalu terlihat meski scroll di bagian paling bawah */}
              <div className="flex shrink-0 flex-wrap items-center gap-0.5 border-b border-white/10 bg-[#14171F] px-3 py-1.5">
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

              {/* Optional Find & Replace Bar (Fixed under toolbar) */}
              {showFind && (
                <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-white/10 bg-[#0F1219] px-4 py-2 text-xs">
                  <input
                    type="text"
                    value={findQuery}
                    onChange={(e) => setFindQuery(e.target.value)}
                    placeholder="Cari teks..."
                    className="w-40 rounded-md border border-white/10 bg-[#090A0D] px-2.5 py-1 text-white focus:border-amber-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={replaceQuery}
                    onChange={(e) => setReplaceQuery(e.target.value)}
                    placeholder="Ganti dengan..."
                    className="w-40 rounded-md border border-white/10 bg-[#090A0D] px-2.5 py-1 text-white focus:border-amber-400 focus:outline-none"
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
                    <span className="text-[11px] text-amber-300">{findNote}</span>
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

              {/* Independently Scrollable Word-Style Document Canvas */}
              <div className="flex-1 overflow-y-auto bg-[#08090C] px-4 py-6 sm:px-8 sm:py-8">
                <div className="mx-auto min-h-full max-w-3xl rounded-xl border border-white/[0.08] bg-[#12141B] px-6 py-8 shadow-sm sm:px-12 sm:py-10">
                  <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={(e) => {
                      setCurrentHtml(e.currentTarget.innerHTML);
                      setIsDirty(true);
                    }}
                    className="novel-prose font-serif-reading min-h-[360px] text-[17px] leading-[1.9] text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              {/* Fixed Bottom Status Bar */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#111318] px-4 py-2 text-[11px] text-slate-400">
                <div className="flex flex-wrap items-center gap-3">
                  <span>{metrics.words.toLocaleString('id-ID')} kata</span>
                  <span>•</span>
                  <span>{metrics.chars.toLocaleString('id-ID')} karakter</span>
                  <span>•</span>
                  <span>~{metrics.readMinutes} menit baca</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={isDirty ? 'text-amber-300' : 'text-emerald-300'}>
                    {isDirty ? 'Perubahan belum disimpan (Ctrl+S)' : 'Tersimpan di preview lokal'}
                  </span>
                </div>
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
