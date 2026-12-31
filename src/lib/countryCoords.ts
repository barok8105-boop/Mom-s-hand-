import { Continent } from '../types';

export interface GeoPoint {
  lat: number;
  lng: number;
}

// Accurate approximate capital/centroid coordinates for featured & major world nations
export const COUNTRY_COORDS: Record<string, GeoPoint> = {
  // Africa
  ET: { lat: 9.03, lng: 38.74 },
  NG: { lat: 9.08, lng: 7.49 },
  EG: { lat: 30.04, lng: 31.24 },
  MA: { lat: 31.79, lng: -7.09 },
  KE: { lat: -1.29, lng: 36.82 },
  GH: { lat: 5.56, lng: -0.2 },
  ZA: { lat: -30.56, lng: 22.94 },
  SN: { lat: 14.72, lng: -17.47 },
  TZ: { lat: -6.79, lng: 39.21 },
  DZ: { lat: 36.75, lng: 3.04 },
  TN: { lat: 36.81, lng: 10.18 },
  UG: { lat: 0.35, lng: 32.58 },
  CM: { lat: 3.85, lng: 11.5 },
  SO: { lat: 2.05, lng: 45.32 },
  SD: { lat: 15.5, lng: 32.56 },
  ER: { lat: 15.32, lng: 38.93 },
  CD: { lat: -4.44, lng: 15.27 },
  AO: { lat: -8.84, lng: 13.23 },
  MG: { lat: -18.88, lng: 47.51 },
  RW: { lat: -1.94, lng: 30.06 },
  ZW: { lat: -17.83, lng: 31.05 },
  CI: { lat: 5.36, lng: -4.01 },
  ML: { lat: 12.64, lng: -8.0 },
  MZ: { lat: -25.97, lng: 32.57 },
  // Asia
  IN: { lat: 20.59, lng: 78.96 },
  CN: { lat: 35.86, lng: 104.2 },
  JP: { lat: 36.2, lng: 138.25 },
  KR: { lat: 35.91, lng: 127.77 },
  TH: { lat: 15.87, lng: 100.99 },
  TR: { lat: 38.96, lng: 35.24 },
  LB: { lat: 33.89, lng: 35.5 },
  VN: { lat: 14.06, lng: 108.28 },
  ID: { lat: -0.79, lng: 113.92 },
  MY: { lat: 4.21, lng: 101.98 },
  PH: { lat: 12.88, lng: 121.77 },
  PK: { lat: 30.38, lng: 69.35 },
  BD: { lat: 23.68, lng: 90.36 },
  IR: { lat: 32.43, lng: 53.69 },
  SA: { lat: 23.89, lng: 45.08 },
  AE: { lat: 23.42, lng: 53.85 },
  JO: { lat: 31.95, lng: 35.93 },
  NP: { lat: 28.39, lng: 84.12 },
  LK: { lat: 7.87, lng: 80.77 },
  MM: { lat: 21.91, lng: 95.96 },
  KH: { lat: 12.57, lng: 104.99 },
  SG: { lat: 1.35, lng: 103.82 },
  UZ: { lat: 41.38, lng: 64.59 },
  GE: { lat: 42.32, lng: 43.36 },
  // Europe
  IT: { lat: 41.87, lng: 12.57 },
  FR: { lat: 46.23, lng: 2.21 },
  GR: { lat: 39.07, lng: 21.82 },
  ES: { lat: 40.46, lng: -3.75 },
  DE: { lat: 51.17, lng: 10.45 },
  GB: { lat: 55.38, lng: -3.44 },
  PT: { lat: 39.4, lng: -8.22 },
  PL: { lat: 51.92, lng: 19.15 },
  SE: { lat: 60.13, lng: 18.64 },
  NO: { lat: 60.47, lng: 8.47 },
  NL: { lat: 52.13, lng: 5.29 },
  BE: { lat: 50.5, lng: 4.47 },
  CH: { lat: 46.82, lng: 8.23 },
  AT: { lat: 47.52, lng: 14.55 },
  HU: { lat: 47.16, lng: 19.5 },
  CZ: { lat: 49.82, lng: 15.47 },
  RO: { lat: 45.94, lng: 24.97 },
  UA: { lat: 48.38, lng: 31.17 },
  IE: { lat: 53.41, lng: -8.24 },
  FI: { lat: 61.92, lng: 25.75 },
  DK: { lat: 56.26, lng: 9.5 },
  HR: { lat: 45.1, lng: 15.2 },
  RU: { lat: 61.52, lng: 105.32 },
  // North America
  US: { lat: 39.83, lng: -98.58 },
  MX: { lat: 23.63, lng: -102.55 },
  CA: { lat: 56.13, lng: -106.35 },
  JM: { lat: 18.11, lng: -77.3 },
  CU: { lat: 21.52, lng: -77.78 },
  DO: { lat: 18.74, lng: -70.16 },
  HT: { lat: 18.97, lng: -72.29 },
  GT: { lat: 15.78, lng: -90.23 },
  CR: { lat: 9.75, lng: -83.75 },
  PA: { lat: 8.54, lng: -80.78 },
  // South America
  BR: { lat: -14.24, lng: -51.93 },
  PE: { lat: -9.19, lng: -75.02 },
  AR: { lat: -38.42, lng: -63.62 },
  CO: { lat: 4.57, lng: -74.3 },
  CL: { lat: -35.68, lng: -71.54 },
  EC: { lat: -1.83, lng: -78.18 },
  VE: { lat: 6.42, lng: -66.59 },
  BO: { lat: -16.29, lng: -63.59 },
  UY: { lat: -32.52, lng: -55.77 },
  PY: { lat: -23.44, lng: -58.44 },
  // Oceania
  AU: { lat: -25.27, lng: 133.78 },
  NZ: { lat: -40.9, lng: 174.89 },
  FJ: { lat: -17.71, lng: 178.07 },
  PG: { lat: -6.31, lng: 143.96 },
  WS: { lat: -13.76, lng: -172.1 },
  TO: { lat: -21.18, lng: -175.2 },
};

const CONTINENT_CENTERS: Record<Continent, GeoPoint> = {
  Africa: { lat: 6, lng: 20 },
  Asia: { lat: 30, lng: 92 },
  Europe: { lat: 50, lng: 14 },
  'North America': { lat: 37, lng: -96 },
  'South America': { lat: -16, lng: -60 },
  Oceania: { lat: -22, lng: 145 },
};

export function getCountryCoords(code: string, continent: Continent): GeoPoint {
  if (COUNTRY_COORDS[code]) return COUNTRY_COORDS[code];
  const center = CONTINENT_CENTERS[continent] ?? { lat: 15, lng: 20 };
  // Deterministic slight offset from code chars so every country gets a distinct globe pin
  const c1 = code.charCodeAt(0) || 65;
  const c2 = code.charCodeAt(1) || 65;
  return {
    lat: center.lat + ((c1 % 14) - 7) * 1.4,
    lng: center.lng + ((c2 % 18) - 9) * 1.8,
  };
}
