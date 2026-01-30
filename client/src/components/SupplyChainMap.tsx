import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin } from "lucide-react";

// Fix for default marker icons in Leaflet with Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

interface SupplyChainEvent {
  eventType: string;
  eventDate: Date | string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  description?: string | null;
  performedBy?: string | null;
}

interface SupplyChainMapProps {
  events: SupplyChainEvent[];
  batchNumber?: string;
}

const eventTypeColors: Record<string, string> = {
  HARVEST: "#10b981",
  PROCESSING: "#f59e0b",
  PACKAGING: "#3b82f6",
  DISTRIBUTION: "#8b5cf6",
  RETAIL: "#ec4899",
};

const eventTypeIcons: Record<string, string> = {
  HARVEST: "🐝",
  PROCESSING: "⚙️",
  PACKAGING: "📦",
  DISTRIBUTION: "🚚",
  RETAIL: "🏪",
};

export default function SupplyChainMap({ events, batchNumber }: SupplyChainMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapContainerRef.current || events.length === 0) return;

    // Initialize map
    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current).setView(
        [events[0].location.lat, events[0].location.lng],
        6
      );

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;

    // Clear existing layers except tile layer
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline) {
        map.removeLayer(layer);
      }
    });

    // Add markers for each event
    const coordinates: [number, number][] = [];
    
    events.forEach((event, index) => {
      const { lat, lng, address } = event.location;
      coordinates.push([lat, lng]);

      // Create custom icon with event type color
      const customIcon = L.divIcon({
        className: "custom-marker",
        html: `
          <div style="
            background-color: ${eventTypeColors[event.eventType] || "#6b7280"};
            width: 36px;
            height: 36px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            border: 3px solid white;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <span style="
              transform: rotate(45deg);
              font-size: 18px;
            ">${eventTypeIcons[event.eventType] || "📍"}</span>
          </div>
        `,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -36],
      });

      const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);

      // Create popup content
      const popupContent = `
        <div style="min-width: 200px;">
          <div style="
            font-weight: bold;
            font-size: 16px;
            margin-bottom: 8px;
            color: ${eventTypeColors[event.eventType] || "#6b7280"};
          ">
            ${event.eventType}
          </div>
          <div style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">
            ${new Date(event.eventDate).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>
          <div style="font-size: 14px; margin-bottom: 8px;">
            📍 ${address}
          </div>
          ${event.description ? `<div style="font-size: 13px; color: #4b5563;">${event.description}</div>` : ""}
          ${event.performedBy ? `<div style="font-size: 12px; color: #6b7280; margin-top: 4px;">By: ${event.performedBy}</div>` : ""}
          <div style="font-size: 11px; color: #9ca3af; margin-top: 8px; padding-top: 8px; border-top: 1px solid #e5e7eb;">
            Stop ${index + 1} of ${events.length}
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);

      // Open first marker popup by default
      if (index === 0) {
        marker.openPopup();
      }
    });

    // Draw polyline connecting all events
    if (coordinates.length > 1) {
      L.polyline(coordinates, {
        color: "#f59e0b",
        weight: 3,
        opacity: 0.7,
        dashArray: "10, 10",
        lineJoin: "round",
      }).addTo(map);
    }

    // Fit map bounds to show all markers
    if (coordinates.length > 0) {
      const bounds = L.latLngBounds(coordinates);
      map.fitBounds(bounds, { padding: [50, 50] });
    }

    return () => {
      // Cleanup on unmount
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [events]);

  if (events.length === 0) {
    return (
      <Card className="glass-card border-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Supply Chain Journey
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-muted-foreground">
            No supply chain events recorded yet
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card border-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-primary" />
          Supply Chain Journey
          {batchNumber && (
            <Badge variant="outline" className="ml-auto">
              {batchNumber}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          ref={mapContainerRef}
          className="w-full h-[500px] rounded-lg overflow-hidden border border-border"
        />
        
        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-3">
          {Object.entries(eventTypeColors).map(([type, color]) => (
            <div key={type} className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
                style={{ backgroundColor: color }}
              />
              <span className="text-sm text-muted-foreground">{type}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
