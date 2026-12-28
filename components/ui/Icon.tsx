// The six glyphs the design system uses: 16px grid, 1.75 stroke, drawn in currentColor.
const paths = {
  arrow: <path d="M3 8h10M9.5 4.5 13 8l-3.5 3.5" />,
  seal: (
    <>
      <path d="M8 1.75 9.6 3l2-.15.6 1.9L13.9 6l-.6 2 .6 2-1.7 1.25-.6 1.9-2-.15L8 14.25 6.4 13l-2 .15-.6-1.9L2.1 10l.6-2-.6-2 1.7-1.25.6-1.9 2 .15z" />
      <path d="m5.75 8.1 1.55 1.55 3-3.1" />
    </>
  ),
  alert: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.75v3.75M8 11.1v.01" />
    </>
  ),
  check: <path d="m3.5 8.5 3 3 6-7" />,
  plus: <path d="M8 3.25v9.5M3.25 8h9.5" />,
  chevron: <path d="m4 6 4 4 4-4" />,
};

export type IconName = keyof typeof paths;

export default function Icon({ name, className = "size-4" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`shrink-0 fill-none stroke-current ${className}`}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
