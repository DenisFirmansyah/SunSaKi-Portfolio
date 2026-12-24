import type {
  NovelBranchManifest,
  NovelChapter,
  NovelItem,
} from '../types/portfolio';
import { resolveAssetUrl } from './assetUrl';

const manifestCache = new Map<string, NovelBranchManifest>();
const episodeCache = new Map<string, Partial<NovelChapter>>();

export interface GraphValidationIssue {
  level: 'error' | 'warning';
  nodeId?: string;
  message: string;
}

export function clearNovelLoaderCache() {
  manifestCache.clear();
  episodeCache.clear();
}

export function getChapterKey(chapter: NovelChapter): string {
  const explicitId = chapter.id?.trim();
  if (explicitId) return explicitId;
  return String(chapter.number);
}

export async function loadNovelManifest(
  novel: NovelItem,
  preferInline = false
): Promise<NovelBranchManifest> {
  const shouldFetch =
    Boolean(novel.manifestUrl) && (!preferInline || novel.chapters.length === 0);

  if (shouldFetch && novel.manifestUrl) {
    const resolved = resolveAssetUrl(novel.manifestUrl);
    const cached = manifestCache.get(resolved);
    if (cached) return cached;

    const res = await fetch(resolved);
    if (!res.ok) {
      throw new Error(`Gagal memuat manifest novel (HTTP ${res.status})`);
    }
    const manifest = (await res.json()) as NovelBranchManifest;
    manifestCache.set(resolved, manifest);
    return manifest;
  }

  const fallbackStart =
    novel.startNodeId?.trim() ||
    (novel.chapters[0] ? getChapterKey(novel.chapters[0]) : '');

  return {
    startNodeId: fallbackStart,
    characters: novel.characters,
    episodes: novel.chapters,
  };
}

export async function loadEpisodeContent(
  chapter: NovelChapter,
  preferInline = false
): Promise<NovelChapter> {
  const hasInlineContent =
    Boolean(chapter.contentHtml?.trim()) ||
    (Array.isArray(chapter.content) && chapter.content.length > 0);

  if (!preferInline && chapter.episodeFile && !hasInlineContent) {
    const resolved = resolveAssetUrl(chapter.episodeFile);
    const cached = episodeCache.get(resolved);
    if (cached) {
      return { ...chapter, ...cached };
    }

    const res = await fetch(resolved);
    if (!res.ok) {
      throw new Error(`Gagal memuat isi episode (HTTP ${res.status})`);
    }
    const payload = (await res.json()) as Partial<NovelChapter>;
    episodeCache.set(resolved, payload);
    return { ...chapter, ...payload };
  }

  return chapter;
}

export async function loadAllEpisodesForEditor(
  novel: NovelItem
): Promise<{ manifest: NovelBranchManifest; episodes: NovelChapter[] }> {
  const manifest = await loadNovelManifest(novel, false);
  const loaded = await Promise.all(
    manifest.episodes.map((ep) => loadEpisodeContent(ep, false))
  );
  return { manifest, episodes: loaded };
}

export function validateBranchingGraph(
  startNodeId: string | undefined,
  episodes: NovelChapter[]
): GraphValidationIssue[] {
  const issues: GraphValidationIssue[] = [];
  const seenIds = new Map<string, number>();

  for (const ep of episodes) {
    const rawId = ep.id?.trim();
    if (!rawId) {
      issues.push({
        level: 'error',
        message: `Episode ${ep.number} ("${ep.title}") belum memiliki ID node unik.`,
      });
      continue;
    }
    seenIds.set(rawId, (seenIds.get(rawId) ?? 0) + 1);
  }

  for (const [id, count] of seenIds.entries()) {
    if (count > 1) {
      issues.push({
        level: 'error',
        nodeId: id,
        message: `ID node "${id}" digunakan lebih dari satu kali (${count}x).`,
      });
    }
  }

  const validIds = new Set(seenIds.keys());
  const effectiveStart = startNodeId?.trim();
  if (!effectiveStart) {
    issues.push({
      level: 'error',
      message: 'Novel bercabang belum memiliki startNodeId (episode awal).',
    });
  } else if (!validIds.has(effectiveStart)) {
    issues.push({
      level: 'error',
      nodeId: effectiveStart,
      message: `startNodeId "${effectiveStart}" tidak ditemukan di daftar episode.`,
    });
  }

  // Adjacency map untuk cek reachability & target valid
  const adjacency = new Map<string, string[]>();
  for (const ep of episodes) {
    const key = ep.id?.trim();
    if (!key) continue;
    const targets: string[] = [];

    if (ep.nextNodeId?.trim()) {
      const target = ep.nextNodeId.trim();
      targets.push(target);
      if (!validIds.has(target)) {
        issues.push({
          level: 'error',
          nodeId: key,
          message: `Node "${key}" menunjuk ke nextNodeId "${target}" yang tidak ada.`,
        });
      }
    }

    if (ep.choices && ep.choices.length > 0) {
      for (const ch of ep.choices) {
        const target = ch.nextNodeId?.trim();
        if (target) {
          targets.push(target);
          if (!validIds.has(target)) {
            issues.push({
              level: 'error',
              nodeId: key,
              message: `Pilihan "${ch.label}" di "${key}" menunjuk ke "${target}" yang tidak ada.`,
            });
          }
        } else if (!ep.isEnding && !ep.nextNodeId?.trim()) {
          issues.push({
            level: 'warning',
            nodeId: key,
            message: `Pilihan "${ch.label}" di "${key}" belum memiliki episode tujuan.`,
          });
        }
      }
    } else if (!ep.isEnding && !ep.nextNodeId?.trim()) {
      issues.push({
        level: 'warning',
        nodeId: key,
        message: `Node "${key}" bukan ending, tetapi belum punya nextNodeId atau pilihan.`,
      });
    }

    adjacency.set(key, targets);
  }

  // Reachability BFS dari startNodeId
  if (effectiveStart && validIds.has(effectiveStart)) {
    const visited = new Set<string>();
    const queue: string[] = [effectiveStart];
    visited.add(effectiveStart);

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const nexts = adjacency.get(curr) ?? [];
      for (const nxt of nexts) {
        if (validIds.has(nxt) && !visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }

    for (const id of validIds) {
      if (!visited.has(id)) {
        issues.push({
          level: 'warning',
          nodeId: id,
          message: `Node "${id}" tidak terjangkau dari episode awal "${effectiveStart}".`,
        });
      }
    }
  }

  return issues;
}
