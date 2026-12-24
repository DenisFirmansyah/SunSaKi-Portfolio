export interface NovelReadingProgress {
  lastNodeId: string;
  visitedNodeIds: string[];
  choicesMade: Record<string, string>;
  unlockedEndings: string[];
  updatedAt: number;
}

const PROGRESS_STORAGE_KEY = 'sunsaki.novel.progress.v1';

type ProgressStore = Record<string, NovelReadingProgress>;

function readStore(): ProgressStore {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as ProgressStore;
  } catch {
    return {};
  }
}

function writeStore(store: ProgressStore) {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Abaikan bila localStorage penuh atau dibatasi
  }
}

export function getNovelProgress(slug: string): NovelReadingProgress | null {
  const store = readStore();
  return store[slug] ?? null;
}

export function recordEpisodeVisit(
  slug: string,
  nodeId: string,
  isEnding = false
): NovelReadingProgress {
  const store = readStore();
  const existing = store[slug];
  const visited = existing?.visitedNodeIds ?? [];
  const nextVisited = visited.includes(nodeId) ? visited : [...visited, nodeId];
  const endings = existing?.unlockedEndings ?? [];
  const nextEndings =
    isEnding && !endings.includes(nodeId) ? [...endings, nodeId] : endings;

  const updated: NovelReadingProgress = {
    lastNodeId: nodeId,
    visitedNodeIds: nextVisited,
    choicesMade: existing?.choicesMade ?? {},
    unlockedEndings: nextEndings,
    updatedAt: Date.now(),
  };

  store[slug] = updated;
  writeStore(store);
  return updated;
}

export function recordEpisodeChoice(
  slug: string,
  nodeId: string,
  choiceId: string
): NovelReadingProgress {
  const store = readStore();
  const existing = store[slug];
  const visited = existing?.visitedNodeIds ?? [];
  const nextVisited = visited.includes(nodeId) ? visited : [...visited, nodeId];

  const updated: NovelReadingProgress = {
    lastNodeId: nodeId,
    visitedNodeIds: nextVisited,
    choicesMade: {
      ...(existing?.choicesMade ?? {}),
      [nodeId]: choiceId,
    },
    unlockedEndings: existing?.unlockedEndings ?? [],
    updatedAt: Date.now(),
  };

  store[slug] = updated;
  writeStore(store);
  return updated;
}

export function resetNovelProgress(slug: string) {
  const store = readStore();
  delete store[slug];
  writeStore(store);
}
