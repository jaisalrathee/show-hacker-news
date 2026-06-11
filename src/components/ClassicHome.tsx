import type { Story } from "../lib/hn";
import { Favicon } from "./common";
import { LinkPreview } from "./LinkPreview";

interface Props {
  stories: Story[];
  isVoted: (id: number) => boolean;
  onVote: (id: number) => void;
  onOpen: (id: number) => void;
}

export function ClassicHome({ stories, isVoted, onVote, onOpen }: Props) {
  return (
    <div className="story-list">
      {stories.map((s) => {
        const voted = isVoted(s.id);
        const pts = s.points + (voted ? 1 : 0);
        return (
          <article className="story-row" key={s.id}>
            <div className="story-row__rank tnum">{s.rank}</div>
            <button
              className={`vote${voted ? " vote--voted" : ""}`}
              title={voted ? "Undo upvote" : "Upvote"}
              aria-pressed={voted}
              aria-label={`Upvote ${s.name}`}
              onClick={() => onVote(s.id)}
            >
              ▲
            </button>
            <div className="story-row__body">
              <div className="story-titleline">
                <LinkPreview url={s.url}>
                  <button className="story-title" onClick={() => onOpen(s.id)}>
                    <Favicon domain={s.domain} size={14} />
                    {s.fullTitle}
                  </button>
                </LinkPreview>
                <span className="chip">{s.domain}</span>
              </div>
              <div className="story-meta">
                <span className={`story-meta__pts tnum${voted ? " story-meta__pts--voted" : ""}`}>
                  {pts} points
                </span>
                <span className="dot">·</span>
                <span>by {s.author}</span>
                <span className="dot">·</span>
                <span>{s.ago}</span>
                <span className="dot">·</span>
                <button className="cmt-link" onClick={() => onOpen(s.id)}>
                  {s.commentCount} comments
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
