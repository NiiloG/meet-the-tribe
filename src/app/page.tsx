"use client";

import { useState, useRef, useEffect, useLayoutEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale } from "@/context/LocaleContext";
import Logo from "@/components/Logo";
import FlagIcon, { FlagCode } from "@/components/FlagIcon";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import WorldMap, { type WorldPin } from "@/components/WorldMap";
import { useIsMobile } from "@/lib/useIsMobile";
import { createClient } from "@/lib/supabase/browser";
import type { CommunityRow } from "@/lib/communityTypes";
import type { GlobePin } from "@/components/Globe";

const Globe = dynamic(() => import("@/components/Globe"), { ssr: false });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

// Tribal SVG overlays — kept in code, combined with DB card_bg gradient
const JUNGLE_SVG =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cpath d='M20 60 Q60 10 100 60 Q60 110 20 60Z' fill='%2356BE8C' fill-opacity='0.09'/%3E%3Cpath d='M60 20 Q110 60 60 100 Q10 60 60 20Z' fill='%232F6B4A' fill-opacity='0.06'/%3E%3Cpath d='M0 20 Q20 0 40 20 Q20 40 0 20Z' fill='%2386D4A8' fill-opacity='0.07'/%3E%3Cpath d='M80 80 Q100 60 120 80 Q100 100 80 80Z' fill='%231A4A32' fill-opacity='0.07'/%3E%3C/svg%3E") repeat`;

const MAASAI_SVG =
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='70' height='70'%3E%3Cpolygon points='35,5 65,35 35,65 5,35' fill='none' stroke='%23C8943C' stroke-opacity='0.15' stroke-width='1.5'/%3E%3Cpolygon points='35,20 50,35 35,50 20,35' fill='%23C8943C' fill-opacity='0.07'/%3E%3Cpolygon points='35,0 70,35 35,70 0,35' fill='none' stroke='%238B6020' stroke-opacity='0.08' stroke-width='0.8'/%3E%3C/svg%3E") repeat`;

const TRIBAL_SVG: Record<string, string> = { amazonia: JUNGLE_SVG, kenya: MAASAI_SVG };

