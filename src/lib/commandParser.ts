import * as turf from '@turf/turf';
import { geocode } from './geocoder';
import { Layer } from '../types';
import { Feature, FeatureCollection, Geometry } from 'geojson';

export interface ParseResult {
  success: boolean;
  message: string;
  layer?: Layer;
  action?: 'delete' | 'rename' | 'zoom' | 'set' | 'none';
  targetId?: string;
  newName?: string;
  property?: { key: string; value: any; layerName: string };
}

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

export async function parseCommand(
  input: string,
  existingLayers: Layer[]
): Promise<ParseResult> {
  const cmd = input.toLowerCase().trim();

  // 1. Create Point at lat, lon
  const pointMatch = cmd.match(/create point at ([\d.-]+),\s*([\d.-]+)/);
  if (pointMatch) {
    const lat = parseFloat(pointMatch[1]);
    const lon = parseFloat(pointMatch[2]);
    const point = turf.point([lon, lat]);
    return {
      success: true,
      message: `Created point at ${lat}, ${lon}`,
      layer: createLayer(`point-${Date.now().toString().slice(-4)}`, point),
    };
  }

  // 2. Create Point at place name
  const placeMatch = cmd.match(/create point at ([a-zA-Z\s,]+)/);
  if (placeMatch && !cmd.includes(',')) {
    const place = placeMatch[1].trim();
    const coords = await geocode(place);
    if (coords) {
      const point = turf.point([coords[1], coords[0]]);
      return {
        success: true,
        message: `Created point at ${place}`,
        layer: createLayer(place.replace(/\s+/g, '-'), point),
      };
    }
    return { success: false, message: `Could not geocode: ${place}` };
  }

  // 3. Create Circle at lat, lon radius n units
  const circleMatch = cmd.match(/create circle at ([\d.-]+),\s*([\d.-]+) radius (\d+)\s*(\w+)/);
  if (circleMatch) {
    const lat = parseFloat(circleMatch[1]);
    const lon = parseFloat(circleMatch[2]);
    const radius = parseFloat(circleMatch[3]);
    const units = circleMatch[4] as any;
    const circle = turf.circle([lon, lat], radius, { units });
    return {
      success: true,
      message: `Created circle with radius ${radius} ${units}`,
      layer: createLayer(`circle-${Date.now().toString().slice(-4)}`, circle),
    };
  }

  // 4. Create Rectangle from lat1,lon1 to lat2,lon2
  const rectMatch = cmd.match(/create rectangle from ([\d.-]+),\s*([\d.-]+) to ([\d.-]+),\s*([\d.-]+)/);
  if (rectMatch) {
    const lat1 = parseFloat(rectMatch[1]);
    const lon1 = parseFloat(rectMatch[2]);
    const lat2 = parseFloat(rectMatch[3]);
    const lon2 = parseFloat(rectMatch[4]);
    const bbox = [Math.min(lon1, lon2), Math.min(lat1, lat2), Math.max(lon1, lon2), Math.max(lat1, lat2)];
    const rect = turf.bboxPolygon(bbox as any);
    return {
      success: true,
      message: `Created rectangle`,
      layer: createLayer(`rect-${Date.now().toString().slice(-4)}`, rect),
    };
  }

  // 4.5 Create Polygon at coords
  const polyMatch = cmd.match(/create polygon at ([\d.-]+,\s*[\d.-]+\s+[\d.-]+,\s*[\d.-]+\s+[\d.-]+,\s*[\d.-]+.*)/);
  if (polyMatch) {
    const coordStr = polyMatch[1].trim();
    const pairs = coordStr.split(/\s+/).filter(p => p.includes(','));
    const coords = pairs.map(p => {
      const parts = p.split(',');
      const lat = parseFloat(parts[0]?.trim());
      const lon = parseFloat(parts[1]?.trim());
      return [lon, lat];
    }).filter(c => !isNaN(c[0]) && !isNaN(c[1]));

    if (coords.length < 3) {
      return { success: false, message: "Polygon requires at least 3 valid coordinate pairs" };
    }

    // Close the polygon if not closed
    if (coords[0][0] !== coords[coords.length - 1][0] || coords[0][1] !== coords[coords.length - 1][1]) {
      coords.push(coords[0]);
    }
    const poly = turf.polygon([coords]);
    return {
      success: true,
      message: `Created polygon`,
      layer: createLayer(`poly-${Date.now().toString().slice(-4)}`, poly),
    };
  }

  // 5. Buffer layer by n units
  const bufferMatch = cmd.match(/buffer ([\w-]+) by ([\d.]+)\s*(\w+)/);
  if (bufferMatch) {
    const layerName = bufferMatch[1];
    const distance = parseFloat(bufferMatch[2]);
    const units = bufferMatch[3] as any;
    const sourceLayer = existingLayers.find(l => l.name.toLowerCase() === layerName.toLowerCase());
    if (sourceLayer) {
      const buffered = turf.buffer(sourceLayer.geojson as any, distance, { units });
      return {
        success: true,
        message: `Buffered ${layerName} by ${distance} ${units}`,
        layer: createLayer(`${layerName}-buffered`, buffered as any),
      };
    }
    return { success: false, message: `Layer not found: ${layerName}` };
  }

  // 5.5 Union layer1 and layer2
  const unionMatch = cmd.match(/union ([\w-]+) and ([\w-]+)/);
  if (unionMatch) {
    const name1 = unionMatch[1];
    const name2 = unionMatch[2];
    const l1 = existingLayers.find(l => l.name.toLowerCase() === name1.toLowerCase());
    const l2 = existingLayers.find(l => l.name.toLowerCase() === name2.toLowerCase());
    if (l1 && l2) {
      const united = turf.union(turf.featureCollection([l1.geojson as any, l2.geojson as any]));
      if (united) {
        return {
          success: true,
          message: `United ${name1} and ${name2}`,
          layer: createLayer(`${name1}-${name2}-union`, united as any),
        };
      }
    }
  }

  // 5.6 Intersect layer1 and layer2
  const intersectMatch = cmd.match(/intersect ([\w-]+) and ([\w-]+)/);
  if (intersectMatch) {
    const name1 = intersectMatch[1];
    const name2 = intersectMatch[2];
    const l1 = existingLayers.find(l => l.name.toLowerCase() === name1.toLowerCase());
    const l2 = existingLayers.find(l => l.name.toLowerCase() === name2.toLowerCase());
    if (l1 && l2) {
      const intersected = turf.intersect(turf.featureCollection([l1.geojson as any, l2.geojson as any]));
      if (intersected) {
        return {
          success: true,
          message: `Intersected ${name1} and ${name2}`,
          layer: createLayer(`${name1}-${name2}-intersect`, intersected as any),
        };
      }
      return { success: false, message: `No intersection found between ${name1} and ${name2}` };
    }
  }

  // 6. Delete layer
  const deleteMatch = cmd.match(/delete ([\w-]+)/);
  if (deleteMatch) {
    const name = deleteMatch[1];
    const layer = existingLayers.find(l => l.name.toLowerCase() === name.toLowerCase());
    if (layer) {
      return { success: true, message: `Deleted ${name}`, action: 'delete', targetId: layer.id };
    }
  }

  // 7. Rename layer
  const renameMatch = cmd.match(/rename ([\w-]+) to ([\w-]+)/);
  if (renameMatch) {
    const oldName = renameMatch[1];
    const newName = renameMatch[2];
    const layer = existingLayers.find(l => l.name.toLowerCase() === oldName.toLowerCase());
    if (layer) {
      return { success: true, message: `Renamed ${oldName} to ${newName}`, action: 'rename', targetId: layer.id, newName };
    }
  }

  // 8. Zoom to layer
  const zoomMatch = cmd.match(/zoom to ([\w-]+)/);
  if (zoomMatch) {
    const name = zoomMatch[1];
    const layer = existingLayers.find(l => l.name.toLowerCase() === name.toLowerCase());
    if (layer) {
      return { success: true, message: `Zooming to ${name}`, action: 'zoom', targetId: layer.id };
    }
  }

  // 9. Simplify layer
  const simplifyMatch = cmd.match(/simplify ([\w-]+) tolerance ([\d.]+)/);
  if (simplifyMatch) {
    const name = simplifyMatch[1];
    const tolerance = parseFloat(simplifyMatch[2]);
    const layer = existingLayers.find(l => l.name.toLowerCase() === name.toLowerCase());
    if (layer) {
      const simplified = turf.simplify(layer.geojson as any, { tolerance, highQuality: true });
      return {
        success: true,
        message: `Simplified ${name}`,
        layer: createLayer(`${name}-simplified`, simplified as any),
      };
    }
  }

  return { success: false, message: "Could not parse command. Try: 'create point at 34.05, -118.24'" };
}

function createLayer(name: string, geojson: Feature | FeatureCollection): Layer {
  return {
    id: generateId(),
    name,
    visible: true,
    color: '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'),
    geojson,
    createdAt: Date.now(),
    source: 'command',
  };
}
