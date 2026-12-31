import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Continent, CountryInfo } from '../types';
import { getCountryCoords } from '../lib/countryCoords';
import { countryCodeToFlag } from '../lib/flags';

interface InteractiveWorldGlobeProps {
  countries: CountryInfo[];
  curatedCodes: Set<string>;
  selectedCountry: CountryInfo | null;
  spinning: boolean;
  onSelectCountry: (country: CountryInfo) => void;
  completedCodes?: Set<string>;
  pendingCodes?: Set<string>;
}

const DEG = Math.PI / 180;
const RADIUS = 152;
const CX = 180;
const CY = 180;

// Simplified crisp continent outlines (lat, lng) for orthographic globe rendering
const CONTINENT_POLYGONS: { name: Continent; pts: [number, number][] }[] = [
  {
    name: 'North America',
    pts: [
      [70, -162], [70, -128], [62, -95], [58, -64], [46, -60],
      [35, -75], [25, -80], [28, -90], [22, -97], [15, -88],
      [8, -79], [16, -93], [22, -106], [32, -117], [42, -124],
      [54, -132], [60, -150],
    ],
  },
  {
    name: 'South America',
    pts: [
      [11, -74], [9, -62], [2, -50], [-6, -35], [-18, -39],
      [-32, -52], [-42, -64], [-55, -67], [-46, -74], [-28, -71],
      [-12, -77], [-2, -81], [6, -77],
    ],
  },
  {
    name: 'Europe',
    pts: [
      [37, -9], [43, -9], [48, -4], [52, 4], [56, 8], [60, 5],
      [68, 15], [70, 28], [64, 30], [56, 28], [46, 30], [41, 28],
      [38, 24], [40, 18], [44, 12], [43, 5], [37, -2],
    ],
  },
  {
    name: 'Africa',
    pts: [
      [35, -6], [37, 10], [31, 32], [21, 37], [12, 44], [11, 51],
      [0, 42], [-15, 40], [-28, 32], [-34, 24], [-34, 18], [-22, 14],
      [-5, 12], [4, 9], [5, -4], [12, -17], [22, -17], [30, -10],
    ],
  },
  {
    name: 'Asia',
    pts: [
      [42, 28], [55, 30], [66, 40], [72, 75], [72, 120], [67, 165],
      [58, 160], [50, 141], [40, 129], [36, 121], [30, 122], [22, 114],
      [14, 109], [8, 105], [13, 100], [1, 104], [16, 97], [22, 91],
      [14, 80], [8, 77], [19, 73], [24, 67], [26, 56], [13, 45],
      [21, 40], [31, 34], [36, 36], [41, 29],
    ],
  },
  {
    name: 'Oceania',
    pts: [
      [-12, 130], [-14, 137], [-11, 142], [-20, 149], [-28, 153],
      [-37, 149], [-35, 137], [-32, 124], [-34, 115], [-23, 114],
      [-15, 123],
    ],
  },
];

function project(
  lat: number,
  lng: number,
  rotLng: number,
  rotLat: number
): { x: number; y: number; visible: boolean; z: number } {
  const phi = lat * DEG;
  const lambda = (lng - rotLng) * DEG;
  const phi0 = rotLat * DEG;

  const cosC = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda);
  const x = CX + RADIUS * Math.cos(phi) * Math.sin(lambda);
  const y = CY - RADIUS * (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lambda));
  return { x, y, visible: cosC >= 0, z: cosC };
}

function normalizeLng(lng: number): number {
  let n = ((lng + 180) % 360 + 360) % 360 - 180;
  return n;
}

