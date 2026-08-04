"use client";

import { useEffect, useState } from "react";

export interface SideNavItem {
  id: string;
  label: string;
}

function scrollToSection(id: string) {
  const container = document.getElementById("mtt-scroll");
  const section = document.getElementById(id);
  if (!container || !section) return;
  let top = 0;
  let node: HTMLElement | null = section;
  while (node && node !== container) {
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  container.scrollTo({ top: top - 80, behavior: "smooth" });
}

export default function SideNav({ items, accentColor = "#BE5A38" }: { items: SideNavItem[]; accentColor?: string }) {
  const [active, setActive] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    const container = document.getElementById("mtt-scroll");
    if (!container) return;
    const observers: IntersectionObserver[] = [];
    items.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActive(id); },
        { root: container, rootMargin: "-45% 0px -50% 0px", threshold: 0 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, [items]);

  return (
    <aside
      data-aside
      style={{
        position: "sticky",
        top: 52,
        alignSelf: "flex-start",
        width: 168,
        flexShrink: 0,
        padding: "44px 16px 44px 20px",
        zIndex: 0,  /* cards in main paint above this */
      }}
    >
      {/* "Meet the" logo in sidebar */}
      <div style={{ marginBottom: 22 }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.05em", letterSpacing: "-0.025em", lineHeight: 1 }}>
          <span style={{ fontSize: 17, fontWeight: 700, color: "#2A2723" }}>Meet</span>
          <span style={{
            fontFamily: "var(--font-caveat), cursive",
            fontWeight: 400,
            fontSize: "0.82em",
            color: accentColor,
            position: "relative",
            top: 2,
            left: 3,
          }}>
            the
          </span>
        </div>
      </div>

      <nav style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {items.map(({ id, label }) => {
          const on = active === id;
          return (
            <button
              key={id}
              onClick={() => scrollToSection(id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 9,
                background: "none",
                border: "none",
                textAlign: "left",
                cursor: "pointer",
                padding: "7px 0",
                fontSize: 13,
                fontFamily: "inherit",
                color: on ? "#2A2723" : "#8C8475",
                fontWeight: on ? 600 : 400,
                transition: "color .25s",
              }}
            >
              <span style={{
                width: 14, height: 2,
                background: accentColor,
                borderRadius: 2,
                opacity: on ? 1 : 0,
                transition: "opacity .25s",
                flexShrink: 0,
              }} />
              {label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
