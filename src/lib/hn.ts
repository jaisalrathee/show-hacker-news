// Hacker News Firebase API client.
// Docs: https://github.com/HackerNews/API  (read-only, no auth, public)

import { extractDomain, fullTitle, parseShowHN, timeAgo, type TextBlock, parseHnText } from "./format";

const API = "https://hacker-news.firebaseio.com/v0";

/** Raw item shape from the API (only the fields we use). */
interface RawItem {
  id: number;
  type?: string;
  by?: string;
  time?: number;
  title?: string;
  url?: string;
  text?: string;
  score?: number;
  descendants?: number;
  kids?: number[];
  deleted?: boolean;
  dead?: boolean;
}

export interface Story {
  id: number;
  rank: number;
  name: string;
  tagline: string;
  fullTitle: string;
  url?: string;
  domain: string;
  author: string;
  points: number;
  commentCount: number;
  time: number;
  ago: string;
  /** Maker's note (the item's self-text), parsed into safe blocks. */
  note: TextBlock[];
  hasNote: boolean;
}

export interface Comment {
  id: number;
  author: string;
  ago: string;
  time: number;
  points: number;
  body: TextBlock[];
  isOp: boolean;
  kids: Comment[];
}

// ---- low-level fetch with a small in-memory cache ----------------------

// Cache resolved items only — never abortable promises. Cancellation is
// handled by the calling hooks ignoring stale results, so the cache stays
// clean across React StrictMode's mount/unmount/remount cycle.
const itemCache = new Map<number, Promise<RawItem | null>>();

function fetchItem(id: number): Promise<RawItem | null> {
  const cached = itemCache.get(id);
  if (cached) return cached;
  const p = (async () => {
    const res = await fetch(`${API}/item/${id}.json`);
    if (!res.ok) throw new Error(`HN item ${id}: ${res.status}`);
    return (await res.json()) as RawItem | null;
  })();
  itemCache.set(id, p);
  // Don't poison the cache on failure.
  p.catch(() => itemCache.delete(id));
  return p;
}

/** Concurrency-limited map. */
async function pMap<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const workers = new Array(Math.min(limit, items.length)).fill(0).map(async () => {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

// ---- mappers -----------------------------------------------------------

function toStory(raw: RawItem, rank: number): Story {
  const parsed = parseShowHN(raw.title ?? "");
  const note = parseHnText(raw.text);
  return {
    id: raw.id,
    rank,
    name: parsed.name,
    tagline: parsed.tagline,
    fullTitle: fullTitle(parsed),
    url: raw.url,
    domain: extractDomain(raw.url) || "news.ycombinator.com",
    author: raw.by ?? "unknown",
    points: raw.score ?? 0,
    commentCount: raw.descendants ?? 0,
    time: raw.time ?? 0,
    ago: raw.time ? timeAgo(raw.time) : "",
    note,
    hasNote: note.length > 0,
  };
}

// ---- public API --------------------------------------------------------

/** Fetch the top `limit` Show HN stories, in API order, hydrated. */
export async function fetchShowStories(limit = 30): Promise<Story[]> {
  const res = await fetch(`${API}/showstories.json`);
  if (!res.ok) throw new Error(`HN showstories: ${res.status}`);
  const ids = ((await res.json()) as number[]) ?? [];
  const slice = ids.slice(0, limit);

  const raws = await pMap(slice, 8, (id) => fetchItem(id));
  return raws
    .filter((r): r is RawItem => !!r && !r.deleted && !r.dead)
    .map((r, i) => toStory(r, i + 1));
}

export async function fetchStory(id: number): Promise<Story | null> {
  const raw = await fetchItem(id);
  if (!raw || raw.deleted || raw.dead) return null;
  return toStory(raw, 0);
}

interface TreeOptions {
  /** Stop fetching once this many comments have been collected. */
  maxComments?: number;
  /** Maximum reply depth to descend. */
  maxDepth?: number;
}

/**
 * Build the comment tree for a story. Bounded by maxComments / maxDepth so
 * very large threads stay fast. Returns top-level comments with nested kids.
 */
export async function fetchCommentTree(
  story: Story,
  rootKids: number[] | undefined,
  opts: TreeOptions = {}
): Promise<Comment[]> {
  const { maxComments = 200, maxDepth = 8 } = opts;
  let budget = maxComments;
  const opAuthor = story.author;

  async function build(ids: number[] | undefined, depth: number): Promise<Comment[]> {
    if (!ids || !ids.length || depth > maxDepth || budget <= 0) return [];
    const take = ids.slice(0, budget);
    const raws = await pMap(take, 8, (id) => fetchItem(id));

    const out: Comment[] = [];
    for (const raw of raws) {
      if (budget <= 0) break;
      if (!raw || raw.deleted || raw.dead) continue;
      budget -= 1;
      const kids = await build(raw.kids, depth + 1);
      out.push({
        id: raw.id,
        author: raw.by ?? "unknown",
        ago: raw.time ? timeAgo(raw.time) : "",
        time: raw.time ?? 0,
        points: 0, // HN API does not expose per-comment scores
        body: parseHnText(raw.text),
        isOp: !!raw.by && raw.by === opAuthor,
        kids,
      });
    }
    return out;
  }

  return build(rootKids, 0);
}

/** Fetch a story *and* its comment tree together. */
export async function fetchStoryWithComments(
  id: number
): Promise<{ story: Story; comments: Comment[] } | null> {
  const raw = await fetchItem(id);
  if (!raw || raw.deleted || raw.dead) return null;
  const story = toStory(raw, 0);
  const comments = await fetchCommentTree(story, raw.kids);
  return { story, comments };
}

/** Count a comment + all of its descendants. */
export function countDescendants(c: Comment): number {
  return c.kids.reduce((acc, k) => acc + 1 + countDescendants(k), 0);
}
