"use client";

import { useRef, useEffect } from "react";
import { loadLandTest, fibonacciSphere, LAND_50M } from "@/lib/landMask";

export interface GlobePin {
  id: string;
  lat: number;
  lon: number;
  label?: string;
}

interface PinData {
  id: string;
  v: [number, number, number];
  lon: number;
  label?: string;
  sx: number;
  sy: number;
  headSy: number;
  z: number;
}

interface Props {
  pins: GlobePin[];
  activePinId?: string | null;
  onPinClick?: (id: string) => void;
  onPinHover?: (id: string) => void;
  onPinLeave?: () => void;
}


export default function Globe({ pins, activePinId, onPinClick, onPinHover, onPinLeave }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const activePinIdRef = useRef(activePinId);
  const onPinClickRef = useRef(onPinClick);
  const onPinHoverRef = useRef(onPinHover);
  const onPinLeaveRef = useRef(onPinLeave);
  const hoveredPinRef = useRef<string | null>(null);

  const globeRef = useRef({
    yaw: -0.4,
    tilt: 0.34,
    vyaw: 0.0024,
    dragging: false,
    moved: 0,
    lastX: 0,
    lastY: 0,
  });

  const ptsRef = useRef<number[][]>([]);
  const landReadyRef = useRef(false);
  const pinDataRef = useRef<PinData[]>([]);
  const lockTargetRef = useRef<number | null>(null);

  useEffect(() => {
    activePinIdRef.current = activePinId;
    if (activePinId) {
      const pData = pinDataRef.current.find((p) => p.id === activePinId);
      if (pData) {
        lockTargetRef.current = -(pData.lon * Math.PI) / 180;
      }
    } else {
      lockTargetRef.current = null;
    }
  }, [activePinId]);

  useEffect(() => { onPinClickRef.current = onPinClick; }, [onPinClick]);
  useEffect(() => { onPinHoverRef.current = onPinHover; }, [onPinHover]);
  useEffect(() => { onPinLeaveRef.current = onPinLeave; }, [onPinLeave]);

  // Build Fibonacci sphere + pin vectors on mount
  useEffect(() => {
    // 4th component = 1 when the point is on land (filled once data loads)
    const pts: number[][] = fibonacciSphere(10400).map(([x, y, z]) => [x, y, z, 0]);
    ptsRef.current = pts;

    const ll = (lat: number, lon: number): [number, number, number] => {
      const la = (lat * Math.PI) / 180;
      const lo = (lon * Math.PI) / 180;
      return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
    };
    pinDataRef.current = pins.map((p) => ({
      id: p.id,
      v: ll(p.lat, p.lon),
      lon: p.lon,
      label: p.label,
      sx: 0,
      sy: 0,
      headSy: 0,
      z: -1,
    }));

    loadGeo(pts);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function loadGeo(pts: number[][]) {
    loadLandTest(LAND_50M, 2048).then((isLand) => {
      if (!isLand) return; // no data: keep drawing the plain dotted sphere
      for (const pt of pts) {
        const lat = (Math.asin(Math.max(-1, Math.min(1, pt[1]))) * 180) / Math.PI;
        const lon = (Math.atan2(pt[0], pt[2]) * 180) / Math.PI;
        pt[3] = isLand(lat, lon) ? 1 : 0;
      }
      landReadyRef.current = true;
    });
  }

  // Animation loop
  useEffect(() => {
    const draw = () => {
      const cv = canvasRef.current;
      const g = globeRef.current;
      const pts = ptsRef.current;
      const pinData = pinDataRef.current;
      if (!cv || !pts.length) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = cv.getBoundingClientRect();
      const w = rect.width || 200;
      const h = rect.height || 200;
      if (cv.width !== Math.round(w * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }

      const ctx = cv.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2,
        cy = h / 2;
      const R = Math.min(w, h) / 2 - 7;

      if (!g.dragging) {
        const target = lockTargetRef.current;
        if (target !== null) {
          let diff = target - g.yaw;
          diff -= Math.round(diff / (2 * Math.PI)) * (2 * Math.PI);
          g.yaw += diff * 0.055;
        } else {
          g.yaw += g.vyaw;
        }
      }

      const cyaw = Math.cos(g.yaw),
        syaw = Math.sin(g.yaw);
      const ct = Math.cos(g.tilt),
        st = Math.sin(g.tilt);

      const rot = (p: number[]) => {
        const x = p[0] * cyaw + p[2] * syaw;
        const z0 = -p[0] * syaw + p[2] * cyaw;
        const y = p[1];
        return [x, y * ct - z0 * st, y * st + z0 * ct];
      };

      // Solid ocean base + drop shadow for sphere depth
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 38;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 6.283);
      ctx.fillStyle = "rgba(46,58,90,1.0)";
      ctx.fill();
      ctx.restore();

      // Atmosphere shading
      const grd = ctx.createRadialGradient(
        cx - R * 0.3, cy - R * 0.35, R * 0.05,
        cx, cy, R
      );
      grd.addColorStop(0, "rgba(86,114,164,0.20)");
      grd.addColorStop(0.5, "rgba(62,86,130,0.08)");
      grd.addColorStop(1, "rgba(50,52,68,0.42)");
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 6.283);
      ctx.fillStyle = grd;
      ctx.fill();

      // Land dots — batched by alpha bucket for performance
      const NB = 8;
      const buckets: [number, number, number][][] = Array.from({ length: NB }, () => []);
      const ready = landReadyRef.current;
      for (const p of pts) {
        const [rx, ry, rz] = rot(p);
        if (rz < 0) continue;
        if (ready && !p[3]) continue;
        const b = Math.min(NB - 1, Math.floor(rz * NB));
        buckets[b].push([cx + R * rx, cy - R * ry, 1.86 + 1.665 * rz]);
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 6.283);
      ctx.clip();

      for (let b = 0; b < NB; b++) {
        const dots = buckets[b];
        if (!dots.length) continue;
        const zMid = (b + 0.5) / NB;
        ctx.fillStyle = `rgba(80,128,92,${(0.70 + 0.30 * zMid).toFixed(3)})`;
        ctx.beginPath();
        for (const [x, y, r] of dots) {
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, 6.283);
        }
        ctx.fill();
      }

      ctx.restore();

      const activeId = activePinIdRef.current;
      for (const pin of pinData) {
        const [rx, ry, rz] = rot(pin.v);
        pin.sx = cx + R * rx;
        pin.sy = cy - R * ry;
        pin.z = rz;

        if (rz > 0.02) {
          const active = activeId === pin.id;
          const headR = active ? 16 : 12;
          const stemH = headR * 2.6;
          const sphereY = pin.sy - stemH;
          pin.headSy = sphereY;

          // Ground shadow
          ctx.beginPath();
          ctx.ellipse(pin.sx, pin.sy + 3, headR * 0.55, headR * 0.18, 0, 0, 6.283);
          ctx.fillStyle = "rgba(0,0,0,0.32)";
          ctx.fill();

          // Stem (triangle tapering to tip)
          ctx.beginPath();
          ctx.moveTo(pin.sx - headR * 0.3, sphereY + headR * 0.72);
          ctx.lineTo(pin.sx + headR * 0.3, sphereY + headR * 0.72);
          ctx.lineTo(pin.sx, pin.sy);
          ctx.closePath();
          ctx.fillStyle = "#8B1010";
          ctx.fill();

          // Sphere head — radial gradient for 3D look
          const sGrad = ctx.createRadialGradient(
            pin.sx - headR * 0.32, sphereY - headR * 0.32, headR * 0.06,
            pin.sx, sphereY, headR
          );
          sGrad.addColorStop(0,   "#FF5E5E");
          sGrad.addColorStop(0.5, "#CC2020");
          sGrad.addColorStop(1,   "#881010");
          ctx.beginPath();
          ctx.arc(pin.sx, sphereY, headR, 0, 6.283);
          ctx.fillStyle = sGrad;
          ctx.fill();

          // White ring
          ctx.beginPath();
          ctx.arc(pin.sx, sphereY, headR + 2, 0, 6.283);
          ctx.strokeStyle = "rgba(244,239,230,0.88)";
          ctx.lineWidth = 2;
          ctx.stroke();

          // Specular highlight
          ctx.beginPath();
          ctx.arc(pin.sx - headR * 0.28, sphereY - headR * 0.28, headR * 0.26, 0, 6.283);
          ctx.fillStyle = "rgba(255,255,255,0.48)";
          ctx.fill();

          // Label on hover only
          if (active && pin.label) {
            ctx.save();
            ctx.font = `700 ${Math.round(headR * 0.85)}px sans-serif`;
            ctx.textAlign = "left";
            ctx.shadowColor = "rgba(0,0,0,0.9)";
            ctx.shadowBlur = 8;
            ctx.fillStyle = "rgba(244,239,230,0.92)";
            ctx.fillText(pin.label, pin.sx + headR + 10, sphereY + headR * 0.32);
            ctx.restore();
          }
        } else {
          pin.headSy = pin.sy;
        }
      }
    };

    const loop = () => {
      draw();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // Pointer events
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const g = globeRef.current;

    const hitTestPins = (clientX: number, clientY: number): string | null => {
      const rect = cv.getBoundingClientRect();
      const scaleX = cv.offsetWidth / rect.width;
      const scaleY = cv.offsetHeight / rect.height;
      const mx = (clientX - rect.left) * scaleX;
      const my = (clientY - rect.top) * scaleY;
      let best: string | null = null;
      let bd = 28;
      for (const p of pinDataRef.current) {
        if (p.z > 0) {
          // check head and base — whole pin is hoverable
          const d = Math.min(
            Math.hypot(p.sx - mx, p.sy - my),
            Math.hypot(p.sx - mx, p.headSy - my)
          );
          if (d < bd) { bd = d; best = p.id; }
        }
      }
      return best;
    };

    const onDown = (e: PointerEvent) => {
      g.dragging = true;
      g.moved = 0;
      g.lastX = e.clientX;
      g.lastY = e.clientY;
      cv.setPointerCapture(e.pointerId);
    };

    const onMove = (e: PointerEvent) => {
      if (g.dragging) {
        const dx = e.clientX - g.lastX;
        const dy = e.clientY - g.lastY;
        g.lastX = e.clientX;
        g.lastY = e.clientY;
        g.moved += Math.abs(dx) + Math.abs(dy);
        g.yaw += dx * 0.008;
        g.tilt = Math.max(-0.55, Math.min(0.85, g.tilt + dy * 0.005));
      } else {
        const hit = hitTestPins(e.clientX, e.clientY);
        if (hit !== hoveredPinRef.current) {
          if (hit) onPinHoverRef.current?.(hit);
          else onPinLeaveRef.current?.();
          hoveredPinRef.current = hit;
          cv.style.cursor = hit ? "pointer" : "grab";
        }
      }
    };

    const onUp = (e: PointerEvent) => {
      if (!g.dragging) return;
      g.dragging = false;
      if (g.moved < 6) {
        const best = hitTestPins(e.clientX, e.clientY);
        if (best) onPinClickRef.current?.(best);
      }
    };

    const onLeave = () => {
      if (hoveredPinRef.current) {
        onPinLeaveRef.current?.();
        hoveredPinRef.current = null;
        cv.style.cursor = "grab";
      }
    };

    cv.addEventListener("pointerdown", onDown);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerup", onUp);
    return () => {
      cv.removeEventListener("pointerdown", onDown);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: "100%", height: "100%", display: "block", touchAction: "none", cursor: "grab" }}
    />
  );
}
