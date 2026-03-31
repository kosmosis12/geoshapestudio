declare module 'shpjs' {
  const shp: (buffer: ArrayBuffer | string) => Promise<any>;
  export default shp;
}

declare module 'shp-write' {
  const shpWrite: {
    zip: (geojson: any, options?: any) => any;
    download: (geojson: any, options?: any) => void;
  };
  export default shpWrite;
}

declare module 'leaflet-draw';
