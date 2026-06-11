import { useState, type CSSProperties } from "react";
import { countDescendants, type Comment, type Story } from "../lib/hn";
import type { TextBlock } from "../lib/format";
import { Avatar, TextBlocks } from "./common";

export interface UserComment {
  id: number;
  text: TextBlock[];
}

interface Props {
  story: Story;
  comments: Comment[];
  userComments: UserComment[];
  dark: boolean;
  isStoryVoted: boolean;
  onVoteStory: () => void;
  isCommentVoted: (id: number) => boolean;
  onVoteComment: (id: number) => void;
  isCollapsed: (id: number) => boolean;
  onToggleCollapse: (id: number) => void;
  onPostComment: (text: string) => void;
  onBack: () => void;
}

interface Row {
  key: string;
  id: number;
  author: string;
  isOp: boolean;
  ago: string;
  body: TextBlock[];
  points: number;
  depth: number;
  collapsed: boolean;
  hiddenCount: number;
  isUser: boolean;
}

export function StoryDetail({
  story,
  comments,
  userComments,
  dark,
  isStoryVoted,
  onVoteStory,
  isCommentVoted,
  onVoteComment,
  isCollapsed,
  onToggleCollapse,
  onPostComment,
  onBack,
}: Props) {
  const [draft, setDraft] = useState("");

  const storyPts = story.points + (isStoryVoted ? 1 : 0);
  const totalComments = story.commentCount + userComments.length;

  // Flatten the tree into render rows, honoring collapse state.
  const rows: Row[] = [];
  for (const u of userComments) {
    rows.push({
      key: `u${u.id}`,
      id: u.id,
      author: "you",
      isOp: false,
      ago: "just now",
      body: u.text,
      points: 1,
      depth: 0,
      collapsed: false,
      hiddenCount: 0,
      isUser: true,
    });
  }
  const walk = (nodes: Comment[], depth: number) => {
    for (const n of nodes) {
      const collapsed = isCollapsed(n.id);
      const voted = isCommentVoted(n.id);
      rows.push({
        key: `c${n.id}`,
        id: n.id,
        author: n.author,
        isOp: n.isOp,
        ago: n.ago,
        body: n.body,
        points: n.points + (voted ? 1 : 0),
        depth,
        collapsed,
        hiddenCount: countDescendants(n),
        isUser: false,
      });
      if (!collapsed) walk(n.kids, depth + 1);
    }
  };
  walk(comments, 0);

  const submit = () => {
    const t = draft.trim();
    if (!t) return;
    onPostComment(t);
    setDraft("");
  };

  return (
    <div className="detail">
      <button className="back-link" onClick={onBack}>
        ← All launches
      </button>

      <div className="detail-head">
        <button
          className={`vote-lg${isStoryVoted ? " vote-lg--voted" : ""}`}
          aria-pressed={isStoryVoted}
          aria-label={isStoryVoted ? "Undo upvote" : "Upvote"}
          onClick={onVoteStory}
        >
          <span className="vote-lg__arrow">▲</span>
          <span className="vote-lg__pts tnum">{storyPts}</span>
        </button>
        <div style={{ minWidth: 0 }}>
          <h1 className="detail-title">{story.name}</h1>
          {story.tagline && <div className="detail-tagline">{story.tagline}</div>}
          <div className="detail-meta">
            <Avatar name={story.author} size={21} dark={dark} />
            <span className="detail-meta__author">{story.author}</span>
            <span className="dot">·</span>
            <span>{story.ago}</span>
            {story.url && (
              <>
                <span className="dot">·</span>
                <a className="domain-pill" href={story.url} target="_blank" rel="noopener noreferrer">
                  {story.domain} ↗
                </a>
              </>
            )}
          </div>
        </div>
      </div>

      {story.hasNote && (
        <div className="maker">
          <div className="maker__label">FROM THE MAKER</div>
          <div className="maker__body">
            <TextBlocks blocks={story.note} />
          </div>
        </div>
      )}

      <div className="comments-head">
        <span className="comments-head__count tnum">{totalComments} comments</span>
        <span className="comments-head__rule" />
      </div>

      <div className="composer">
        <span className="composer__avatar" aria-hidden>
          Y
        </span>
        <div className="composer__field">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
            }}
            placeholder="Ask the maker something, or just say congrats…"
            aria-label="Write a comment"
          />
          <div className="composer__actions">
            <button className="btn-accent" onClick={submit}>
              Post comment
            </button>
          </div>
        </div>
      </div>

      {rows.length === 0 && (
        <p style={{ color: "var(--sub)", fontSize: 14 }}>No comments yet — be the first to say congrats.</p>
      )}

      {rows.map((r) => (
        <CommentRow
          key={r.key}
          row={r}
          dark={dark}
          voted={isCommentVoted(r.id)}
          onVote={r.isUser ? undefined : () => onVoteComment(r.id)}
          onToggle={r.isUser ? undefined : () => onToggleCollapse(r.id)}
        />
      ))}
    </div>
  );
}

function CommentRow({
  row,
  dark,
  voted,
  onVote,
  onToggle,
}: {
  row: Row;
  dark: boolean;
  voted: boolean;
  onVote?: () => void;
  onToggle?: () => void;
}) {
  const indent = row.depth * 26;
  const style: CSSProperties = {
    marginLeft: indent,
    borderLeft: row.depth > 0 ? "2px solid var(--line)" : "none",
    paddingLeft: row.depth > 0 ? 16 : 0,
  };
  const hiddenNote =
    row.hiddenCount > 0
      ? `collapsed — ${row.hiddenCount} ${row.hiddenCount === 1 ? "reply" : "replies"} hidden`
      : "collapsed";

  return (
    <div className="cmt" style={style}>
      <div className="cmt__row">
        <Avatar name={row.isUser ? "you" : row.author} size={25} dark={dark} />
        <div className="cmt__main">
          <div className="cmt__head">
            <span className="cmt__author">{row.author}</span>
            {row.isOp && <span className="cmt__maker">MAKER</span>}
            <span className="cmt__time">{row.ago}</span>
            <span className="cmt__spacer" />
            {onToggle && (
              <button className="cmt__toggle" onClick={onToggle} aria-label={row.collapsed ? "Expand" : "Collapse"}>
                {row.collapsed ? "[+]" : "[–]"}
              </button>
            )}
          </div>
          {row.collapsed ? (
            <div className="cmt__hidden">{hiddenNote}</div>
          ) : (
            <>
              <div className="cmt__body">
                <TextBlocks blocks={row.body} />
              </div>
              <div className="cmt__votewrap">
                <button
                  className={`cmt__vote${voted ? " cmt__vote--voted" : ""}`}
                  onClick={onVote}
                  disabled={!onVote}
                  aria-pressed={voted}
                  style={!onVote ? { cursor: "default" } : undefined}
                >
                  ▲{row.points > 0 ? ` ${row.points}` : ""}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
