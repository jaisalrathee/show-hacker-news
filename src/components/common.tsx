import { useState } from "react";
import { avatarColors, initial } from "../lib/avatar";
import type { TextBlock } from "../lib/format";

/** The "Y" brand mark. */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <div
      className="logo"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        fontSize: Math.round(size * 0.53),
      }}
      aria-hidden
    >
      Y
    </div>
  );
}

/** Username avatar with hashed-hue colors. */
export function Avatar({ name, size, dark }: { name: string; size: number; dark: boolean }) {
  const c = avatarColors(name, dark);
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, background: c.bg, color: c.fg, fontSize: Math.round(size * 0.42) }}
      aria-hidden
    >
      {initial(name)}
    </span>
  );
}

/** Small circular favicon pulled from Google's public favicon CDN. Falls back to nothing on error. */
export function Favicon({ domain, size = 16 }: { domain: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (!domain || failed) return null;
  const src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${size * 2}`;
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      width={size}
      height={size}
      onError={() => setFailed(true)}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        objectFit: "cover",
        flexShrink: 0,
        display: "inline-block",
        verticalAlign: "middle",
      }}
    />
  );
}

/** Render parsed HN text blocks as safe React (links open in a new tab). */
export function TextBlocks({ blocks }: { blocks: TextBlock[] }) {
  return (
    <>
      {blocks.map((b, i) => (
        <p key={i}>
          {b.parts.map((part, j) =>
            part.href ? (
              <a key={j} href={part.href} target="_blank" rel="noopener noreferrer nofollow">
                {part.text}
              </a>
            ) : (
              <span key={j}>{part.text}</span>
            )
          )}
        </p>
      ))}
    </>
  );
}
