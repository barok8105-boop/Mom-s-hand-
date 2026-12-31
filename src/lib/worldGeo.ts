import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import {
  getUnlockedCountryColor,
  nameToAlpha2Fallback,
  numericIdToAlpha2,
} from './isoNumeric';
import { getCountryCoords } from './countryCoords';
import type { CountryInfo } from '../types';

export type Position = [number, number]; // [lng, lat]
export type Ring = Position[];
export type PolygonCoords = Ring[];

export interface DecodedCountryFeature {
  alpha2: string;
  name: string;
  polygons: PolygonCoords[];
  bbox: { minLng: number; maxLng: number; minLat: number; maxLat: number };
  centroid: { lat: number; lng: number };
}

interface RawFeature {
  type: 'Feature';
  id?: string | number;
  properties?: { name?: string };
  geometry:
    | { type: 'Polygon'; coordinates: PolygonCoords }
    | { type: 'MultiPolygon'; coordinates: PolygonCoords[] }
    | null;
}

let cachedFeatures: DecodedCountryFeature[] | null = null;
let cachedCentroids: Map<string, { lat: number; lng: number }> | null = null;

function computeBboxAndCentroid(polygons: PolygonCoords[]) {
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let bestRingArea = -1;
  let cx = 0;
  let cy = 0;

  for (const poly of polygons) {
    const outer = poly[0];
    if (!outer || outer.length < 3) continue;
    let ringArea = 0;
    let ringCx = 0;
    let ringCy = 0;
    for (let i = 0; i < outer.length; i++) {
      const [lng, lat] = outer[i];
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      const next = outer[(i + 1) % outer.length];
      const cross = lng * next[1] - next[0] * lat;
      ringArea += cross;
      ringCx += (lng + next[0]) * cross;
      ringCy += (lat + next[1]) * cross;
    }
    const absArea = Math.abs(ringArea * 0.5);
    if (absArea > bestRingArea) {
      bestRingArea = absArea;
      if (Math.abs(ringArea) > 1e-6) {
        cx = ringCx / (3 * ringArea);
        cy = ringCy / (3 * ringArea);
      } else {
        cx = outer[0][0];
        cy = outer[0][1];
      }
    }
  }

  return {
    bbox: { minLng, maxLng, minLat, maxLat },
    centroid: {
      lat: Number.isFinite(cy) ? Math.max(-75, Math.min(78, cy)) : 0,
      lng: Number.isFinite(cx) ? cx : 0,
    },
  };
}

export function getWorldFeatures(): DecodedCountryFeature[] {
  if (cachedFeatures) return cachedFeatures;

  const topo = countriesAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const fc = feature(topo, topo.objects.countries) as unknown as {
    type: 'FeatureCollection';
    features: RawFeature[];
  };

  const result: DecodedCountryFeature[] = [];
  const centroids = new Map<string, { lat: number; lng: number }>();

  for (const f of fc.features) {
    if (!f.geometry) continue;
    const alpha2 =
      numericIdToAlpha2(f.id) ?? nameToAlpha2Fallback(f.properties?.name);
    if (!alpha2) continue;

    const polygons: PolygonCoords[] =
      f.geometry.type === 'Polygon'
        ? [f.geometry.coordinates]
        : f.geometry.coordinates;

    const { bbox, centroid } = computeBboxAndCentroid(polygons);
    result.push({
      alpha2,
      name: f.properties?.name || alpha2,
      polygons,
      bbox,
      centroid,
    });
    if (!centroids.has(alpha2)) {
      centroids.set(alpha2, centroid);
    }
  }

  cachedFeatures = result;
  cachedCentroids = centroids;
  return result;
}

export function getAccurateCountryCoords(country: CountryInfo): { lat: number; lng: number } {
  getWorldFeatures();
  const fromAtlas = cachedCentroids?.get(country.code);
  if (fromAtlas) return fromAtlas;
  return getCountryCoords(country.code, country.continent);
}

