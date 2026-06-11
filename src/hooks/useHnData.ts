import { useCallback, useEffect, useState } from "react";
import { fetchShowStories, fetchStoryWithComments, type Comment, type Story } from "../lib/hn";

interface ListState {
  stories: Story[];
  loading: boolean;
  error: string | null;
}

export function useShowStories(limit = 30) {
  const [state, setState] = useState<ListState>({ stories: [], loading: true, error: null });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    fetchShowStories(limit)
      .then((stories) => {
        if (cancelled) return;
        setState({ stories, loading: false, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({ stories: [], loading: false, error: humanize(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [limit, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { ...state, reload };
}

interface DetailState {
  story: Story | null;
  comments: Comment[];
  loading: boolean;
  error: string | null;
  notFound: boolean;
}

export function useStoryDetail(id: number) {
  const [state, setState] = useState<DetailState>({
    story: null,
    comments: [],
    loading: true,
    error: null,
    notFound: false,
  });

  useEffect(() => {
    let cancelled = false;
    setState({ story: null, comments: [], loading: true, error: null, notFound: false });
    fetchStoryWithComments(id)
      .then((res) => {
        if (cancelled) return;
        if (!res) {
          setState({ story: null, comments: [], loading: false, error: null, notFound: true });
          return;
        }
        setState({ story: res.story, comments: res.comments, loading: false, error: null, notFound: false });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({ story: null, comments: [], loading: false, error: humanize(err), notFound: false });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return state;
}

function humanize(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/Failed to fetch|NetworkError|aborted/i.test(msg)) {
    return "Couldn't reach Hacker News. Check your connection and try again.";
  }
  return msg;
}
