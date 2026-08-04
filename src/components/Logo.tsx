import HutIcon from "./HutIcon";
import LogoText from "./LogoText";

interface Props {
  style?: React.CSSProperties;
}

// Single source of truth for the logo.
// Callers set fontSize + color + fontWeight via style — everything scales from there.
// "the" is always terracotta regardless of context (hardcoded in LogoText).
export default function Logo({ style }: Props) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        ...style,
      }}
    >
      <HutIcon
        style={{
          width: "1.75em",
          height: "1.75em",
          color: "currentColor",
          flexShrink: 0,
          transform: "translateY(-3px)",
        }}
      />
      <LogoText />
    </span>
  );
}
