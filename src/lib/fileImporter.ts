import { Layer } from '../types';
import shp from 'shpjs';
import Papa from 'papaparse';
import { Feature, FeatureCollection } from 'geojson';

export async function importFile(file: File): Promise<Layer> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  
  if (extension === 'geojson' || extension === 'json') {
    const text = await file.text();
    const geojson = JSON.parse(text);
    return createLayerFromGeoJSON(file.name, geojson);
  }
  
  if (extension === 'zip') {
    const buffer = await file.arrayBuffer();
    const geojson = await shp(buffer);
    return createLayerFromGeoJSON(file.name, geojson as any);
  }
  
  if (extension === 'csv') {
    const text = await file.text();
    return new Promise((resolve, reject) => {
      Papa.parse(text, {
        header: true,
        dynamicTyping: true,
        complete: (results) => {
          try {
            const features: Feature[] = [];
            const latFields = ['lat', 'latitude', 'y', 'lat_deg'];
            const lonFields = ['lon', 'longitude', 'lng', 'x', 'lon_deg'];
            
            results.data.forEach((row: any) => {
              if (!row || typeof row !== 'object') return;
              const latKey = Object.keys(row).find(k => latFields.includes(k.toLowerCase()));
              const lonKey = Object.keys(row).find(k => lonFields.includes(k.toLowerCase()));
              
              if (latKey && lonKey && row[latKey] !== undefined && row[lonKey] !== undefined) {
                const { [latKey]: lat, [lonKey]: lon, ...properties } = row;
                features.push({
                  type: 'Feature',
                  geometry: {
                    type: 'Point',
                    coordinates: [parseFloat(lon), parseFloat(lat)]
                  },
                  properties
                });
              }
            });
            
            if (features.length === 0) {
              reject(new Error('No valid lat/lon columns found in CSV'));
            } else {
              resolve(createLayerFromGeoJSON(file.name, {
                type: 'FeatureCollection',
                features
              }));
            }
          } catch (err) {
            reject(err);
          }
        },
        error: (err) => reject(err)
      });
    });
  }
  
  throw new Error(`Unsupported file format: .${extension}`);
}

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

function createLayerFromGeoJSON(name: string, geojson: any): Layer {
  // Ensure it's a valid Feature or FeatureCollection
  let validGeoJSON: Feature | FeatureCollection;
  
  if (geojson.type === 'Feature' || geojson.type === 'FeatureCollection') {
    validGeoJSON = geojson;
  } else if (geojson.type === 'GeometryCollection' || ['Point', 'LineString', 'Polygon', 'MultiPoint', 'MultiLineString', 'MultiPolygon'].includes(geojson.type)) {
    validGeoJSON = {
      type: 'Feature',
      geometry: geojson,
      properties: {}
    };
  } else if (Array.isArray(geojson)) {
    // Handle array of FeatureCollections (common in shpjs)
    validGeoJSON = {
      type: 'FeatureCollection',
      features: geojson.flatMap(gc => gc.features || [])
    };
  } else {
    throw new Error('Invalid GeoJSON structure');
  }

  return {
    id: generateId(),
    name: name.replace(/\.[^/.]+$/, ""),
    visible: true,
    color: '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'),
    geojson: validGeoJSON,
    createdAt: Date.now(),
    source: 'import',
  };
}
