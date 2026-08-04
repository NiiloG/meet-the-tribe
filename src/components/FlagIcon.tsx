export type FlagCode = "co" | "ke" | "gb" | "es";

const viewBoxes: Record<FlagCode, string> = {
  co: "0 0 30 20",
  ke: "0 0 30 20",
  gb: "0 0 60 30",
  es: "0 0 30 20",
};

function FlagPaths({ code }: { code: FlagCode }) {
  switch (code) {
    case "co":
      return (
        <>
          <rect width="30" height="20" fill="#FCD116" />
          <rect y="10" width="30" height="5" fill="#003893" />
          <rect y="15" width="30" height="5" fill="#CE1126" />
        </>
      );
    case "ke":
      return (
        <>
          <rect width="30" height="20" fill="#ffffff" />
          <rect width="30" height="6" fill="#000000" />
          <rect y="7" width="30" height="6" fill="#BB0000" />
          <rect y="14" width="30" height="6" fill="#006600" />
          <ellipse cx="15" cy="10" rx="3.4" ry="5.4" fill="#ffffff" />
          <ellipse cx="15" cy="10" rx="2" ry="4" fill="#BB0000" />
          <rect x="14.4" y="2.5" width="1.2" height="15" fill="#ffffff" />
        </>
      );
    case "gb":
      return (
        <>
          <rect width="60" height="30" fill="#012169" />
          <g stroke="#ffffff" strokeWidth="6">
            <path d="M0 0 L60 30 M60 0 L0 30" />
          </g>
          <g stroke="#C8102E" strokeWidth="3">
            <path d="M0 0 L60 30 M60 0 L0 30" />
          </g>
          <rect x="25" width="10" height="30" fill="#ffffff" />
          <rect y="10" width="60" height="10" fill="#ffffff" />
          <rect x="27" width="6" height="30" fill="#C8102E" />
          <rect y="12" width="60" height="6" fill="#C8102E" />
        </>
      );
    case "es":
      return (
        <>
          <rect width="30" height="20" fill="#AA151B" />
          <rect y="5" width="30" height="10" fill="#F1BF00" />
        </>
      );
  }
}

interface Props {
  code: FlagCode;
  className?: string;
  style?: React.CSSProperties;
}

export default function FlagIcon({ code, className, style }: Props) {
  return (
    <svg
      viewBox={viewBoxes[code]}
      preserveAspectRatio="none"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <FlagPaths code={code} />
    </svg>
  );
}