// Fast ray-casting point-in-ring test (lng, lat)
function pointInRing(lng: number, lat: number, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    // Skip segments jumping across the antimeridian
    if (Math.abs(xi - xj) > 180) continue;
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function findCountryCodeAtLatLng(
  lat: number,
  lng: number,
  countries: CountryInfo[]
): string | null {
  const features = getWorldFeatures();
  const validCodes = new Set(countries.map((c) => c.code));

  for (const feat of features) {
    if (!validCodes.has(feat.alpha2)) continue;
    const { minLng, maxLng, minLat, maxLat } = feat.bbox;
    if (lat < minLat - 0.5 || lat > maxLat + 0.5) continue;
    // Handle features crossing antimeridian loosely
    const crossesDateLine = maxLng - minLng > 200;
    if (!crossesDateLine && (lng < minLng - 0.5 || lng > maxLng + 0.5)) continue;

    for (const poly of feat.polygons) {
      const outer = poly[0];
      if (!outer || !pointInRing(lng, lat, outer)) continue;
      let inHole = false;
      for (let h = 1; h < poly.length; h++) {
        if (pointInRing(lng, lat, poly[h])) {
          inHole = true;
          break;
        }
      }
      if (!inHole) return feat.alpha2;
    }
  }

  // Tiny-island / coastal fallback: nearest country pin within ~6 degrees
  let closestCode: string | null = null;
  let bestDist = 36; // 6^2 deg squared
  for (const c of countries) {
    const coord = getAccurateCountryCoords(c);
    let dLng = Math.abs(coord.lng - lng);
    if (dLng > 180) dLng = 360 - dLng;
    const dLat = coord.lat - lat;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      closestCode = c.code;
    }
  }
  return closestCode;
}

function drawRingPath(
  ctx: CanvasRenderingContext2D,
  ring: Ring,
  width: number,
  height: number
) {
  if (!ring.length) return;
  let prevX = ((ring[0][0] + 180) / 360) * width;
  let prevY = ((90 - ring[0][1]) / 180) * height;
  ctx.moveTo(prevX, prevY);

  for (let i = 1; i < ring.length; i++) {
    const x = ((ring[i][0] + 180) / 360) * width;
    const y = ((90 - ring[i][1]) / 180) * height;
    // Prevent horizontal streak lines across the antimeridian
    if (Math.abs(x - prevX) > width * 0.45) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    prevX = x;
    prevY = y;
  }
}

export interface EarthPaintOptions {
  completedCodes: Set<string>;
  pendingCodes: Set<string>;
  selectedCode: string | null;
  hoveredCode: string | null;
  darkTheme: boolean;
}

// Locked countries remain refined slate gray; unlocked countries burst into vivid jewel colors!
const LOCKED_GRAYS = ['#6f757f', '#787e89', '#676d77', '#7f8590'];

