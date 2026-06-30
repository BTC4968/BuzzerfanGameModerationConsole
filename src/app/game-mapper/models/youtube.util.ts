// Helpers for turning a stored external YouTube URL into the embeddable form
// the player needs. Games store `videoUrl` in its public form (watch?v=, youtu.be,
// shorts, live), but YouTube refuses to be framed from those; only the /embed/ form
// can go in an iframe. Keep this the single place that conversion happens so every
// player and the future "paste a URL" edit field behave the same way.

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);

// Path prefixes that carry the id directly after them, e.g. /embed/ID, /shorts/ID.
const ID_BEARING_SEGMENTS = new Set(['embed', 'shorts', 'live', 'v']);

export interface YouTubeEmbedOptions {
  // Seek the player to this many seconds on load (e.g. jump to an event's timestamp).
  readonly startSec?: number;
}

// Pulls the 11-char video id out of any common YouTube URL shape, or null if the
// string is not a recognisable YouTube link. Accepts bare ids too.
export function extractYouTubeId(input: string | null | undefined): string | null {
  if (!input) {
    return null;
  }
  const value = input.trim();
  if (YOUTUBE_ID.test(value)) {
    return value;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  // youtu.be/ID short links carry the id as the first path segment.
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && YOUTUBE_ID.test(id) ? id : null;
  }

  // watch?v=ID
  const queryId = url.searchParams.get('v');
  if (queryId && YOUTUBE_ID.test(queryId)) {
    return queryId;
  }

  // /embed/ID, /shorts/ID, /live/ID, /v/ID
  const [segment, id] = url.pathname.split('/').filter(Boolean);
  if (segment && ID_BEARING_SEGMENTS.has(segment.toLowerCase()) && id && YOUTUBE_ID.test(id)) {
    return id;
  }

  return null;
}

// Pulls a start offset from common YouTube URL forms. Supports `t`, `start`, and
// `time_continue` query params, plus the `#t=` fragment style.
export function extractYouTubeStartSeconds(input: string | null | undefined): number | null {
  if (!input) {
    return null;
  }

  const value = input.trim();
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  const queryValue = url.searchParams.get('start') ?? url.searchParams.get('time_continue') ?? url.searchParams.get('t');
  const fragmentValue = url.hash.startsWith('#t=') ? url.hash.slice(3) : null;
  return parseYouTubeOffset(queryValue ?? fragmentValue);
}

// Converts any supported YouTube URL into the canonical privacy-friendly embed URL,
// or null if the input is not a usable YouTube link (let the caller show a fallback).
// The returned string still needs DomSanitizer.bypassSecurityTrustResourceUrl before
// it goes on an iframe [src]; this helper only normalises the URL, it does not sanitise.
export function toYouTubeEmbed(
  input: string | null | undefined,
  options?: YouTubeEmbedOptions,
): string | null {
  const id = extractYouTubeId(input);
  if (!id) {
    return null;
  }
  const base = `https://www.youtube-nocookie.com/embed/${id}`;
  const start = options?.startSec;
  if (start !== undefined && Number.isFinite(start) && start > 0) {
    return `${base}?start=${Math.floor(start)}`;
  }
  return base;
}

function parseYouTubeOffset(value: string | null | undefined): number | null {
  if (!value) {
    return null;
  }

  const trimmed = value.trim().toLowerCase();
  if (trimmed.length === 0) {
    return null;
  }

  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }

  const suffixMatch = /^(\d+(?:\.\d+)?)s$/.exec(trimmed);
  if (suffixMatch) {
    return Math.floor(Number(suffixMatch[1]));
  }

  const hmsMatch = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?$/.exec(trimmed);
  if (!hmsMatch) {
    return null;
  }

  const hours = Number(hmsMatch[1] ?? 0);
  const minutes = Number(hmsMatch[2] ?? 0);
  const seconds = Number(hmsMatch[3] ?? 0);
  const total = hours * 3600 + minutes * 60 + seconds;
  return Number.isFinite(total) && total >= 0 ? Math.floor(total) : null;
}
