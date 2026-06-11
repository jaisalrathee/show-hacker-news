import { Logo } from "./common";

export type Concept = "classic" | "terminal";

interface HeaderProps {
  concept: Concept;
  onConcept: (c: Concept) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

export function Header({ concept, onConcept, theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="hdr">
      <Logo size={36} />
      <div className="hdr__wordmark">
        <div className="hdr__title">Show HN</div>
        <div className="hdr__sub">Things people made</div>
      </div>

      <nav className="nav" aria-label="Sections">
        <button className="pill pill--active" aria-current="page">
          Today
        </button>
        <button className="pill" title="Coming soon">
          Past launches
        </button>
        <button className="pill" title="Coming soon">
          Leaderboard
        </button>
      </nav>

      <div className="hdr__right">
        <div className="seg" role="tablist" aria-label="Layout">
          <button
            role="tab"
            aria-selected={concept === "classic"}
            className={`seg__btn${concept === "classic" ? " seg__btn--active" : ""}`}
            onClick={() => onConcept("classic")}
          >
            <span className="seg__icon" aria-hidden>
              ☰
            </span>
            Classic
          </button>
          <button
            role="tab"
            aria-selected={concept === "terminal"}
            className={`seg__btn${concept === "terminal" ? " seg__btn--active" : ""}`}
            onClick={() => onConcept("terminal")}
          >
            <span className="seg__icon" aria-hidden>
              {">_"}
            </span>
            Terminal
          </button>
        </div>

        <button
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>

        <a
          className="btn-accent"
          href="https://news.ycombinator.com/submit"
          target="_blank"
          rel="noopener noreferrer"
          style={{ textDecoration: "none", display: "inline-block" }}
        >
          Submit a launch
        </a>
      </div>
    </header>
  );
}
