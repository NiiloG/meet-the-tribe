interface Props {
  className?: string;
  style?: React.CSSProperties;
}

export default function HutIcon({ className, style }: Props) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M50 15 L81 53 H19 Z" />
        <path d="M50 15 L50 53 M50 15 L34 53 M50 15 L66 53 M50 15 L24 53 M50 15 L76 53" />
        <path d="M27 53 V85 H73 V53" />
        <path d="M44 85 V70 A6 6 0 0 1 56 70 V85" />
      </g>
    </svg>
  );
}
