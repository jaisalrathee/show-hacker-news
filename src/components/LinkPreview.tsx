import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface PreviewData {
  title?: string;
  description?: string;
  image?: string;
  url: string;
}

// In-memory cache — survives the session, no repeat fetches for same URL.
const cache = new Map<string, PreviewData | null>();

// In-flight promises so multiple hovers on the same URL share one request.
const inflight = new Map<string, Promise<PreviewData | null>>();

export function prefetchPreview(url: string): void {
  doFetch(url); // fire-and-forget; result lands in cache
}

function doFetch(url: string): Promise<PreviewData | null> {
  if (cache.has(url)) return Promise.resolve(cache.get(url)!);
  if (inflight.has(url)) return inflight.get(url)!;

  const p = (async () => {
    try {
      const res = await fetch(`https://api.microlink.io/?url=${encodeURIComponent(url)}`);
      if (!res.ok) { cache.set(url, null); return null; }
      const json = await res.json();
      if (json.status !== "success") { cache.set(url, null); return null; }
      const d = json.data;
      const data: PreviewData = {
        title: d.title ?? undefined,
        description: d.description ?? undefined,
        image: d.image?.url ?? d.screenshot?.url ?? undefined,
        url,
      };
      cache.set(url, data);
      return data;
    } catch {
      cache.set(url, null);
      return null;
    } finally {
      inflight.delete(url);
    }
  })();

  inflight.set(url, p);
  return p;
}

const CARD_W = 300;
const CARD_H_EST = 230;
const CURSOR_OFFSET_X = 14;
const CURSOR_OFFSET_Y = 18;

interface CardPos { x: number; y: number; above: boolean }

function PreviewCard({ data, pos, loading }: { data: PreviewData | null; pos: CardPos; loading: boolean }) {
  const left = Math.min(pos.x + CURSOR_OFFSET_X, window.innerWidth - CARD_W - 12);
  const top = pos.above
    ? pos.y - CARD_H_EST - CURSOR_OFFSET_Y
    : pos.y + CURSOR_OFFSET_Y;

  return (
    <div
      className="preview-card"
      style={{ position: "fixed", top, left: Math.max(12, left), width: CARD_W, pointerEvents: "none", zIndex: 9999 }}
    >
      {loading ? (
        <>
          <div className="skeleton" style={{ width: "100%", height: 158, borderRadius: "12px 12px 0 0" }} />
          <div style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
            <div className="skeleton" style={{ width: "80%", height: 13, borderRadius: 4 }} />
            <div className="skeleton" style={{ width: "60%", height: 11, borderRadius: 4 }} />
          </div>
        </>
      ) : data ? (
        <>
          {data.image && (
            <div className="preview-card__img-wrap">
              <img
                src={data.image}
                alt=""
                className="preview-card__img"
                onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }}
              />
            </div>
          )}
          <div className="preview-card__body">
            {data.title && <div className="preview-card__title">{data.title}</div>}
            {data.description && <div className="preview-card__desc">{data.description}</div>}
            <div className="preview-card__domain">{new URL(data.url).hostname.replace(/^www\./, "")}</div>
          </div>
        </>
      ) : null}
    </div>
  );
}

interface Props {
  url?: string;
  children: ReactNode;
}

export function LinkPreview({ url, children }: Props) {
  const [state, setState] = useState<{ visible: boolean; loading: boolean; data: PreviewData | null }>({
    visible: false, loading: false, data: null,
  });
  const [pos, setPos] = useState<CardPos>({ x: 0, y: 0, above: false });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelled = useRef(false);

  const handleEnter = (e: React.MouseEvent) => {
    if (!url) return;

    cancelled.current = false;
    doFetch(url);

    const mx = e.clientX;
    const my = e.clientY;
    const above = my + CARD_H_EST + CURSOR_OFFSET_Y + 12 > window.innerHeight;
    setPos({ x: mx, y: my, above });

    timer.current = setTimeout(async () => {
      if (cancelled.current) return;
      if (cache.has(url)) {
        const data = cache.get(url)!;
        if (data) setState({ visible: true, loading: false, data });
        return;
      }
      setState({ visible: true, loading: true, data: null });
      const data = await doFetch(url);
      if (cancelled.current) return;
      if (data) setState({ visible: true, loading: false, data });
      else setState({ visible: false, loading: false, data: null });
    }, 200);
  };

  const handleMove = (e: React.MouseEvent) => {
    if (!state.visible && !timer.current) return;
    const mx = e.clientX;
    const my = e.clientY;
    const above = my + CARD_H_EST + CURSOR_OFFSET_Y + 12 > window.innerHeight;
    setPos({ x: mx, y: my, above });
  };

  const handleLeave = () => {
    cancelled.current = true;
    clearTimeout(timer.current);
    timer.current = undefined;
    setState({ visible: false, loading: false, data: null });
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <span
      onMouseEnter={handleEnter}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ display: "contents" }}
    >
      {children}
      {state.visible && (state.loading || state.data) &&
        createPortal(<PreviewCard data={state.data} pos={pos} loading={state.loading} />, document.body)}
    </span>
  );
}
