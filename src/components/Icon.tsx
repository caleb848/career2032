// Authored line icons: one 1.75px stroke on a 20px grid.
const PATHS = {
  arrow: 'M4 10h11M11 5.5 15.5 10 11 14.5',
  search: 'M8.75 14.5a5.75 5.75 0 1 0 0-11.5 5.75 5.75 0 0 0 0 11.5ZM13 13l3.5 3.5',
  link: 'M8.5 11.5a3 3 0 0 0 4.24 0l2.5-2.5a3 3 0 0 0-4.24-4.24l-.75.75M11.5 8.5a3 3 0 0 0-4.24 0l-2.5 2.5a3 3 0 0 0 4.24 4.24l.75-.75',
  download: 'M10 3.5v9M6 8.75 10 12.75l4-4M4 16h12',
  print: 'M6 7V3.5h8V7M6 13.5H4.5A1.5 1.5 0 0 1 3 12V8.5A1.5 1.5 0 0 1 4.5 7h11A1.5 1.5 0 0 1 17 8.5V12a1.5 1.5 0 0 1-1.5 1.5H14M6 11h8v5.5H6z',
  share: 'M14.5 6.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5.5 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM14.5 17.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM7.3 11l5.4 3M12.7 6 7.3 9',
  chevron: 'M5.5 8 10 12.5 14.5 8',
  check: 'M4.5 10.5 8.25 14 15.5 6',
  external: 'M11.5 4H16v4.5M16 4l-7 7M14 11.5V16H4V6h4.5',
  compare: 'M6 4v12M14 4v12M3.5 7.5 6 5l2.5 2.5M11.5 12.5 14 15l2.5-2.5',
  close: 'M5.5 5.5l9 9M14.5 5.5l-9 9',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`glyph ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
