import { saveAs } from 'file-saver';
import { Layer } from '../types';
import * as turf from '@turf/turf';
import * as shpWrite from 'shp-write';
import Papa from 'papaparse';
import { FeatureCollection, Feature } from 'geojson';

export function exportToGeoJSON(layers: Layer[], selectedOnlyId: string | null = null) {
  const targetLayers = selectedOnlyId 
    ? layers.filter(l => l.id === selectedOnlyId)
    : layers;
    
  if (targetLayers.length === 0) return;

  const features: Feature[] = [];
  targetLayers.forEach(layer => {
    if (layer.geojson.type === 'FeatureCollection') {
      features.push(...layer.geojson.features);
    } else {
      features.push(layer.geojson as Feature);
    }
  });

  const collection: FeatureCollection = {
    type: 'FeatureCollection',
    features
  };

  const blob = new Blob([JSON.stringify(collection, null, 2)], { type: 'application/geo+json' });
  saveAs(blob, `geoshape-export-${Date.now()}.geojson`);
}

export async function exportToShapefile(layers: Layer[]) {
  if (layers.length === 0) return;

  const features: Feature[] = [];
  layers.forEach(layer => {
    if (layer.geojson.type === 'FeatureCollection') {
      features.push(...layer.geojson.features);
    } else {
      features.push(layer.geojson as Feature);
    }
  });

  const collection: FeatureCollection = {
    type: 'FeatureCollection',
    features
  };

  // shp-write handles the conversion and zipping
  // Note: shp-write might have issues in some environments, but it's the standard for browser-side shp export
  try {
    const options = {
      folder: 'geoshape-export',
      types: {
        point: 'points',
        polygon: 'polygons',
        line: 'lines'
      }
    };
    
    const zip = shpWrite.zip(collection, options);
    saveAs(zip, `geoshape-export-${Date.now()}.zip`);
  } catch (error) {
    console.error('Shapefile export error:', error);
    throw error;
  }
}

export function exportToCSV(layer: Layer) {
  if (!layer) return;
  
  const features: Feature[] = layer.geojson.type === 'FeatureCollection' 
    ? layer.geojson.features 
    : [layer.geojson as Feature];
    
  const data = features.map(f => {
    if (f.geometry.type === 'Point') {
      return {
        latitude: f.geometry.coordinates[1],
        longitude: f.geometry.coordinates[0],
        ...f.properties
      };
    }
    return null;
  }).filter(Boolean);

  if (data.length === 0) {
    throw new Error('CSV export only supported for point layers');
  }

  const csv = Papa.unparse(data);
  const blob = new Blob([csv], { type: 'text/csv' });
  saveAs(blob, `${layer.name}-export-${Date.now()}.csv`);
}
