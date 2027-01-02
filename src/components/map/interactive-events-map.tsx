"use client";

import { useEffect, useRef, useState } from "react";

export interface MapPinEvent {
  id: string;
  title: string;
  agency: string;
  city: string;
  lat: number;
  lng: number;
  payLabel: string;
  spotsLeft: number;
}

interface LeafletMap {
  setView: (center: [number, number], zoom: number) => LeafletMap;
  fitBounds: (bounds: [number, number][], opts?: { padding?: [number, number]; maxZoom?: number }) => void;
  remove: () => void;
}
interface LeafletLayer {
  addTo: (map: LeafletMap | LeafletLayerGroup) => LeafletLayer;
  on: (event: string, fn: () => void) => LeafletLayer;
}
interface LeafletLayerGroup {
  addTo: (map: LeafletMap) => LeafletLayerGroup;
  clearLayers: () => void;
}
interface LeafletLib {
  map: (el: HTMLElement, opts?: Record<string, unknown>) => LeafletMap;
  tileLayer: (url: string, opts?: Record<string, unknown>) => LeafletLayer;
  layerGroup: () => LeafletLayerGroup;
  marker: (latlng: [number, number], opts?: Record<string, unknown>) => LeafletLayer;
  divIcon: (opts: { className?: string; html: string; iconSize?: [number, number]; iconAnchor?: [number, number] }) => unknown;
}

const LEAFLET_CSS_ID = "leaflet-css-cdn";
const LEAFLET_JS_ID = "leaflet-js-cdn";

function loadLeaflet(): Promise<LeafletLib> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser required"));
  }
  const existing = (window as unknown as { L?: LeafletLib }).L;
  if (existing) return Promise.resolve(existing);

  if (!document.getElementById(LEAFLET_CSS_ID)) {
    const link = document.createElement("link");
    link.id = LEAFLET_CSS_ID;
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);
  }

  return new Promise((resolve, reject) => {
    const existingScript = document.getElementById(LEAFLET_JS_ID) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener("load", () => {
        const L = (window as unknown as { L?: LeafletLib }).L;
        if (L) resolve(L);
        else reject(new Error("Leaflet failed to initialize"));
      });
      existingScript.addEventListener("error", () => reject(new Error("Leaflet failed to load")));
      return;
    }

    const script = document.createElement("script");
    script.id = LEAFLET_JS_ID;
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => {
      const L = (window as unknown as { L?: LeafletLib }).L;
      if (L) resolve(L);
      else reject(new Error("Leaflet failed to initialize"));
    };
    script.onerror = () => reject(new Error("Could not load map tiles library"));
    document.body.appendChild(script);
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function InteractiveEventsMap({
  pins,
  selectedId,
  onSelect,
}: {
  pins: MapPinEvent[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LeafletLayerGroup | null>(null);
  const libRef = useRef<LeafletLib | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current) return;
        libRef.current = L;

        if (!mapRef.current) {
          const map = L.map(containerRef.current, {
            zoomControl: true,
            scrollWheelZoom: true,
          }).setView([12.9716, 77.5946], 11);

          L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; OpenStreetMap contributors",
            className: "crewor-map-tiles",
          }).addTo(map);

          layerRef.current = L.layerGroup().addTo(map);
          mapRef.current = map;
        }
        setReady(true);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Map unavailable");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const L = libRef.current;
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!ready || !L || !layer || !map) return;

    layer.clearLayers();
    if (pins.length === 0) return;

    const bounds: [number, number][] = [];
    for (const pin of pins) {
      const active = pin.id === selectedId;
      const initial = escapeHtml(pin.agency.slice(0, 1).toUpperCase());
      const label = escapeHtml(pin.agency.slice(0, 14));
      const borderColor = active ? "#A3EA75" : "#1A1919";
      const bg = active ? "#1A1919" : "#FFFFFF";
      const fg = active ? "#A3EA75" : "#1A1919";
      const zStyle = active ? "z-index:999;transform:scale(1.06);" : "";

      const html = `
        <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;${zStyle}">
          <div style="width:42px;height:42px;border-radius:12px;background:${bg};color:${fg};border:2px solid ${borderColor};box-shadow:0 4px 12px rgba(26,25,25,0.16);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;">
            ${initial}
          </div>
          <div style="margin-top:3px;padding:1px 7px;border-radius:999px;background:#FFFFFF;color:#1A1919;border:1px solid #E5E7EB;font-size:10px;font-weight:600;white-space:nowrap;box-shadow:0 2px 6px rgba(26,25,25,0.08);">
            ${label}
          </div>
        </div>
      `;

      const icon = L.divIcon({
        className: "crewor-map-pin",
        html,
        iconSize: [72, 62],
        iconAnchor: [36, 42],
      });

      L.marker([pin.lat, pin.lng], { icon })
        .on("click", () => onSelect(pin.id))
        .addTo(layer);

      bounds.push([pin.lat, pin.lng]);
    }

    if (bounds.length === 1) {
      map.setView(bounds[0]!, 13);
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 13 });
    }
  }, [ready, pins, selectedId, onSelect]);

  if (loadError) {
    return (
      <div className="flex h-full min-h-[340px] items-center justify-center rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-bone)] p-6 text-center text-xs text-[var(--text-ash)]">
        {loadError}. You can still tap event pins in the list below.
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[360px] w-full overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[var(--surface-bone)]">
      <style>{`
        .crewor-map-tiles {
          filter: grayscale(1) brightness(1.04) contrast(0.92);
        }
      `}</style>
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
