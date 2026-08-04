"use client";

import { useEffect, useRef } from "react";

// Coordinates for each community hub
const COMMUNITY_COORDS: Record<string, { lat: number; lng: number; label: string }> = {
  amazonia: { lat: -4.215, lng: -69.940, label: "Leticia, Colombian Amazon" },
  kenya:    { lat: -0.520, lng: 35.270,  label: "Rift Valley, Kenya" },
};

interface TourMapProps {
  communitySlug: string;
  accentColor: string;
}

export default function TourMap({ communitySlug, accentColor }: TourMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<unknown>(null);
  const coords = COMMUNITY_COORDS[communitySlug] ?? COMMUNITY_COORDS.amazonia;

  useEffect(() => {
    if (!mapRef.current || leafletRef.current) return;

    let L: typeof import("leaflet");

    async function initMap() {
      L = (await import("leaflet")).default;
      // Inject Leaflet CSS once
      if (!document.getElementById("leaflet-css")) {
        const link = document.createElement("link");
        link.id   = "leaflet-css";
        link.rel  = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }

      if (!mapRef.current) return;

      // Clear stale Leaflet state (React StrictMode fires effects twice)
      const container = mapRef.current as HTMLElement & { _leaflet_id?: number };
      if (container._leaflet_id) delete container._leaflet_id;

      const map = L.map(mapRef.current, {
        center: [coords.lat, coords.lng],
        zoom: 13,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      // Custom SVG pin in the accent colour
      const icon = L.divIcon({
        className: "",
        html: `<svg width="28" height="40" viewBox="0 0 28 40" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 0C6.27 0 0 6.27 0 14C0 24.5 14 40 14 40C14 40 28 24.5 28 14C28 6.27 21.73 0 14 0Z" fill="${accentColor}"/>
          <circle cx="14" cy="14" r="6" fill="white"/>
        </svg>`,
        iconSize: [28, 40],
        iconAnchor: [14, 40],
        popupAnchor: [0, -42],
      });

      L.marker([coords.lat, coords.lng], { icon })
        .bindPopup(`<strong>${coords.label}</strong>`, { closeButton: false })
        .addTo(map)
        .openPopup();

      leafletRef.current = map;
    }

    initMap();

    return () => {
      if (leafletRef.current) {
        (leafletRef.current as { remove: () => void }).remove();
        leafletRef.current = null;
      }
    };
  }, [communitySlug, coords.lat, coords.lng, accentColor]);

  return (
    <div
      ref={mapRef}
      style={{
        width: "100%",
        height: 260,
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid #E4DBC9",
      }}
    />
  );
}