export const InteractiveWorldGlobe: React.FC<InteractiveWorldGlobeProps> = ({
  countries,
  curatedCodes,
  selectedCountry,
  spinning,
  onSelectCountry,
  completedCodes,
  pendingCodes,
}) => {
  const [rot, setRot] = useState<{ lat: number; lng: number }>({ lat: 14, lng: 28 });
  const dragRef = useRef<{ x: number; y: number; lat: number; lng: number } | null>(null);
  const animRef = useRef<number | null>(null);

  // Smoothly animate globe rotation to center on selectedCountry
  useEffect(() => {
    if (!selectedCountry) return;
    const target = getCountryCoords(selectedCountry.code, selectedCountry.continent);
    const startLat = rot.lat;
    const startLng = rot.lng;
    let deltaLng = normalizeLng(target.lng - startLng);
    if (spinning) {
      deltaLng += deltaLng >= 0 ? 360 : -360;
    }
    const targetLat = Math.max(-55, Math.min(55, target.lat));
    const startTime = performance.now();
    const duration = spinning ? 1150 : 650;

    if (animRef.current) cancelAnimationFrame(animRef.current);

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // easeOutCubic
      const ease = 1 - Math.pow(1 - t, 3);
      setRot({
        lat: startLat + (targetLat - startLat) * ease,
        lng: normalizeLng(startLng + deltaLng * ease),
      });
      if (t < 1) {
        animRef.current = requestAnimationFrame(step);
      }
    };
    animRef.current = requestAnimationFrame(step);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCountry?.code, spinning]);

  // Subtle ambient rotation when idle before any drag
  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, lat: rot.lat, lng: rot.lng };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setRot({
      lng: normalizeLng(dragRef.current.lng - dx * 0.45),
      lat: Math.max(-60, Math.min(60, dragRef.current.lat + dy * 0.35)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  // Graticule meridians and parallels
  const graticulePaths = useMemo(() => {
    const paths: string[] = [];
    for (let lng = -180; lng < 180; lng += 30) {
      let d = '';
      let penDown = false;
      for (let lat = -80; lat <= 80; lat += 6) {
        const p = project(lat, lng, rot.lng, rot.lat);
        if (p.visible) {
          d += `${penDown ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          penDown = true;
        } else {
          penDown = false;
        }
      }
      if (d) paths.push(d);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      let d = '';
      let penDown = false;
      for (let lng = -180; lng <= 180; lng += 6) {
        const p = project(lat, lng, rot.lng, rot.lat);
        if (p.visible) {
          d += `${penDown ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          penDown = true;
        } else {
          penDown = false;
        }
      }
      if (d) paths.push(d);
    }
    return paths;
  }, [rot.lat, rot.lng]);

  // Projected continent silhouettes
  const landPaths = useMemo(() => {
    return CONTINENT_POLYGONS.map((poly) => {
      const projected = poly.pts.map(([lat, lng]) => project(lat, lng, rot.lng, rot.lat));
      const anyVisible = projected.some((p) => p.visible);
      if (!anyVisible) return null;
      // Clamp back-hemisphere points cleanly to sphere rim so polygons stay crisp
      const pts = poly.pts.map(([lat, lng]) => {
        const p = project(lat, lng, rot.lng, rot.lat);
        if (p.visible) return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        const dx = p.x - CX;
        const dy = p.y - CY;
        const len = Math.hypot(dx, dy) || 1;
        return `${(CX + (dx / len) * RADIUS).toFixed(1)},${(CY + (dy / len) * RADIUS).toFixed(1)}`;
      });
      return { name: poly.name, d: `M${pts.join('L')}Z` };
    }).filter((x): x is { name: Continent; d: string } => Boolean(x));
  }, [rot.lat, rot.lng]);

  // Interactive pins for curated, verified, pending, or selected countries
  const visiblePins = useMemo(() => {
    const pins = countries
      .filter(
        (c) =>
          curatedCodes.has(c.code) ||
          completedCodes?.has(c.code) ||
          pendingCodes?.has(c.code) ||
          c.code === selectedCountry?.code
      )
      .map((c) => {
        const coord = getCountryCoords(c.code, c.continent);
        const p = project(coord.lat, coord.lng, rot.lng, rot.lat);
        return { country: c, ...p };
      })
      .filter((item) => item.visible)
      .sort((a, b) => a.z - b.z);
    return pins;
  }, [countries, curatedCodes, completedCodes, pendingCodes, selectedCountry?.code, rot.lat, rot.lng]);

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative w-full max-w-[360px]">
        <svg
          viewBox="0 0 360 360"
          className="h-auto w-full touch-none select-none cursor-grab active:cursor-grabbing"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="img"
          aria-label="Interactive rotating world globe. Drag to spin or click a country pin."
        >
          <defs>
            <radialGradient id="mh-globe-ocean" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.06" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.16" />
            </radialGradient>
            <clipPath id="mh-globe-clip">
              <circle cx={CX} cy={CY} r={RADIUS} />
            </clipPath>
          </defs>

          {/* Outer halo ring */}
          <circle
            cx={CX}
            cy={CY}
            r={RADIUS + 10}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeDasharray="3 6"
          />

          {/* Sphere base */}
          <circle
            cx={CX}
            cy={CY}
            r={RADIUS}
            className="fill-neutral-100 text-neutral-900 dark:fill-neutral-900 dark:text-neutral-100"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="1.2"
          />
          <circle
            cx={CX}
            cy={CY}
            r={RADIUS}
            fill="url(#mh-globe-ocean)"
            className="text-neutral-950 dark:text-white pointer-events-none"
          />

          <g clipPath="url(#mh-globe-clip)">
            {/* Graticule grid */}
            {graticulePaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.1"
                strokeWidth="0.7"
                className="text-neutral-700 dark:text-neutral-300"
              />
            ))}

            {/* Continent landmasses */}
            {landPaths.map((land) => {
              const isSelectedCont = selectedCountry?.continent === land.name;
              return (
                <path
                  key={land.name}
                  d={land.d}
                  className={
                    isSelectedCont
                      ? 'fill-neutral-900/90 stroke-white/60 dark:fill-neutral-100/90 dark:stroke-neutral-950/60 transition-colors duration-300'
                      : 'fill-neutral-400/55 stroke-white/40 dark:fill-neutral-700/75 dark:stroke-neutral-950/40 transition-colors duration-300'
                  }
                  strokeWidth="0.8"
                />
              );
            })}

            {/* Country pins */}
            {visiblePins.map(({ country, x, y }) => {
              const active = selectedCountry?.code === country.code;
              const isCompleted = completedCodes?.has(country.code);
              const isPending = pendingCodes?.has(country.code);
              return (
                <g
                  key={country.code}
                  transform={`translate(${x}, ${y})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCountry(country);
                  }}
                  className="cursor-pointer"
                >
                  {active && (
                    <circle
                      r="12"
                      className="fill-neutral-950/15 dark:fill-white/20 animate-ping"
                    />
                  )}
                  <circle
                    r={active ? 6.5 : isCompleted ? 5.2 : isPending ? 4.8 : 3.8}
                    className={
                      isCompleted
                        ? 'fill-emerald-600 stroke-white dark:fill-emerald-400 dark:stroke-neutral-950'
                        : isPending
                        ? 'fill-amber-500 stroke-white dark:fill-amber-400 dark:stroke-neutral-950'
                        : active
                        ? 'fill-neutral-950 stroke-white dark:fill-white dark:stroke-neutral-950'
                        : 'fill-white stroke-neutral-950 hover:fill-neutral-950 dark:fill-neutral-950 dark:stroke-white'
                    }
                    strokeWidth={active ? 2 : 1.4}
                  />
                  {active && (
                    <g transform="translate(0, -16)">
                      <rect
                        x="-48"
                        y="-13"
                        width="96"
                        height="20"
                        rx="6"
                        className="fill-neutral-950/92 dark:fill-white/95"
                      />
                      <text
                        textAnchor="middle"
                        y="1"
                        className="fill-white text-[9.5px] font-medium dark:fill-neutral-950"
                      >
                        {countryCodeToFlag(country.code)} {country.name.slice(0, 12)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <p className="mt-2 text-center text-[11px] text-neutral-500 dark:text-neutral-400">
        Drag to spin the globe · Click any pin or press Surprise Me
      </p>
    </div>
  );
};
