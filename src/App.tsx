import { useEffect, useMemo } from "react";
import { Header, type Concept } from "./components/Header";
import { ClassicHome } from "./components/ClassicHome";
import { TerminalHome } from "./components/TerminalHome";
import { StoryDetail, type UserComment } from "./components/StoryDetail";
import { ErrorState, EmptyState, Loading, ListSkeleton } from "./components/states";
import { useShowStories, useStoryDetail } from "./hooks/useHnData";
import { usePersistentSet, usePersistentState, useTheme } from "./hooks/usePersistentState";
import { useRouter } from "./hooks/useRouter";
import { textToBlocks } from "./lib/format";
import { prefetchPreview } from "./components/LinkPreview";

/** Raw user comment as stored (plain text); rendered into blocks on the fly. */
interface StoredComment {
  id: number;
  text: string;
}

const STORY_LIMIT = 30;

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const dark = theme === "dark";
  const [concept, setConcept] = usePersistentState<Concept>("shn:concept", "classic");
  const { route, navigate, back } = useRouter();

  // Local interaction state (votes persisted; collapse is per session).
  const [votedStories, toggleStoryVote, isStoryVoted] = usePersistentSet("shn:votedStories");
  const [, toggleCommentVote, isCommentVoted] = usePersistentSet("shn:votedComments");
  const [collapsed, toggleCollapse, isCollapsed] = usePersistentSet("shn:collapsed");
  const [userComments, setUserComments] = usePersistentState<Record<number, StoredComment[]>>(
    "shn:userComments",
    {}
  );

  void votedStories;
  void collapsed;

  return (
    <div className="shn-app">
      {route.name === "home" ? (
        <HomeView
          concept={concept}
          setConcept={setConcept}
          theme={theme}
          toggleTheme={toggleTheme}
          isStoryVoted={isStoryVoted}
          onVoteStory={toggleStoryVote}
          onOpen={(id) => navigate({ name: "detail", id })}
        />
      ) : (
        <DetailView
          id={route.id}
          dark={dark}
          isStoryVoted={isStoryVoted}
          onVoteStory={toggleStoryVote}
          isCommentVoted={isCommentVoted}
          onVoteComment={toggleCommentVote}
          isCollapsed={isCollapsed}
          onToggleCollapse={toggleCollapse}
          userComments={userComments}
          setUserComments={setUserComments}
          onBack={back}
        />
      )}
    </div>
  );
}

// --------------------------------------------------------------- Home

interface HomeProps {
  concept: Concept;
  setConcept: (c: Concept) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  isStoryVoted: (id: number) => boolean;
  onVoteStory: (id: number) => void;
  onOpen: (id: number) => void;
}

function HomeView({ concept, setConcept, theme, toggleTheme, isStoryVoted, onVoteStory, onOpen }: HomeProps) {
  const { stories, loading, error, reload } = useShowStories(STORY_LIMIT);

  // Prefetch preview data for the top 15 stories as soon as they load,
  // staggered 80ms apart so they're cache-warm before anyone hovers.
  useEffect(() => {
    if (!stories.length) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    stories.slice(0, 15).forEach((s, i) => {
      if (s.url) timers.push(setTimeout(() => prefetchPreview(s.url!), i * 80));
    });
    return () => timers.forEach(clearTimeout);
  }, [stories]);

  let content;
  if (loading) {
    content =
      concept === "classic" ? (
        <div className="classic">
          <ListSkeleton />
        </div>
      ) : (
        <Loading />
      );
  } else if (error) {
    content = <ErrorState message={error} onRetry={reload} />;
  } else if (stories.length === 0) {
    content = <EmptyState message="No Show HN launches are live right now. Check back soon." />;
  } else if (concept === "classic") {
    content = (
      <div className="classic">
        <ClassicHome stories={stories} isVoted={isStoryVoted} onVote={onVoteStory} onOpen={onOpen} />
      </div>
    );
  } else {
    content = <TerminalHome stories={stories} isVoted={isStoryVoted} onVote={onVoteStory} onOpen={onOpen} />;
  }

  return (
    <>
      <div className="page-head">
        <Header concept={concept} onConcept={setConcept} theme={theme} onToggleTheme={toggleTheme} />
      </div>
      {content}
      <footer className="footer">
        Live data from the{" "}
        <a href="https://github.com/HackerNews/API" target="_blank" rel="noopener noreferrer">
          Hacker News API
        </a>{" "}
        · a Show HN redesign concept
      </footer>
    </>
  );
}

// --------------------------------------------------------------- Detail

interface DetailProps {
  id: number;
  dark: boolean;
  isStoryVoted: (id: number) => boolean;
  onVoteStory: (id: number) => void;
  isCommentVoted: (id: number) => boolean;
  onVoteComment: (id: number) => void;
  isCollapsed: (id: number) => boolean;
  onToggleCollapse: (id: number) => void;
  userComments: Record<number, StoredComment[]>;
  setUserComments: (v: (p: Record<number, StoredComment[]>) => Record<number, StoredComment[]>) => void;
  onBack: () => void;
}

function DetailView(props: DetailProps) {
  const { id, dark, userComments, setUserComments } = props;
  const { story, comments, loading, error, notFound } = useStoryDetail(id);

  const stored = userComments[id] ?? [];
  const mapped: UserComment[] = useMemo(
    () => stored.map((u) => ({ id: u.id, text: textToBlocks(u.text) })),
    [stored]
  );

  const postComment = (text: string) => {
    setUserComments((prev) => {
      const list = prev[id] ? prev[id].slice() : [];
      list.unshift({ id: Date.now(), text });
      return { ...prev, [id]: list };
    });
  };

  if (loading) return <Loading label="Loading launch…" />;
  if (notFound)
    return (
      <div className="detail">
        <button className="back-link" onClick={props.onBack}>
          ← All launches
        </button>
        <EmptyState message="That launch couldn't be found. It may have been removed from Hacker News." />
      </div>
    );
  if (error || !story) return <ErrorState message={error ?? "Could not load this launch."} onRetry={props.onBack} />;

  return (
    <StoryDetail
      story={story}
      comments={comments}
      userComments={mapped}
      dark={dark}
      isStoryVoted={props.isStoryVoted(story.id)}
      onVoteStory={() => props.onVoteStory(story.id)}
      isCommentVoted={props.isCommentVoted}
      onVoteComment={props.onVoteComment}
      isCollapsed={props.isCollapsed}
      onToggleCollapse={props.onToggleCollapse}
      onPostComment={postComment}
      onBack={props.onBack}
    />
  );
}
