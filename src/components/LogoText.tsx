interface Props {
  style?: React.CSSProperties;
}

export default function LogoText({ style }: Props) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.08em",
        letterSpacing: "-0.025em",
        lineHeight: 1,
        ...style,
      }}
    >
      <span>Meet</span>
      <span
        style={{
          fontFamily: "var(--font-caveat), cursive",
          fontWeight: 400,
          fontStyle: "normal",
          fontSize: "0.72em",
          color: "#BE5A38",
          lineHeight: 1,
          letterSpacing: "0.01em",
          position: "relative",
          top: 4,
          left: 3,
        }}
      >
        the
      </span>
      <span>Tribe</span>
    </span>
  );
}
