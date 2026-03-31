import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap, useMapEvents, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet-draw';
import { useAppStore } from '../store/useAppStore';
import { Layer } from '../types';

// Fix Leaflet icon issue
const icon = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const iconShadow = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

// Component to handle map events and store mouse position
const MapEvents = ({ setCoords }: { setCoords: (c: [number, number]) => void }) => {
  useMapEvents({
    mousemove(e) {
      setCoords([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
};

// Component to handle zooming to a layer
const ZoomToLayer = () => {
  const map = useMap();
  const layers = useAppStore((state) => state.layers);
  const selectedLayerId = useAppStore((state) => state.selectedLayerId);

  useEffect(() => {
    if (selectedLayerId) {
      const layer = layers.find((l) => l.id === selectedLayerId);
      if (layer && layer.geojson) {
        try {
          const geoJsonLayer = L.geoJSON(layer.geojson as any);
          const bounds = geoJsonLayer.getBounds();
          if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [20, 20] });
          }
        } catch (e) {
          console.error('Error zooming to layer:', e);
        }
      }
    }
  }, [selectedLayerId, layers, map]);

  return null;
};

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

// Component to handle Draw controls
const DrawControl = () => {
  const map = useMap();
  const addLayer = useAppStore((state) => state.addLayer);

  useEffect(() => {
    if (!(L as any).Control.Draw) return;

    const drawControl = new (L as any).Control.Draw({
      draw: {
        polyline: true,
        polygon: true,
        circle: true,
        rectangle: true,
        marker: true,
        circlemarker: false,
      },
      edit: false,
    });

    map.addControl(drawControl);

    map.on((L as any).Draw.Event.CREATED, (e: any) => {
      const layer = e.layer;
      const geojson = layer.toGeoJSON();
      
      const newLayer: Layer = {
        id: generateId(),
        name: `drawn-${e.layerType}-${Date.now().toString().slice(-4)}`,
        visible: true,
        color: '#3b82f6',
        geojson: geojson,
        createdAt: Date.now(),
        source: 'draw',
      };
      
      addLayer(newLayer);
    });

    return () => {
      map.removeControl(drawControl);
      map.off((L as any).Draw.Event.CREATED);
    };
  }, [map, addLayer]);

  return null;
};

export default function MapCanvas() {
  const { layers, selectedLayerId, setSelectedLayerId, mapCenter, mapZoom } = useAppStore();
  const [mouseCoords, setMouseCoords] = useState<[number, number]>([0, 0]);

  // Update status bar via global state or context if needed, but for now we'll just use a local state
  // and maybe a custom event or just let the StatusBar component listen to the store if we add coords there.
  // Actually, let's just use a custom event for the status bar to avoid too many re-renders of the whole store.
  useEffect(() => {
    const event = new CustomEvent('map-mousemove', { detail: mouseCoords });
    window.dispatchEvent(event);
  }, [mouseCoords]);

  const onEachFeature = (feature: any, layer: L.Layer, layerId: string) => {
    layer.on({
      click: (e) => {
        L.DomEvent.stopPropagation(e);
        setSelectedLayerId(layerId);
      },
    });

    if (feature.properties) {
      const popupContent = Object.entries(feature.properties)
        .map(([key, val]) => `<strong>${key}:</strong> ${val}`)
        .join('<br/>');
      layer.bindPopup(popupContent || 'No properties');
    }
  };

  return (
    <div className="w-full h-full relative">
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        className="w-full h-full"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {layers.map((layer) => (
          layer.visible && (
            <GeoJSON
              key={layer.id}
              data={layer.geojson as any}
              style={{
                color: layer.color,
                weight: selectedLayerId === layer.id ? 4 : 2,
                opacity: 1,
                fillColor: layer.color,
                fillOpacity: 0.2,
                dashArray: selectedLayerId === layer.id ? '5, 5' : '',
              }}
              pointToLayer={(feature, latlng) => {
                return L.circleMarker(latlng, {
                  radius: 8,
                  fillColor: layer.color,
                  color: "#fff",
                  weight: 1,
                  opacity: 1,
                  fillOpacity: 0.8
                });
              }}
              onEachFeature={(f, l) => onEachFeature(f, l, layer.id)}
            />
          )
        ))}

        <MapEvents setCoords={setMouseCoords} />
        <ZoomToLayer />
        <DrawControl />
        <ZoomControl position="bottomright" />
      </MapContainer>
    </div>
  );
}
