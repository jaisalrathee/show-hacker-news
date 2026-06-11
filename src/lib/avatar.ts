// Per-username avatar colors. Hash + oklch formulas are taken verbatim
// from the design handoff so colors match the prototype exactly.

/** h = 7; for each char: h = (h*31 + charCode) % 360 */
export function hueOf(name: string): number {
  let h = 7;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) % 360;
  }
  return h;
}

export interface AvatarColors {
  bg: string;
  fg: string;
}

export function avatarColors(name: string, dark: boolean): AvatarColors {
  const h = hueOf(name);
  return dark
    ? { bg: `oklch(0.33 0.06 ${h})`, fg: `oklch(0.85 0.1 ${h})` }
    : { bg: `oklch(0.92 0.05 ${h})`, fg: `oklch(0.45 0.12 ${h})` };
}

export function initial(name: string): string {
  return (name.trim()[0] || "?").toUpperCase();
}
