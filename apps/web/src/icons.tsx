import type { CSSProperties } from "react";
const paths: Record<string, React.ReactNode> = {
  arena: (
    <>
      <path d="M4 19 12 3l8 16-8-4z" />
      <path d="m8 13 4-7 4 7M4 19l8-4 8 4" />
    </>
  ),
  team: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5" />
    </>
  ),
  book: (
    <>
      <path d="M3 5c4-2 7-1 9 1 2-2 5-3 9-1v14c-4-2-7-1-9 1-2-2-5-3-9-1zM12 6v14" />
    </>
  ),
  studio: (
    <>
      <path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10" />
    </>
  ),
  camera: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2" />
      <path d="m16 10 5-3v10l-5-3z" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="m10 3 4 0 1 3 3 1 3 2-1 4 1 3-3 3-3-1-2 3-4-1-1-3-3-1-2-3 2-3 1-3 3-1z" />
    </>
  ),
  bolt: <path d="M13 2 4 14h7l-1 8 10-13h-7z" />,
  leaf: (
    <>
      <path d="M20 3C8 3 3 8 5 15c3 6 14 4 15-12zM3 21 15 9" />
    </>
  ),
  water: <path d="M12 2c-2 4-8 10-8 14a8 8 0 0 0 16 0c0-4-6-10-8-14z" />,
  gem: (
    <>
      <path d="m12 2 9 8-9 12L3 10zM3 10h18M8 10l4 12 4-12-4-8z" />
    </>
  ),
  shield: (
    <>
      <path d="m12 2 9 4v7c0 5-5 8-9 9-4-1-9-4-9-9V6z" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  swords: (
    <>
      <path d="m3 3 3 1 13 13m-4 2 5-5M21 3l-3 1L5 17m4 2-5-5M3 21l3-3m15 3-3-3" />
    </>
  ),
  chevron: <path d="m9 5 7 7-7 7" />,
  down: <path d="m6 9 6 6 6-6" />,
  volume: (
    <>
      <path d="M3 9h4l5-4v14l-5-4H3zM16 8a5 5 0 0 1 0 8m2-11a9 9 0 0 1 0 14" />
    </>
  ),
  expand: <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" />,
  rotate: (
    <>
      <path d="M20 7v5h-5M4 17v-5h5" />
      <path d="M5 9a8 8 0 0 1 14-2l1 5M4 12l1 5a8 8 0 0 0 14-2" />
    </>
  ),
  spark: (
    <>
      <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18z" />
    </>
  ),
  check: <path d="m4 12 5 5L20 6" />,
};
export function Icon({
  name,
  size = 20,
  style,
}: {
  name: string;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
    >
      {paths[name] ?? paths.spark}
    </svg>
  );
}
