interface Props {
  slot: string;
  meta: string;
  name: string;
  desc: string;
}

export default function PhotoCard({ slot, meta, name, desc }: Props) {
  return (
    <div
      style={{
        background: "#FCFAF4",
        border: "1px solid #E7DEcc",
        borderRadius: 10,
        padding: 22,
      }}
    >
      <div
        style={{
          aspectRatio: "16/10",
          borderRadius: 7,
          margin: "-2px 0 16px",
          background:
            "repeating-linear-gradient(135deg,#E2D9C7 0 11px,#EFE8DA 11px 22px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          letterSpacing: ".06em",
          color: "#A89F8D",
        }}
      >
        {slot}
      </div>
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 10.5,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "#2F6B4A",
          marginBottom: 9,
        }}
      >
        {meta}
      </div>
      <div
        style={{
          fontWeight: 600,
          fontSize: 17.5,
          marginBottom: 7,
          letterSpacing: "-0.01em",
        }}
      >
        {name}
      </div>
      <div
        style={{
          fontSize: 14,
          lineHeight: 1.6,
          color: "#6B6457",
        }}
      >
        {desc}
      </div>
    </div>
  );
}