function resolveMedia(path: string | null): string | null {
  if (!path) return null;
  if (path.startsWith("/") || path.startsWith("http")) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/gallery/${path}`;
}

export default function HomePage() {
  const { t, locale } = useLocale();
  const isMobile = useIsMobile();
  const [locs,       setLocs]       = useState<CommunityRow[]>([]);
  const [hovered,    setHovered]    = useState<string | null>(null);
  const [globeFaded, setGlobeFaded] = useState(false);
  const [hoveredPin, setHoveredPin] = useState<string | null>(null);
  const fadeTimer     = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoRefs     = useRef<Record<string, HTMLVideoElement | null>>({});
  const cardEls       = useRef<Record<string, HTMLAnchorElement | null>>({});
  const irisCenters   = useRef<Record<string, { x: number; y: number }>>({});
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    createClient()
      .from("communities")
      .select("*")
      .eq("visible", true)
      .order("display_order")
      .then(({ data }) => setLocs((data as CommunityRow[]) ?? []));
  }, []);

  useEffect(() => {
    Object.values(videoRefs.current).forEach((v) => { if (v) { v.pause(); v.currentTime = 0; } });
    if (hovered) {
      const v = videoRefs.current[hovered];
      if (v) v.play().catch(() => {});
    }
  }, [hovered]);

  // Iris origin = where that community's pin sits on the globe once it locks
  // front-centre. Hovering a card spins the globe so the pin faces the viewer,
  // so the reveal opens out of the pin itself — that's what sells it as zooming
  // into the location rather than a panel sliding in from the card.
  // Mirrors Globe's own projection: R = size/2 - 7, tilt 0.34, pin at lon 0.
  useLayoutEffect(() => {
    if (!locs.length) return;
    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const size = Math.min(595, Math.max(469, vw * 0.5)); // clamp(469px,50vw,595px)
      const R = size / 2 - 7;
      const ct = Math.cos(0.34);
      const st = Math.sin(0.34);
      locs.forEach((loc) => {
        const la = (loc.lat * Math.PI) / 180;
        const y = Math.sin(la) * ct - Math.cos(la) * st;
        irisCenters.current[loc.slug] = {
          x: 50,
          y: ((vh / 2 - R * y) / vh) * 100,
        };
      });
      forceUpdate((n) => n + 1);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [locs]);

  // Deliberately NOT pre-playing every video on mount. Doing so warmed the
  // decoders (smoother first hover) but downloaded every community's hero video
  // on every homepage visit — roughly 25 MB each, which alone would exhaust a
  // free-tier monthly egress budget in ~40 visits. Videos now load on hover.

  function startHover(id: string) {
    if (fadeTimer.current) clearTimeout(fadeTimer.current);
    setHovered(id);
    setGlobeFaded(false);
    // Hold the globe a beat longer so you see the pin lock front-centre before
    // the circle opens out of it.
    fadeTimer.current = setTimeout(() => setGlobeFaded(true), 420);
  }

  function endHover() {
    if (fadeTimer.current) clearTimeout(fadeTimer.current);
    setHovered(null);
    setGlobeFaded(false);
  }

  const showing   = hovered ?? (locs[0]?.slug ?? "");
  const shownLoc  = locs.find((l) => l.slug === showing) ?? locs[0];
  const shownTribe   = shownLoc ? (locale === "es" ? shownLoc.tribe_name_es : shownLoc.tribe_name_en) : "";
  const shownTagline = shownLoc ? (locale === "es" ? shownLoc.tagline_es    : shownLoc.tagline_en)    : "";

  const GLOBE_SIZE = "clamp(469px, 50vw, 595px)";

  const globePins: GlobePin[] = locs.map((l) => ({ id: l.slug, lat: l.lat, lon: l.lon, label: l.name_en.toUpperCase() }));

  const worldPins: WorldPin[] = locs.map((l) => ({
    id: l.slug, lat: l.lat, lon: l.lon,
    label: l.name_en, href: `/${l.slug}`, accentColor: l.accent_color,
  }));

  const mobilePoster = resolveMedia(locs[0]?.poster_path ?? null) ?? "/Yaguas/yaguas-poster.jpg";

  return (
    <div className="home-root" style={{ position: "relative", height: "100vh", overflow: "hidden", background: "#0f2c1c" }}>

      {/* ── z:1 Default scene — desktop only ── */}
      {!isMobile && (
        <div style={{ position: "absolute", inset: 0, zIndex: 1, overflow: "hidden" }}>
          <div style={{
            position: "absolute", inset: "-7%",
            background: `${JUNGLE_SVG}, linear-gradient(160deg,#0c2920 0%,#143f36 36%,#9e4828 68%,#d06a3e 105%)`,
            animation: "kb 34s ease-in-out infinite alternate",
          }} />
          <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 38%,transparent 28%,rgba(8,10,22,.52))" }} />
        </div>
      )}

      {/* ── z:1 Mobile background ── */}
      {isMobile && (
        <div style={{ position: "absolute", inset: 0, zIndex: 1 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mobilePoster} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          <div style={{ position: "absolute", inset: 0, background: "rgba(6,18,12,.52)" }} />
          <div style={{ position: "absolute", inset: 0, background: JUNGLE_SVG, opacity: 0.6 }} />
        </div>
      )}

      {/* ── z:3 Globe — desktop only ── */}
      {!isMobile && locs.length > 0 && (
        <div style={{
          position: "absolute", left: "50%", top: "50%",
          transform: "translate(-50%, -50%)",
          width: GLOBE_SIZE, height: GLOBE_SIZE, zIndex: 3,
          opacity: globeFaded ? 0 : 1.0,
          transition: hovered ? "opacity 1.1s ease" : "opacity 0.4s ease",
        }}>
          <Globe
            pins={globePins}
            activePinId={hoveredPin ?? hovered}
            onPinHover={(id) => setHoveredPin(id)}
            onPinLeave={() => setHoveredPin(null)}
            onPinClick={(id) => { window.location.href = `/${id}`; }}
          />
          <div style={{ position: "absolute", inset: 4, borderRadius: "50%", border: "1.5px solid rgba(244,239,230,0.32)", boxShadow: "0 0 14px rgba(244,239,230,0.06) inset", pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: -18, textAlign: "center", fontFamily: "var(--font-mono)", fontSize: 9.5, letterSpacing: ".12em", textTransform: "uppercase", color: "rgba(244,239,230,.5)" }}>
            {t.hero.dragHint}
          </div>
        </div>
      )}

      {/* ── z:5 Location hover scenes — circle expands from the card, scene pushes in ── */}
      {locs.map((loc) => {
        const videoSrc = resolveMedia(loc.video_path);
        const posterSrc = resolveMedia(loc.poster_path);
        const isActive = hovered === loc.slug;
        const c = irisCenters.current[loc.slug] ?? { x: 50, y: 82 };
        return (
          <div
            key={loc.id}
            style={{
              position: "absolute", inset: 0, zIndex: 5, overflow: "hidden",
              pointerEvents: "none",
              // 85% is just past full coverage — from a centred origin a circle
              // only needs sqrt(2)/2 ≈ 71% to reach the corners. The old 150%
              // meant the screen was covered a quarter of the way in and the
              // rest of the duration animated an offscreen circle.
              clipPath: `circle(${isActive ? 85 : 0}% at ${c.x.toFixed(2)}% ${c.y.toFixed(2)}%)`,
              opacity: isActive ? 1 : 0,
              // Symmetric ease — soft at both ends. Front-loaded curves make a
              // long duration read as an instant flip.
              transition: isActive
                ? "clip-path 1.8s cubic-bezier(.65,0,.35,1) .1s, opacity 1.1s ease .1s"
                : "clip-path .55s cubic-bezier(.65,0,.35,1), opacity .45s ease",
              willChange: "clip-path, opacity",
            }}
          >
            {/* Fake zoom — the scene starts pushed in close and settles back to
                1.0 as the circle opens, so it reads as flying in and landing.
                Transform-only, so it composites on the GPU and never lays out. */}
            <div
              style={{
                position: "absolute", inset: 0,
                transform: isActive ? "scale(1)" : "scale(1.18)",
                transition: isActive
                  ? "transform 2.8s cubic-bezier(.33,0,.2,1)"
                  : "transform .45s ease",
                willChange: "transform",
              }}
            >
              {videoSrc && !isMobile && (
                <video
                  ref={(el) => { videoRefs.current[loc.slug] = el; }}
                  muted loop playsInline preload="none"
                  poster={posterSrc ?? undefined}
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", zIndex: 0 }}
                >
                  <source src={videoSrc} type="video/webm" />
                  <source src={videoSrc.replace(/\.webm$/, ".mp4")} type="video/mp4" />
                </video>
              )}
              <div style={{
                position: "absolute", inset: 0,
                background: loc.scene_gradient,
                zIndex: 1,
                opacity: (videoSrc && !isMobile) ? 0.35 : 1,
              }} />
              <div style={{ position: "absolute", inset: 0, background: loc.scene_mask, zIndex: 2 }} />
            </div>
          </div>
        );
      })}

      {/* ── z:20 Content ── */}
      <div style={{
        position: "absolute", inset: 0, zIndex: 20,
        display: "flex", flexDirection: "column",
        padding: isMobile
          ? "clamp(14px,4vw,22px) clamp(16px,5vw,28px) clamp(20px,4vw,32px)"
          : "clamp(22px,3vw,34px) clamp(24px,5vw,56px) clamp(28px,3.5vw,44px)",
        textShadow: "0 1px 4px rgba(0,0,0,.85), 0 0 14px rgba(0,0,0,.55)",
        pointerEvents: "none",
      }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, pointerEvents: "auto" }}>
          <Logo style={{ fontSize: isMobile ? 24 : "clamp(32px,3.4vw,46px)", color: "#F4EFE6", fontWeight: 600 }} />
          <div style={{ display: "flex", gap: isMobile ? 16 : 24, alignItems: "center", color: "#F4EFE6", fontSize: 14.5 }}>
            {!isMobile && (
              <a href="/about" style={{ fontWeight: 600, letterSpacing: "-0.025em", color: "#F4EFE6", textDecoration: "none", cursor: "pointer", opacity: 0.9 }}>{t.nav.about}</a>
            )}
            <LanguageSwitcher />
          </div>
        </div>

        {/* Hero row */}
        <div style={{
          flex: 1,
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          alignItems: "center",
          justifyContent: isMobile ? "center" : "space-between",
          gap: isMobile ? 16 : "clamp(32px,5vw,72px)",
          minHeight: 0,
          overflowY: isMobile ? "auto" : "visible",
        }}>

          {/* LEFT: mission / tribe reveal — desktop only */}
          {!isMobile && (
            <div style={{ maxWidth: 640, position: "relative", pointerEvents: "auto" }}>
              <div style={{ opacity: hovered ? 0 : 1, transition: "opacity 0.55s ease", pointerEvents: hovered ? "none" : "auto" }}>
                <h1 style={{ color: "#F4EFE6", fontWeight: 600, fontSize: "clamp(30px,4vw,54px)", lineHeight: 1.06, letterSpacing: "-0.02em", margin: 0 }}>
                  {t.hero.h1}
                </h1>
                <p style={{ color: "#F4EFE6", fontSize: "clamp(15px,1.4vw,18px)", lineHeight: 1.62, maxWidth: "50ch", margin: "20px 0 0" }}>
                  {t.hero.body}
                </p>
              </div>
              {/* Held back 1s so the video and circle reveal land first, then
                  the tribe name fades in over them. No delay on the way out. */}
              <div style={{ position: "absolute", top: 0, left: "clamp(48px,7vw,130px)", opacity: hovered ? 1 : 0, transition: hovered ? "opacity 0.7s ease 1s" : "opacity 0.3s ease", pointerEvents: "none" }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "0.08em", letterSpacing: "-0.025em", lineHeight: 1, fontSize: "clamp(24px,2.4vw,33px)", fontWeight: 600, color: "#F4EFE6", marginBottom: 6 }}>
                  <span>Meet</span>
                  <span style={{ fontFamily: "var(--font-caveat), cursive", fontWeight: 400, fontSize: "0.72em", color: "#BE5A38", position: "relative", top: 4, left: 3 }}>the</span>
                </div>
                <div style={{ color: "#F4EFE6", fontWeight: 800, fontSize: "clamp(58px,8vw,112px)", lineHeight: 0.92, letterSpacing: "-0.04em", display: "block" }}>
                  {shownTribe}
                </div>
                <p style={{ color: "#F4EFE6", fontSize: "clamp(14px,1.2vw,16px)", lineHeight: 1.65, maxWidth: "42ch", margin: "32px 0 0" }}>
                  {shownTagline}
                </p>
              </div>
            </div>
          )}

          {/* RIGHT (or center on mobile): globe + cards */}
          <div style={{
            display: "flex", flexDirection: "column", gap: isMobile ? 12 : 13,
            width: isMobile ? "100%" : "min(420px,100%)",
            maxWidth: isMobile ? 460 : undefined,
            flexShrink: 0,
            pointerEvents: "auto",
            alignItems: isMobile ? "center" : undefined,
          }}>

            {/* Mobile: static world map */}
            {isMobile && locs.length > 0 && (
              <WorldMap pins={worldPins} size={200} />
            )}

            {/* Choose label — handwritten marker style, set at a slight angle,
                with a curved arrow sweeping right then down to the cards. */}
            <div style={{
              display: "flex", alignItems: "flex-start", gap: 8,
              color: hovered ? "rgba(244,239,230,.5)" : "#FFFFFF",
              transition: "color .4s ease",
              alignSelf: isMobile ? "flex-start" : undefined,
              // Pull left out of the cards column so it reads against the globe
              marginLeft: isMobile ? 0 : "clamp(-130px,-9vw,-50px)",
              // Nudge label + arrow together without reflowing the cards below
              transform: "translate(-3px,-3px)",
            }}>
              <span style={{
                fontFamily: "var(--font-caveat), cursive",
                fontSize: isMobile ? 30 : "clamp(32px,3vw,42px)",
                fontWeight: 700,
                lineHeight: 1,
                display: "inline-block",
                whiteSpace: "nowrap",
                transform: "rotate(-3.5deg)",
                transformOrigin: "left center",
                textShadow: "0 2px 12px rgba(0,0,0,.55), 0 0 30px rgba(0,0,0,.35)",
              }}>
                {t.hero.choose}
              </span>
              {/* currentColor so the arrow dims with the label on hover */}
              <svg
                width={isMobile ? 44 : 56}
                height={isMobile ? 33 : 42}
                viewBox="0 0 56 42"
                fill="none"
                aria-hidden="true"
                style={{ flexShrink: 0, marginTop: isMobile ? 5 : 7, opacity: 0.95 }}
              >
                <path d="M2 6C18 1 40 4 45 25" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M37 15L45 27L53 16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" transform="rotate(-20 45 27)" />
              </svg>
            </div>

            {/* Location cards */}
            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: isMobile ? 12 : 13 }}>
              {locs.map((loc) => {
                const tribeName  = locale === "es" ? loc.tribe_name_es : loc.tribe_name_en;
                const ecosystem  = locale === "es" ? loc.ecosystem_es  : loc.ecosystem_en;
                const country    = locale === "es" ? loc.country_es    : loc.country_en;
                const tag        = locale === "es" ? loc.tag_es        : loc.tag_en;
                const activities = locale === "es" ? loc.activities_es : loc.activities_en;
                const { accent_color: accentColor, tribe_color: tribeColor } = loc;
                const cardBg    = (TRIBAL_SVG[loc.slug] ? `${TRIBAL_SVG[loc.slug]}, ` : "") + loc.card_bg;
                const isActive   = hovered === loc.slug;
                const isInactive = hovered !== null && !isActive;
                const borderCol  = isActive ? `${accentColor}bb` : `${accentColor}33`;

                return (
                  <Link
                    key={loc.slug}
                    ref={(el) => { cardEls.current[loc.slug] = el as HTMLAnchorElement | null; }}
                    href={`/${loc.slug}`}
                    onMouseEnter={() => startHover(loc.slug)}
                    onMouseLeave={() => endHover()}
                    style={{
                      position: "relative", display: "block", textDecoration: "none",
                      cursor: "pointer", outline: "none",
                      background: cardBg,
                      borderRadius: 16,
                      border: `1.5px solid ${borderCol}`,
                      padding: "16px 18px 16px 22px",
                      overflow: "hidden", width: "100%",
                      opacity: isInactive ? 0.38 : 1,
                      transform: isActive ? "scale(1.03)" : isInactive ? "scale(0.972)" : "scale(1)",
                      transition:
                        "opacity .55s ease, transform .8s cubic-bezier(.65,0,.35,1), border-color .55s ease, box-shadow .8s ease",
                      willChange: "opacity, transform",
                      textShadow: "none",
                      boxShadow: isActive ? `0 8px 40px rgba(0,0,0,.45), 0 0 0 1px ${accentColor}44` : "0 4px 20px rgba(0,0,0,.3)",
                    }}
                  >
                    {/* Left accent strip */}
                    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, background: `linear-gradient(180deg,${accentColor} 0%,${accentColor}66 100%)`, borderRadius: "16px 0 0 16px" }} />

                    {/* Meet the / TRIBE + ecosystem badge */}
                    <div style={{ display: "flex", alignItems: "flex-end", gap: 11, marginBottom: 8, transform: isActive ? "translateX(7px)" : "translateX(0px)", transition: "transform 0.55s ease" }}>
                      <div>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.06em", fontSize: 13, fontWeight: 500, color: "rgba(244,239,230,.5)", lineHeight: 1, marginBottom: 2 }}>
                          <span>Meet </span>
                          <span style={{ fontFamily: "var(--font-caveat), cursive", fontWeight: 400, fontSize: "0.82em", color: accentColor, position: "relative", top: 2, marginLeft: 2 }}>the</span>
                        </div>
                        <div style={{ color: tribeColor, fontWeight: 800, fontSize: "clamp(28px,5vw,36px)", letterSpacing: "-0.03em", lineHeight: 0.96, display: "block" }}>
                          {tribeName}
                        </div>
                      </div>
                      <div style={{ border: `1.5px solid ${accentColor}45`, borderRadius: 7, padding: "4px 9px", marginBottom: 3, flexShrink: 0 }}>
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: accentColor, display: "block", textTransform: "uppercase" }}>
                          {ecosystem}
                        </span>
                      </div>
                    </div>

                    {/* flag · country · tag */}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                      <span style={{ width: 22, height: 14, borderRadius: 2, overflow: "hidden", flexShrink: 0, boxShadow: "0 0 0 1px rgba(244,239,230,.22)", display: "block" }}>
                        <FlagIcon code={loc.flag_code as FlagCode} style={{ width: "100%", height: "100%", display: "block" }} />
                      </span>
                      <span style={{ color: "rgba(244,239,230,.62)", fontSize: 14 }}>{country}</span>
                      <span style={{
                        marginLeft: "auto", flexShrink: 0,
                        fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase",
                        padding: "4px 10px", borderRadius: 20,
                        color: loc.full_featured ? "#0a2018" : "rgba(244,239,230,.75)",
                        background: loc.full_featured ? accentColor : "rgba(244,239,230,.12)",
                        border: loc.full_featured ? "none" : `1px solid ${accentColor}55`,
                      }}>
                        {tag}
                      </span>
                    </div>

                    {/* Activities accordion — 0fr→1fr animates to the true
                        content height, so the easing actually lands on the end
                        state instead of stopping short like max-height did. */}
                    <div style={{
                      display: "grid",
                      gridTemplateRows: isActive ? "1fr" : "0fr",
                      opacity: isActive ? 1 : 0,
                      marginTop: isActive ? 16 : 0,
                      transition:
                        "grid-template-rows .9s cubic-bezier(.65,0,.35,1), opacity .7s ease .15s, margin-top .9s cubic-bezier(.65,0,.35,1)",
                    }}>
                     <div style={{ overflow: "hidden", minHeight: 0 }}>
                      <div style={{ borderTop: `1px solid ${accentColor}30`, paddingTop: 12 }}>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, letterSpacing: ".12em", textTransform: "uppercase", color: `${accentColor}aa`, marginBottom: 10 }}>
                          {t.hero.whatYouCanDo}
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {activities.map((a) => (
                            <span key={a} style={{ fontSize: 13, color: "#F4EFE6", background: `${accentColor}18`, border: `1px solid ${accentColor}40`, padding: "4px 11px", borderRadius: 20, whiteSpace: "nowrap" }}>
                              {a}
                            </span>
                          ))}
                        </div>
                      </div>
                     </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
