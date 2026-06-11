import type { Story } from "../lib/hn";
import { Favicon } from "./common";
import { LinkPreview } from "./LinkPreview";

interface Props {
  stories: Story[];
  isVoted: (id: number) => boolean;
  onVote: (id: number) => void;
  onOpen: (id: number) => void;
}

export function TerminalHome({ stories, isVoted, onVote, onOpen }: Props) {
  return (
    <div className="terminal">
      <div className="term-window">
        <div className="term-titlebar">
          <span className="term-dot" />
          <span className="term-dot" />
          <span className="term-dot" />
          <span className="term-titlebar__title">show-hn — {stories.length} launches</span>
          <span className="term-titlebar__spacer" />
        </div>
        <div className="term-body">
          <div className="term-prompt">
            <span className="term-prompt__sigil">$</span> hn ls show --today --sort=points
          </div>
          <div className="term-colhead">
            <span className="term-col-pts">PTS</span>
            <span className="term-col-vote" />
            <span className="term-col-title">TITLE</span>
            <span className="term-src">SRC</span>
            <span className="term-col-cmt">CMT</span>
          </div>

          {stories.map((s) => {
            const voted = isVoted(s.id);
            const pts = s.points + (voted ? 1 : 0);
            return (
              <div className="term-row" key={s.id}>
                <span className="term-pts tnum">{pts}</span>
                <button
                  className={`term-vote${voted ? " term-vote--voted" : ""}`}
                  title={voted ? "Undo upvote" : "Upvote"}
                  aria-pressed={voted}
                  aria-label={`Upvote ${s.name}`}
                  onClick={() => onVote(s.id)}
                >
                  ▲
                </button>
                <LinkPreview url={s.url}>
                  <button className="term-title" onClick={() => onOpen(s.id)} title={s.fullTitle}>
                    <Favicon domain={s.domain} size={12} />
                    <span className="term-title__name">{s.name}</span>
                    {s.tagline && <span className="term-title__tag"> — {s.tagline}</span>}
                  </button>
                </LinkPreview>
                <span className="term-src">{s.domain}</span>
                <button className="term-cmt tnum" onClick={() => onOpen(s.id)}>
                  [{s.commentCount}]
                </button>
              </div>
            );
          })}

          <div className="term-tail">
            <span className="term-prompt__sigil">$</span>
            <span className="term-cursor" aria-hidden />
          </div>
        </div>
      </div>
      <div className="term-hint">tip: hn submit &lt;url&gt; to launch yours</div>
    </div>
  );
}
