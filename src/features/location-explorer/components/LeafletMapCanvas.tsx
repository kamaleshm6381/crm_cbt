"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type {
  DiscoveredBusinessSummary,
  GeocodedLocationCenter,
} from "../types/location-explorer.types";

const DEFAULT_MAP_CENTER: readonly [number, number] = [11.0168, 76.9558];
const DEFAULT_MAP_ZOOM = 7;

function createNumberedPinIcon(index: number, isSelected: boolean): L.DivIcon {
  return L.divIcon({
    className: "cbt-leaflet-pin-wrapper",
    html: `<span style="display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 6px;border-radius:9999px;font-size:11px;font-weight:700;font-family:system-ui,sans-serif;border:2px solid ${
      isSelected ? "#ffffff" : "#0f172a"
    };background:${isSelected ? "#2563eb" : "#ffffff"};color:${
      isSelected ? "#ffffff" : "#0f172a"
    };box-shadow:0 3px 10px rgba(15,23,42,0.28);transform:${
      isSelected ? "scale(1.15)" : "scale(1)"
    };transition:transform 150ms ease;">${index + 1}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function buildPopupNode(
  index: number,
  business: DiscoveredBusinessSummary,
): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "min-w-[160px] space-y-1";

  const title = document.createElement("p");
  title.className = "text-xs font-semibold text-slate-900";
  title.textContent = `#${index + 1} ${business.businessName}`;

  const category = document.createElement("p");
  category.className = "text-[11px] text-slate-600";
  category.textContent = business.category;

  wrapper.append(title, category);
  return wrapper;
}

export interface LeafletMapCanvasProps {
  readonly businesses: readonly DiscoveredBusinessSummary[];
  readonly geocodedLocation: GeocodedLocationCenter | null;
  readonly selectedBusinessId: string | null;
  readonly onSelectBusiness: (business: DiscoveredBusinessSummary) => void;
}

export function LeafletMapCanvas({
  businesses,
  geocodedLocation,
  selectedBusinessId,
  onSelectBusiness,
}: LeafletMapCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<
    Map<
      string,
      {
        readonly marker: L.Marker;
        readonly index: number;
        readonly business: DiscoveredBusinessSummary;
      }
    >
  >(new Map());

  const onSelectRef = useRef(onSelectBusiness);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelectBusiness;
  }, [onSelectBusiness]);

  // Mount cleanly into a dedicated child node so React StrictMode & Fast Refresh
  // never hit "Map container is being reused by another instance".
  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }

    host.replaceChildren();
    const mapContainer = document.createElement("div");
    mapContainer.className = "h-full w-full";
    host.appendChild(mapContainer);

    const map = L.map(mapContainer, {
      center: [DEFAULT_MAP_CENTER[0], DEFAULT_MAP_CENTER[1]],
      zoom: DEFAULT_MAP_ZOOM,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    markersLayerRef.current = markersLayer;
    setMapReady(true);

    const markerStore = markerMapRef.current;

    return () => {
      setMapReady(false);
      markerStore.clear();
      markersLayer.clearLayers();
      map.remove();
      mapContainer.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Sync markers and fit bounds whenever search results or geocoded area change
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!mapReady || !map || !layer) {
      return;
    }

    layer.clearLayers();
    markerMapRef.current.clear();

    businesses.forEach((business, index) => {
      const marker = L.marker(
        [business.location.latitude, business.location.longitude],
        {
          icon: createNumberedPinIcon(index, false),
          zIndexOffset: 0,
        },
      );

      marker.bindPopup(buildPopupNode(index, business));
      marker.on("click", () => {
        onSelectRef.current(business);
      });
      marker.addTo(layer);

      markerMapRef.current.set(business.businessId, {
        marker,
        index,
        business,
      });
    });

    if (businesses.length === 1 && businesses[0]) {
      map.setView(
        [businesses[0].location.latitude, businesses[0].location.longitude],
        15,
        { animate: true },
      );
      return;
    }

    if (businesses.length > 1) {
      const bounds = L.latLngBounds(
        businesses.map((item) => [
          item.location.latitude,
          item.location.longitude,
        ]),
      );
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 15 });
      return;
    }

    if (geocodedLocation) {
      map.setView(
        [geocodedLocation.latitude, geocodedLocation.longitude],
        13,
        { animate: true },
      );
    }
  }, [businesses, geocodedLocation, mapReady]);

  // Synchronize selected marker highlight, map pan, and popup on list/pin selection
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) {
      return;
    }

    for (const [id, entry] of markerMapRef.current.entries()) {
      const isSelected = id === selectedBusinessId;
      entry.marker.setIcon(createNumberedPinIcon(entry.index, isSelected));
      entry.marker.setZIndexOffset(isSelected ? 500 : 0);

      if (isSelected) {
        map.setView(
          [
            entry.business.location.latitude,
            entry.business.location.longitude,
          ],
          Math.max(map.getZoom(), 15),
          { animate: true },
        );
        entry.marker.openPopup();
      }
    }
  }, [businesses, mapReady, selectedBusinessId]);

  return (
    <div
      ref={hostRef}
      className="relative z-0 h-[420px] w-full overflow-hidden rounded-b-xl sm:h-[560px]"
      aria-label="Interactive OpenStreetMap with business markers"
    />
  );
}
