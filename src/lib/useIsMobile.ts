"use client";
import { useState, useEffect } from "react";

export function useIsMobile(breakpoint = 768) {
  // Always start false so the client's first render matches the server's.
  // Reading window.innerWidth in the initialiser made a phone hydrate `true`
  // against an SSR'd `false`, mismatching the tree (Globe vs WorldMap) and
  // throwing a hydration error. The effect below corrects it on the next frame.
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [breakpoint]);
  return isMobile;
}
