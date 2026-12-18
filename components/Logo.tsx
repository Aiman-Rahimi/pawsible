export function PawMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#ffd84d" />
      <g fill="#0f3d2e">
        <ellipse cx="10" cy="12.5" rx="2.6" ry="3.3" transform="rotate(-18 10 12.5)" />
        <ellipse cx="14.6" cy="8.8" rx="2.5" ry="3.2" />
        <ellipse cx="19.8" cy="9.4" rx="2.5" ry="3.2" transform="rotate(10 19.8 9.4)" />
        <ellipse cx="23.6" cy="14" rx="2.4" ry="3.1" transform="rotate(26 23.6 14)" />
        <path d="M16.6 14.6c-3.6 0-7.2 4.6-7.2 7.8 0 2.4 1.9 3.6 3.8 3.6 1.6 0 2.4-.8 3.4-.8s1.9.8 3.5.8c1.9 0 3.7-1.2 3.7-3.6 0-3.2-3.6-7.8-7.2-7.8z" />
      </g>
    </svg>
  );
}

export default function Logo() {
  return (
    <>
      <PawMark />
      <span>pawsible</span>
    </>
  );
}
