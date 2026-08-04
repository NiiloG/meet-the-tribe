"use client";

import { useLocale } from "@/context/LocaleContext";
import FlagIcon from "./FlagIcon";

interface Props {
  dark?: boolean;
}

export default function LanguageSwitcher({ dark = false }: Props) {
  const { locale, setLocale } = useLocale();

  const activeRing = dark ? "0 0 0 2px #2A2723" : "0 0 0 2px #F4EFE6";
  const inactiveRing = dark
    ? "0 0 0 1px rgba(0,0,0,.18)"
    : "0 0 0 1px rgba(244,239,230,.4)";

  const btn = (
    code: "en" | "es",
    flag: "gb" | "es",
    vbW: number,
    vbH: number,
    label: string
  ) => {
    const active = locale === code;
    return (
      <button
        key={code}
        onClick={() => setLocale(code)}
        title={label}
        style={{
          width: 30,
          height: 20,
          padding: 0,
          border: "none",
          background: "none",
          cursor: "pointer",
          borderRadius: 3,
          overflow: "hidden",
          display: "block",
          flex: "none",
          opacity: active ? 1 : 0.5,
          boxShadow: active ? activeRing : inactiveRing,
          transition: "opacity .2s, box-shadow .2s",
        }}
      >
        <FlagIcon
          code={flag}
          style={{ width: "100%", height: "100%", display: "block" }}
        />
        <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>
          {label}
        </span>
      </button>
    );
  };

  return (
    <div style={{ display: "flex", gap: 9, alignItems: "center" }}>
      {btn("en", "gb", 60, 30, "English")}
      {btn("es", "es", 30, 20, "Español")}
    </div>
  );
}
