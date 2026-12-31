import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CountryInfo } from '../types';
import { countryCodeToFlag } from '../lib/flags';
import { getUnlockedCountryColor } from '../lib/isoNumeric';
import {
  findCountryCodeAtLatLng,
  getAccurateCountryCoords,
  paintEarthColorCanvas,
  paintEarthDataMaps,
} from '../lib/worldGeo';

interface EarthPassportGlobeProps {
  countries: CountryInfo[];
  selectedCountry: CountryInfo | null;
  completedCodes?: Set<string>;
  pendingCodes?: Set<string>;
  curatedCodes?: Set<string>;
  spinning?: boolean;
  darkTheme?: boolean;
  heightClass?: string;
  onSelectCountry: (country: CountryInfo) => void;
}

const GLOBE_RADIUS = 1.65;
const DEG = Math.PI / 180;

// Reusable module-scoped math helpers (zero GC inside animation loop)
const _vec3 = new THREE.Vector3();
const _targetDir = new THREE.Vector3();
const _currentDir = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);

function latLngToVec3(lat: number, lng: number, radius: number, out: THREE.Vector3): THREE.Vector3 {
  const phi = (lng + 180) * DEG;
  const theta = (90 - lat) * DEG;
  return out.set(
    -radius * Math.sin(theta) * Math.cos(phi),
    radius * Math.cos(theta),
    radius * Math.sin(theta) * Math.sin(phi)
  );
}