export function paintEarthColorCanvas(
  canvas: HTMLCanvasElement,
  opts: EarthPaintOptions
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const features = getWorldFeatures();

  // 1. Rich realistic ocean bathymetry gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
  if (opts.darkTheme) {
    oceanGrad.addColorStop(0, '#1e293b');
    oceanGrad.addColorStop(0.14, '#0f2744');
    oceanGrad.addColorStop(0.5, '#0b1e36');
    oceanGrad.addColorStop(0.86, '#0f2744');
    oceanGrad.addColorStop(1, '#1e293b');
  } else {
    oceanGrad.addColorStop(0, '#334155');
    oceanGrad.addColorStop(0.14, '#1b4965');
    oceanGrad.addColorStop(0.5, '#133a57');
    oceanGrad.addColorStop(0.86, '#1b4965');
    oceanGrad.addColorStop(1, '#334155');
  }
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle polar ice caps shading
  const northCap = ctx.createLinearGradient(0, 0, 0, H * 0.085);
  northCap.addColorStop(0, 'rgba(226,232,240,0.42)');
  northCap.addColorStop(1, 'rgba(226,232,240,0)');
  ctx.fillStyle = northCap;
  ctx.fillRect(0, 0, W, H * 0.085);

  const southCap = ctx.createLinearGradient(0, H * 0.915, 0, H);
  southCap.addColorStop(0, 'rgba(226,232,240,0)');
  southCap.addColorStop(1, 'rgba(226,232,240,0.42)');
  ctx.fillStyle = southCap;
  ctx.fillRect(0, H * 0.915, W, H * 0.085);

  // Subtle latitude / longitude cartographic graticule
  ctx.strokeStyle = 'rgba(148, 197, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let lng = -150; lng <= 150; lng += 30) {
    const x = ((lng + 180) / 360) * W;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * H;
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
  }
  ctx.stroke();

  // Equator hair-line accent
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, H / 2);
  ctx.lineTo(W, H / 2);
  ctx.stroke();

  // 2. Render every real country polygon (gray = locked, amber = pending, vibrant jewel tone = unlocked)
  for (const feat of features) {
    const isUnlocked = opts.completedCodes.has(feat.alpha2);
    const isPending = !isUnlocked && opts.pendingCodes.has(feat.alpha2);
    const isSelected = opts.selectedCode === feat.alpha2;
    const isHovered = opts.hoveredCode === feat.alpha2;

    const shadeIdx =
      ((feat.alpha2.charCodeAt(0) || 0) * 7 + (feat.alpha2.charCodeAt(1) || 0)) %
      LOCKED_GRAYS.length;

    let fill = LOCKED_GRAYS[shadeIdx];
    let stroke = '#3f444e';
    let lw = 1.1;

    if (isUnlocked) {
      fill = getUnlockedCountryColor(feat.alpha2);
      stroke = 'rgba(255,255,255,0.75)';
      lw = 1.5;
    } else if (isPending) {
      fill = '#d97706';
      stroke = 'rgba(254,243,199,0.85)';
      lw = 1.4;
    } else if (isHovered) {
      fill = '#94a3b8';
      stroke = 'rgba(255,255,255,0.65)';
      lw = 1.4;
    }

    if (isSelected && !isUnlocked && !isPending) {
      fill = '#cbd5e1';
    }

    ctx.beginPath();
    for (const poly of feat.polygons) {
      for (const ring of poly) {
        drawRingPath(ctx, ring, W, H);
      }
    }
    ctx.fillStyle = fill;
    ctx.fill('evenodd');
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  // 3. Draw luminous outer highlight on selected country so it pops unmistakably
  if (opts.selectedCode) {
    const selectedFeatures = features.filter((f) => f.alpha2 === opts.selectedCode);
    for (const feat of selectedFeatures) {
      ctx.beginPath();
      for (const poly of feat.polygons) {
        for (const ring of poly) {
          drawRingPath(ctx, ring, W, H);
        }
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    }
  }
}

export function paintEarthDataMaps(
  roughCanvas: HTMLCanvasElement,
  bumpCanvas: HTMLCanvasElement
) {
  const W = roughCanvas.width;
  const H = roughCanvas.height;
  const rCtx = roughCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  if (!rCtx || !bCtx) return;

  const features = getWorldFeatures();

  // Ocean: smoother glossy water (roughness ~0.34 -> 87/255), sea-level bump (0)
  rCtx.fillStyle = 'rgb(88, 88, 88)';
  rCtx.fillRect(0, 0, W, H);
  bCtx.fillStyle = 'rgb(0, 0, 0)';
  bCtx.fillRect(0, 0, W, H);

  // Land: crisp matte velvet (roughness ~0.88 -> 225/255), raised coastal relief (210)
  rCtx.fillStyle = 'rgb(225, 225, 225)';
  bCtx.fillStyle = 'rgb(210, 210, 210)';

  for (const feat of features) {
    rCtx.beginPath();
    bCtx.beginPath();
    for (const poly of feat.polygons) {
      for (const ring of poly) {
        drawRingPath(rCtx, ring, W, H);
        drawRingPath(bCtx, ring, W, H);
      }
    }
    rCtx.fill('evenodd');
    bCtx.fill('evenodd');
  }
}
