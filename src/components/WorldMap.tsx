"use client";

import Link from "next/link";

export interface WorldPin {
  id: string;
  lat: number;
  lon: number;
  label: string;
  href: string;
  accentColor: string;
}

const R2D = Math.PI / 180;
// Orthographic projection centered at λ₀=-20°, φ₀=10° (shows Americas left, Africa right)
const λ0 = -20 * R2D;
const φ0 = 10 * R2D;
const cosφ0 = Math.cos(φ0);
const sinφ0 = Math.sin(φ0);

function project(lat: number, lon: number, r: number, cx: number, cy: number) {
  const φ = lat * R2D;
  const λ = lon * R2D;
  const dλ = λ - λ0;
  const cosφ = Math.cos(φ);
  const sinφ = Math.sin(φ);
  const cosΔ = Math.cos(dλ);
  const c = sinφ0 * sinφ + cosφ0 * cosφ * cosΔ;
  return {
    x: cx + r * cosφ * Math.sin(dλ),
    y: cy - r * (cosφ0 * sinφ - sinφ0 * cosφ * cosΔ),
    visible: c > -0.1,
  };
}

function gridPath(type: "lat" | "lon", value: number, r: number, cx: number, cy: number, steps = 90) {
  let d = "";
  let inSeg = false;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 360 - 180;
    const { x, y, visible } = type === "lat"
      ? project(value, t, r, cx, cy)
      : project(t, value, r, cx, cy);
    if (visible) {
      d += inSeg ? ` L${x.toFixed(1)},${y.toFixed(1)}` : ` M${x.toFixed(1)},${y.toFixed(1)}`;
      inSeg = true;
    } else {
      inSeg = false;
    }
  }
  return d.trim();
}

export default function WorldMap({ pins, size = 260 }: { pins: WorldPin[]; size?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.44;

  const latLines = [-60, -30, 0, 30, 60].map((lat) => ({ lat, d: gridPath("lat", lat, r, cx, cy) }));
  const lonLines = [-120, -60, 0, 60, 120].map((lon) => ({ lon, d: gridPath("lon", lon, r, cx, cy) }));

  const projectedPins = pins.map((pin) => {
    const p = project(pin.lat, pin.lon, r, cx, cy);
    return { ...pin, px: p.x, py: p.y, vis: p.visible };
  });

  return (
    <div style={{
      width: size, height: size,
      borderRadius: "50%",
      overflow: "hidden",
      background: "radial-gradient(ellipse at 38% 38%, #0f3020, #0a1e14 70%)",
      position: "relative",
      flexShrink: 0,
      boxShadow: "0 0 48px rgba(0,0,0,.55), 0 0 0 1.5px rgba(244,239,230,.14)",
    }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: "absolute", inset: 0 }}>
        {/* Globe edge */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(244,239,230,.09)" strokeWidth="0.8" />

        {/* Latitude grid */}
        {latLines.map(({ lat, d }) => d && (
          <path key={`lat${lat}`} d={d} fill="none"
            stroke={lat === 0 ? "rgba(244,239,230,.14)" : "rgba(244,239,230,.055)"}
            strokeWidth={lat === 0 ? "0.7" : "0.5"} />
        ))}

        {/* Longitude grid */}
        {lonLines.map(({ lon, d }) => d && (
          <path key={`lon${lon}`} d={d} fill="none" stroke="rgba(244,239,230,.055)" strokeWidth="0.5" />
        ))}

        {/* Pin glow + dot */}
        {projectedPins.filter((p) => p.vis).map((pin) => (
          <g key={pin.id}>
            <circle cx={pin.px} cy={pin.py} r={11} fill={pin.accentColor} opacity={0.12} />
            <circle cx={pin.px} cy={pin.py} r={5.5} fill={pin.accentColor} opacity={0.85} />
            <circle cx={pin.px} cy={pin.py} r={2.5} fill="rgba(255,255,255,.9)" />
          </g>
        ))}
      </svg>

      {/* Clickable labels */}
      {projectedPins.filter((p) => p.vis).map((pin) => (
        <Link
          key={pin.id}
          href={pin.href}
          style={{
            position: "absolute",
            left: pin.px,
            top: pin.py + 12,
            transform: "translateX(-50%)",
            fontFamily: "var(--font-mono)",
            fontSize: 8,
            letterSpacing: ".13em",
            textTransform: "uppercase",
            color: pin.accentColor,
            textDecoration: "none",
            textShadow: "0 1px 6px rgba(0,0,0,.9)",
            whiteSpace: "nowrap",
            fontWeight: 600,
            pointerEvents: "auto",
          }}
        >
          {pin.label}
        </Link>
      ))}

      {/* Subtle shine overlay */}
      <div style={{
        position: "absolute", inset: 0, borderRadius: "50%", pointerEvents: "none",
        background: "radial-gradient(ellipse at 32% 28%, rgba(255,255,255,.04) 0%, transparent 58%)",
      }} />
    </div>
  );
}
