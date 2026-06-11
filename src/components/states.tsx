interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="center-state">
      <div className="center-state__title">Something went sideways</div>
      <p style={{ margin: "0 auto 18px", maxWidth: 420, lineHeight: 1.5 }}>{message}</p>
      {onRetry && (
        <button className="btn-accent" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="center-state">
      <div className="center-state__title">Nothing here yet</div>
      <p style={{ margin: 0, lineHeight: 1.5 }}>{message}</p>
    </div>
  );
}

export function Loading({ label = "Loading launches…" }: { label?: string }) {
  return (
    <div className="center-state" role="status" aria-live="polite">
      <div className="spinner" aria-hidden />
      <p style={{ margin: 0 }}>{label}</p>
    </div>
  );
}

/** Skeleton rows that echo the Classic list layout while data loads. */
export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="story-list" aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div className="story-row" key={i} style={{ alignItems: "flex-start" }}>
          <div className="skeleton" style={{ width: 16, height: 13, marginTop: 7 }} />
          <div className="skeleton" style={{ width: 30, height: 30, marginTop: 2, borderRadius: 8 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="skeleton" style={{ width: `${55 + ((i * 7) % 35)}%`, height: 15 }} />
            <div className="skeleton" style={{ width: 180, height: 12, marginTop: 9 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
