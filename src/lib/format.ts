// Pure formatting + parsing helpers. No React, no side effects.

/** Relative "time ago" from a unix-seconds timestamp. */
export function timeAgo(unixSeconds: number, now = Date.now()): string {
  const secs = Math.max(0, Math.floor(now / 1000 - unixSeconds));
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

/** Hostname for display: drop protocol, drop a leading "www." */
export function extractDomain(url?: string): string {
  if (!url) return "";
  try {
    const host = new URL(url).hostname;
    return host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export interface ParsedTitle {
  /** Short product-ish name shown bold. */
  name: string;
  /** The descriptive remainder. May be empty. */
  tagline: string;
}

const SHOW_PREFIX = /^show\s+hn:?\s*/i;
// Separators in priority order: em/en dash (spaced), spaced hyphen, colon.
const SEPARATORS = [" — ", " – ", " - ", ": "];

/**
 * Turn a raw HN title ("Show HN: Driftwood – a self-hosted RSS reader")
 * into { name, tagline }. Falls back gracefully when there's no clear split.
 */
export function parseShowHN(rawTitle: string): ParsedTitle {
  const stripped = rawTitle.replace(SHOW_PREFIX, "").trim();

  for (const sep of SEPARATORS) {
    const idx = stripped.indexOf(sep);
    if (idx > 0) {
      const name = stripped.slice(0, idx).trim();
      const tagline = stripped.slice(idx + sep.length).trim();
      // Only treat the head as a "name" if it reads like one (short enough).
      if (name && name.length <= 32 && name.split(/\s+/).length <= 4) {
        return { name, tagline };
      }
    }
  }

  return { name: stripped, tagline: "" };
}

/** `"{Name} — {tagline}"`, or just the name when there's no tagline. */
export function fullTitle(p: ParsedTitle): string {
  return p.tagline ? `${p.name} — ${p.tagline}` : p.name;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#x27;": "'",
  "&#x2F;": "/",
  "&#39;": "'",
  "&#47;": "/",
  "&nbsp;": " ",
};

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&[a-z]+;|&#x?\d*;/gi, (m) => ENTITIES[m] ?? m);
}

export interface TextBlock {
  type: "para";
  /** Pre-split into linkable segments. */
  parts: Array<{ text: string; href?: string }>;
}

const URL_RE = /(https?:\/\/[^\s<]+)/g;

/**
 * HN serves a limited HTML subset (<p>, <a>, <i>, <pre><code>) in `text`.
 * Rather than inject untrusted HTML, we parse it into safe paragraph blocks
 * with detected links — rendered as plain React, immune to injection.
 */
export function parseHnText(html?: string): TextBlock[] {
  if (!html) return [];

  // HN uses <p> as a separator with no closing tag; normalize to splits.
  const normalized = html
    .replace(/<\/?(?:i|b|em|strong|code|pre)>/gi, "")
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, "$1")
    .replace(/<br\s*\/?>/gi, "\n");

  const chunks = normalized
    .split(/<p>/i)
    .map((c) => decodeEntities(c.replace(/<[^>]+>/g, "")).trim())
    .filter(Boolean);

  return chunks.map((chunk) => {
    const parts: TextBlock["parts"] = [];
    let last = 0;
    chunk.replace(URL_RE, (match, _url, offset: number) => {
      if (offset > last) parts.push({ text: chunk.slice(last, offset) });
      const clean = match.replace(/[.,)\]]+$/, "");
      parts.push({ text: clean, href: clean });
      last = offset + clean.length;
      return match;
    });
    if (last < chunk.length) parts.push({ text: chunk.slice(last) });
    return { type: "para", parts: parts.length ? parts : [{ text: chunk }] };
  });
}

/** Turn user-typed plain text into safe, linkified paragraph blocks. */
export function textToBlocks(plain: string): TextBlock[] {
  const paras = plain
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, " ").trim())
    .filter(Boolean);

  return paras.map((chunk) => {
    const parts: TextBlock["parts"] = [];
    let last = 0;
    chunk.replace(URL_RE, (match, _url, offset: number) => {
      if (offset > last) parts.push({ text: chunk.slice(last, offset) });
      const clean = match.replace(/[.,)\]]+$/, "");
      parts.push({ text: clean, href: clean });
      last = offset + clean.length;
      return match;
    });
    if (last < chunk.length) parts.push({ text: chunk.slice(last) });
    return { type: "para", parts: parts.length ? parts : [{ text: chunk }] };
  });
}

/** Plain-text version of HN body, for previews. */
export function hnTextToPlain(html?: string): string {
  return parseHnText(html)
    .map((b) => b.parts.map((p) => p.text).join(""))
    .join("\n\n");
}
