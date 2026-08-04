"use client";

import { useState, useCallback } from "react";

export interface DateRange { start: Date | null; end: Date | null; }
export interface BlockedRange { start: Date; end: Date; }

interface Props {
  value: DateRange;
  onChange: (r: DateRange) => void;
  blockedRanges?: BlockedRange[];
  lang?: "en" | "es";
}

const DAYS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAYS_ES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth()    === b.getMonth()    &&
    a.getDate()     === b.getDate()
  );
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function buildGrid(year: number, month: number): (Date | null)[][] {
  const first  = new Date(year, month, 1);
  const last   = new Date(year, month + 1, 0);
  const offset = (first.getDay() + 6) % 7; // Mon = 0
  const grid: (Date | null)[][] = [];
  let row: (Date | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= last.getDate(); d++) {
    row.push(new Date(year, month, d));
    if (row.length === 7) { grid.push(row); row = []; }
  }
  if (row.length > 0) {
    while (row.length < 7) row.push(null);
    grid.push(row);
  }
  return grid;
}

function monthLabel(year: number, month: number, lang: "en" | "es") {
  return new Date(year, month, 1).toLocaleDateString(
    lang === "es" ? "es-ES" : "en-GB",
    { month: "long", year: "numeric" }
  );
}

export default function DateRangePicker({
  value,
  onChange,
  blockedRanges = [],
  lang = "en",
}: Props) {
  const today = startOfDay(new Date());

  const [viewYear,  setViewYear]  = useState(() => (value.start ?? today).getFullYear());
  const [viewMonth, setViewMonth] = useState(() => (value.start ?? today).getMonth());
  const [hover,     setHover]     = useState<Date | null>(null);
  const [phase,     setPhase]     = useState<"start" | "end">("start");

  const isBlocked = useCallback(
    (day: Date) => {
      const d = startOfDay(day);
      return blockedRanges.some(
        (r) => d >= startOfDay(r.start) && d <= startOfDay(r.end)
      );
    },
    [blockedRanges]
  );

  const isPast = (day: Date) => startOfDay(day) < today;

  function handleClick(day: Date) {
    if (isBlocked(day) || isPast(day)) return;
    if (phase === "start" || !value.start) {
      onChange({ start: day, end: null });
      setPhase("end");
    } else {
      let s = value.start;
      let e = day;
      if (e < s) [s, e] = [e, s];
      onChange({ start: s, end: e });
      setPhase("start");
    }
  }

  function inRange(day: Date): boolean {
    const d  = startOfDay(day);
    const s  = value.start ? startOfDay(value.start) : null;
    const rawEnd = value.end ?? (phase === "end" && hover ? hover : null);
    const e  = rawEnd ? startOfDay(rawEnd) : null;
    if (!s || !e) return false;
    const lo = s < e ? s : e;
    const hi = s < e ? e : s;
    return d > lo && d < hi;
  }

  function isEndpoint(day: Date): boolean {
    if (value.start && sameDay(day, value.start)) return true;
    if (value.end   && sameDay(day, value.end))   return true;
    return false;
  }

  function prevMonth() {
    if (viewMonth === 0) { setViewYear((y) => y - 1); setViewMonth(11); }
    else setViewMonth((m) => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewYear((y) => y + 1); setViewMonth(0); }
    else setViewMonth((m) => m + 1);
  }

  const grid    = buildGrid(viewYear, viewMonth);
  const dayLbls = lang === "es" ? DAYS_ES : DAYS_EN;
  const hint    = lang === "es"
    ? (phase === "start" ? "Elige la llegada" : "Elige la salida")
    : (phase === "start" ? "Pick arrival"     : "Pick departure");

  return (
    <div style={{ background: "#fff", border: "1px solid #D8CDB8", borderRadius: 14, padding: 16, userSelect: "none" }}>
      {/* Month nav */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button
          type="button"
          onClick={prevMonth}
          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#5C564D", padding: "2px 8px", lineHeight: 1 }}
        >
          ‹
        </button>
        <span style={{ fontSize: 13, fontWeight: 600, color: "#2A2723", textTransform: "capitalize" }}>
          {monthLabel(viewYear, viewMonth, lang)}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#5C564D", padding: "2px 8px", lineHeight: 1 }}
        >
          ›
        </button>
      </div>

      {/* Day headers */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 4 }}>
        {dayLbls.map((d) => (
          <div
            key={d}
            style={{ textAlign: "center", fontSize: 10, fontWeight: 600, color: "#8C8475", letterSpacing: ".06em", padding: "2px 0" }}
          >
            {d}
          </div>
        ))}
      </div>

      {/* Day grid */}
      {grid.map((row, ri) => (
        <div key={ri} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
          {row.map((day, ci) => {
            if (!day) return <div key={ci} />;

            const blocked  = isBlocked(day);
            const past     = isPast(day);
            const endpoint = isEndpoint(day);
            const inRng    = inRange(day);
            const isToday  = sameDay(day, today);
            const disabled = blocked || past;

            let bg    = "transparent";
            let color = "#2A2723";
            let strike = false;

            if (endpoint)     { bg = "#BE5A38"; color = "#fff"; }
            else if (inRng)   { bg = "#F4EFE6"; }
            else if (blocked) { bg = "#F0EAE0"; color = "#B8B0A6"; strike = true; }
            else if (past)    { color = "#C8BFB0"; }

            return (
              <div
                key={ci}
                onClick={() => handleClick(day)}
                onMouseEnter={() => { if (!disabled && phase === "end") setHover(day); }}
                onMouseLeave={() => setHover(null)}
                style={{
                  textAlign: "center",
                  padding: "7px 0",
                  borderRadius: 7,
                  fontSize: 12.5,
                  fontWeight: endpoint ? 700 : 400,
                  cursor: disabled ? "default" : "pointer",
                  background: bg,
                  color,
                  border: isToday && !endpoint ? "1.5px solid #D8CDB8" : "1.5px solid transparent",
                  textDecoration: strike ? "line-through" : "none",
                  opacity: past && !blocked ? 0.4 : 1,
                  transition: "background 0.1s",
                }}
              >
                {day.getDate()}
              </div>
            );
          })}
        </div>
      ))}

      {/* Status line */}
      <div style={{ marginTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <span style={{ fontSize: 11, color: "#8C8475", fontStyle: "italic" }}>{hint}</span>
        {value.start && value.end && (
          <button
            type="button"
            onClick={() => { onChange({ start: null, end: null }); setPhase("start"); }}
            style={{ fontSize: 11, color: "#BE5A38", background: "none", border: "none", cursor: "pointer", padding: 0, fontFamily: "inherit" }}
          >
            {lang === "es" ? "Limpiar" : "Clear"}
          </button>
        )}
        {blockedRanges.length > 0 && (
          <span style={{ fontSize: 10.5, color: "#8C8475", display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ display: "inline-block", width: 9, height: 9, background: "#F0EAE0", border: "1px solid #D8CDB8", borderRadius: 2 }} />
            {lang === "es" ? "No disponible" : "Unavailable"}
          </span>
        )}
      </div>
    </div>
  );
}