function vec3ToLatLng(v: THREE.Vector3): { lat: number; lng: number } {
  const n = _vec3.copy(v).normalize();
  const lat = 90 - Math.acos(Math.max(-1, Math.min(1, n.y))) / DEG;
  const phi = Math.atan2(n.z, -n.x);
  let lng = phi / DEG - 180;
  if (lng < -180) lng += 360;
  if (lng > 180) lng -= 360;
  return { lat, lng };
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const EarthPassportGlobe: React.FC<EarthPassportGlobeProps> = ({
  countries,
  selectedCountry,
  completedCodes = new Set<string>(),
  pendingCodes = new Set<string>(),
  spinning = false,
  darkTheme = false,
  heightClass = 'h-[460px] sm:h-[540px] lg:h-[600px]',
  onSelectCountry,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{
    country: CountryInfo;
    status: 'unlocked' | 'pending' | 'locked';
    x: number;
    y: number;
  } | null>(null);

  // Refs for mutable props so WebGLRenderer initializes ONCE and never tears down on UI updates
  const countriesRef = useRef(countries);
  const selectedRef = useRef(selectedCountry);
  const completedRef = useRef(completedCodes);
  const pendingRef = useRef(pendingCodes);
  const darkRef = useRef(darkTheme);
  const onSelectRef = useRef(onSelectCountry);

  countriesRef.current = countries;
  selectedRef.current = selectedCountry;
  completedRef.current = completedCodes;
  pendingRef.current = pendingCodes;
  darkRef.current = darkTheme;
  onSelectRef.current = onSelectCountry;

  const sceneApiRef = useRef<{
    repaintTexture: (hoveredCode: string | null) => void;
    updatePins: () => void;
    flyToCountry: (country: CountryInfo, extraSpin?: boolean) => void;
    resetView: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 600;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const initialDist = 4.6;
    latLngToVec3(12, 32, initialDist, camera.position);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio environment map for crisp sheen on ocean and brass/gold accents
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Warm/cool 3-point studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(5, 4, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.8);
    rimLight.position.set(-5, 2, -5);
    scene.add(rimLight);

    // OrbitControls — silky smooth drag & zoom
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.8;
    controls.minDistance = 2.65;
    controls.maxDistance = 7.2;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.35;

    // 1. Subtle 3D starfield backdrop
    const starCount = 700;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 14 + Math.random() * 18;
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = Math.random() * Math.PI * 2;
      starPositions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      starPositions[i * 3 + 1] = r * Math.cos(theta);
      starPositions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
      const tint = Math.random();
      if (tint < 0.25) _color.set(0xbfdbfe);
      else if (tint < 0.45) _color.set(0xfef3c7);
      else _color.set(0xe2e8f0);
      starColors[i * 3] = _color.r;
      starColors[i * 3 + 1] = _color.g;
      starColors[i * 3 + 2] = _color.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // 2. High-resolution procedural Earth textures from real world-atlas TopoJSON
    const TEX_W = 2048;
    const TEX_H = 1024;
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = TEX_W;
    colorCanvas.height = TEX_H;

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = 1024;
    roughCanvas.height = 512;
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 1024;
    bumpCanvas.height = 512;
    paintEarthDataMaps(roughCanvas, bumpCanvas);

    paintEarthColorCanvas(colorCanvas, {
      completedCodes: completedRef.current,
      pendingCodes: pendingRef.current,
      selectedCode: selectedRef.current?.code ?? null,
      hoveredCode: null,
      darkTheme: darkRef.current,
    });

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const colorTexture = new THREE.CanvasTexture(colorCanvas);
    colorTexture.colorSpace = THREE.SRGBColorSpace;
    colorTexture.anisotropy = maxAniso;

    const roughnessTexture = new THREE.CanvasTexture(roughCanvas);
    roughnessTexture.anisotropy = maxAniso;

    const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
    bumpTexture.anisotropy = maxAniso;

    // 3. Earth hero sphere
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      map: colorTexture,
      roughnessMap: roughnessTexture,
      roughness: 1.0,
      bumpMap: bumpTexture,
      bumpScale: 0.022,
      metalness: 0.08,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);

    // 4. Fresnel atmospheric halo shell (custom GLSL rim glow)
    const atmosGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.055, 64, 48);
    const atmosMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float rim = 1.0 - max(dot(vNormal, viewDir), 0.0);
          float glow = pow(rim, 3.2) * 0.65;
          gl_FragColor = vec4(uColor, glow);
        }
      `,
      uniforms: {
        uColor: { value: new THREE.Color(0x60a5fa) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    scene.add(atmosMesh);

    // 5. Delicate tilted orbital ring accentuating the passport globe
    const orbitRingGeo = new THREE.TorusGeometry(GLOBE_RADIUS * 1.24, 0.005, 8, 128);
    const orbitRingMat = new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.24,
    });
    const orbitRing = new THREE.Mesh(orbitRingGeo, orbitRingMat);
    orbitRing.rotation.x = Math.PI * 0.42;
    orbitRing.rotation.y = Math.PI * 0.08;
    scene.add(orbitRing);

    // 6. InstancedMesh stamp markers on every country centroid
    const pinGeo = new THREE.SphereGeometry(0.024, 10, 8);
    const pinMat = new THREE.MeshStandardMaterial({
      roughness: 0.35,
      metalness: 0.15,
    });
    const pinInstanced = new THREE.InstancedMesh(pinGeo, pinMat, Math.max(1, countriesRef.current.length));
    pinInstanced.frustumCulled = false;
    scene.add(pinInstanced);

    // 7. Selected country elevated beacon marker group (ring + jewel tip)
    const beaconGroup = new THREE.Group();
    const beaconStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7, roughness: 0.2 })
    );
    beaconStem.position.y = 0.07;
    const beaconHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.1,
      })
    );
    beaconHead.position.y = 0.145;
    const beaconHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.055, 0.078, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    beaconHalo.rotation.x = -Math.PI / 2;
    beaconHalo.position.y = 0.015;
    beaconGroup.add(beaconStem, beaconHead, beaconHalo);
    beaconGroup.visible = false;
    scene.add(beaconGroup);

    const updatePins = () => {
      const list = countriesRef.current;
      const done = completedRef.current;
      const pend = pendingRef.current;
      const sel = selectedRef.current;

      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        const coord = getAccurateCountryCoords(c);
        latLngToVec3(coord.lat, coord.lng, GLOBE_RADIUS + 0.012, _dummy.position);
        const isUnlocked = done.has(c.code);
        const isPending = !isUnlocked && pend.has(c.code);
        const s = isUnlocked ? 1.55 : isPending ? 1.35 : 0.65;
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        pinInstanced.setMatrixAt(i, _dummy.matrix);

        if (isUnlocked) {
          _color.set(getUnlockedCountryColor(c.code));
        } else if (isPending) {
          _color.set(0xf59e0b);
        } else {
          _color.set(0xd1d5db);
        }
        pinInstanced.setColorAt(i, _color);
      }
      pinInstanced.instanceMatrix.needsUpdate = true;
      if (pinInstanced.instanceColor) pinInstanced.instanceColor.needsUpdate = true;
      pinInstanced.computeBoundingSphere();

      if (sel) {
        const coord = getAccurateCountryCoords(sel);
        latLngToVec3(coord.lat, coord.lng, GLOBE_RADIUS + 0.002, _vec3);
        beaconGroup.position.copy(_vec3);
        beaconGroup.quaternion.setFromUnitVectors(_up, _vec3.clone().normalize());
        const isSelUnlocked = done.has(sel.code);
        const isSelPend = !isSelUnlocked && pend.has(sel.code);
        const accent = isSelUnlocked ? getUnlockedCountryColor(sel.code) : isSelPend ? '#f59e0b' : '#ffffff';
        (beaconHead.material as THREE.MeshStandardMaterial).color.set(accent);
        (beaconHead.material as THREE.MeshStandardMaterial).emissive.set(accent);
        (beaconHalo.material as THREE.MeshBasicMaterial).color.set(accent);
        beaconGroup.visible = true;
      } else {
        beaconGroup.visible = false;
      }
    };

    updatePins();

    // Camera transition state
    let flyActive = false;
    let flyTargetLat = 12;
    let flyTargetLng = 32;
    let flyTargetDist = 4.25;
    let spinRemaining = 0;

    // Render scheduling with software-GL pacing guard
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        renderDirty = false;

        let needsMore = false;

        // Smooth camera fly-to transition
        if (flyActive) {
          if (spinRemaining > 0) {
            const step = Math.min(spinRemaining, delta * 9.5);
            spinRemaining -= step;
            _currentDir.copy(camera.position).normalize();
            _currentDir.applyAxisAngle(_up, step);
            camera.position.copy(_currentDir).multiplyScalar(camera.position.length());
            needsMore = true;
          } else {
            latLngToVec3(flyTargetLat, flyTargetLng, flyTargetDist, _targetDir);
            camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetDir.x, 5.2, delta);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetDir.y, 5.2, delta);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetDir.z, 5.2, delta);
            // Keep camera cleanly outside the globe sphere while damping across chords
            const desiredLen = THREE.MathUtils.damp(camera.position.length(), flyTargetDist, 5.2, delta);
            camera.position.setLength(Math.max(controls.minDistance, desiredLen));
            if (camera.position.distanceTo(_targetDir) < 0.025) {
              camera.position.copy(_targetDir);
              flyActive = false;
            } else {
              needsMore = true;
            }
          }
          controls.update();
        } else {
          controls.update();
          if (controls.autoRotate && !isSoftwareGl) {
            needsMore = true;
          }
        }

        // Subtle orbit ring rotation
        orbitRing.rotation.z += delta * 0.04;

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMore) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const repaintTexture = (hoveredCode: string | null) => {
      paintEarthColorCanvas(colorCanvas, {
        completedCodes: completedRef.current,
        pendingCodes: pendingRef.current,
        selectedCode: selectedRef.current?.code ?? null,
        hoveredCode,
        darkTheme: darkRef.current,
      });
      colorTexture.needsUpdate = true;
      requestRender();
    };

    const flyToCountry = (country: CountryInfo, extraSpin = false) => {
      const coord = getAccurateCountryCoords(country);
      flyTargetLat = Math.max(-62, Math.min(62, coord.lat));
      flyTargetLng = coord.lng;
      flyTargetDist = Math.min(Math.max(camera.position.length(), 3.65), 4.6);
      spinRemaining = extraSpin && !isSoftwareGl ? Math.PI * 1.4 : 0;
      flyActive = true;
      controls.autoRotate = false;
      requestRender();
    };

    const resetView = () => {
      flyTargetLat = 14;
      flyTargetLng = 28;
      flyTargetDist = 4.6;
      spinRemaining = 0;
      flyActive = true;
      controls.autoRotate = !isSoftwareGl;
      requestRender();
    };

    sceneApiRef.current = { repaintTexture, updatePins, flyToCountry, resetView };

    // Cancel camera glide immediately when the user drags manually
    controls.addEventListener('start', () => {
      flyActive = false;
      spinRemaining = 0;
      controls.autoRotate = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    // Raycasting for direct country click & hover on the 3D globe
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;
    let lastHoverCheck = 0;
    let lastHoveredCode: string | null = null;

    const getHitCountry = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(earthMesh, false);
      if (!hits.length) return null;
      const { lat, lng } = vec3ToLatLng(hits[0].point);
      const code = findCountryCodeAtLatLng(lat, lng, countriesRef.current);
      if (!code) return null;
      const country = countriesRef.current.find((c) => c.code === code) ?? null;
      return country ? { country, localX: e.clientX - rect.left, localY: e.clientY - rect.top } : null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (moved > 6) return; // Ignore drag gestures
      const hit = getHitCountry(e);
      if (hit) {
        onSelectRef.current(hit.country);
        flyToCountry(hit.country, false);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;
      if (pointerDownPos) return;

      const hit = getHitCountry(e);
      if (hit) {
        renderer.domElement.style.cursor = 'pointer';
        const status: 'unlocked' | 'pending' | 'locked' = completedRef.current.has(hit.country.code)
          ? 'unlocked'
          : pendingRef.current.has(hit.country.code)
          ? 'pending'
          : 'locked';
        setHoveredInfo({
          country: hit.country,
          status,
          x: hit.localX,
          y: hit.localY,
        });
        if (lastHoveredCode !== hit.country.code) {
          lastHoveredCode = hit.country.code;
          repaintTexture(lastHoveredCode);
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredInfo(null);
        if (lastHoveredCode !== null) {
          lastHoveredCode = null;
          repaintTexture(null);
        }
      }
    };

    const onPointerLeave = () => {
      setHoveredInfo(null);
      if (lastHoveredCode !== null) {
        lastHoveredCode = null;
        repaintTexture(null);
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    // Responsive resize observer
    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 600;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Focus immediately if a country is pre-selected
    if (selectedRef.current) {
      const c = getAccurateCountryCoords(selectedRef.current);
      latLngToVec3(c.lat, c.lng, initialDist, camera.position);
      camera.lookAt(0, 0, 0);
      controls.update();
    }

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      starGeo.dispose();
      starMat.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      colorTexture.dispose();
      roughnessTexture.dispose();
      bumpTexture.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      orbitRingGeo.dispose();
      orbitRingMat.dispose();
      pinGeo.dispose();
      pinMat.dispose();
      envTex.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, []);

  // Dynamically repaint unlocked/locked country colors & stamp pins whenever state changes
  useEffect(() => {
    sceneApiRef.current?.repaintTexture(hoveredInfo?.country.code ?? null);
    sceneApiRef.current?.updatePins();
  }, [completedCodes, pendingCodes, selectedCountry?.code, darkTheme, countries]);

  // Smoothly fly camera to selected country when changed via search, list, or Surprise Me
  useEffect(() => {
    if (selectedCountry) {
      sceneApiRef.current?.flyToCountry(selectedCountry, spinning);
    }
  }, [selectedCountry?.code, spinning]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-3xl border border-neutral-200 dark:border-neutral-800 ${heightClass}`}
      style={{
        background: darkTheme
          ? 'radial-gradient(circle at 50% 42%, #132238 0%, #05080f 75%)'
          : 'radial-gradient(circle at 50% 42%, #172a45 0%, #070d18 78%)',
      }}
    >
      {/* Dedicated empty Three.js WebGL mount container */}
      <div
        ref={mountRef}
        className="h-full w-full touch-none select-none"
        role="img"
        aria-label="Interactive 3D Earth globe showing unlocked colorful countries and locked gray countries"
      />

      {/* Crisp solid floating hover label (no backdrop-blur over WebGL) */}
      {hoveredInfo && (
        <div
          className="pointer-events-none absolute z-20 rounded-xl border border-white/15 bg-neutral-950/95 px-3 py-1.5 text-xs text-white shadow-lg"
          style={{
            left: Math.min(Math.max(12, hoveredInfo.x + 14), 480),
            top: Math.max(12, hoveredInfo.y - 38),
          }}
        >
          <span className="font-medium">
            {countryCodeToFlag(hoveredInfo.country.code)} {hoveredInfo.country.name}
          </span>
          <span className="ms-2 font-mono text-[10px] uppercase tracking-wider opacity-80">
            {hoveredInfo.status === 'unlocked'
              ? 'Unlocked'
              : hoveredInfo.status === 'pending'
              ? 'Pending'
              : 'Locked'}
          </span>
        </div>
      )}

      {/* Subtle corner controls (solid surface, zero viewport occlusion) */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-neutral-950/88 px-3 py-1.5 text-[11px] text-neutral-200">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Unlocked ({completedCodes.size})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            Pending ({pendingCodes.size})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-neutral-400" />
            Locked ({Math.max(0, countries.length - completedCodes.size - pendingCodes.size)})
          </span>
        </div>

        <button
          type="button"
          onClick={() => sceneApiRef.current?.resetView()}
          className="pointer-events-auto rounded-xl border border-white/15 bg-neutral-950/88 px-3 py-1.5 text-[11px] font-medium text-neutral-100 transition hover:bg-neutral-800"
        >
          Reset view
        </button>
      </div>
    </div>
  );
};
