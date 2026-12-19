import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { CityLocation, CityQuickSummary, TempUnit } from '../../types/weather';
import { formatTemp } from '../../utils/units';

interface InteractiveGlobeProps {
  cities: CityLocation[];
  selectedCity: CityLocation;
  citySummaries?: Record<string, CityQuickSummary>;
  tempUnit?: TempUnit;
  onSelectCity: (city: CityLocation) => void;
  reducedMotion?: boolean;
}

function getTempPinColor(tempC?: number): string {
  if (tempC === undefined) return '#82C9E8';
  if (tempC >= 25) return '#F2B879';
  if (tempC <= 8) return '#78DCEB';
  return '#82C9E8';
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * Compact dark-glass SVG fallback if WebGL is unavailable or fails to initialize.
 */
function StaticGlobeFallback({
  cities,
  selectedCity,
  onSelectCity,
}: Omit<InteractiveGlobeProps, 'reducedMotion'>) {
  return (
    <div className="relative flex h-[168px] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#0B1419]/60">
      <svg viewBox="0 0 220 120" className="h-full w-full p-3" aria-label="Interactive world map">
        <defs>
          <radialGradient id="aeris-globe-fallback" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#243138" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#0B1419" stopOpacity="0.2" />
          </radialGradient>
        </defs>
        <ellipse cx="110" cy="60" rx="98" ry="52" fill="url(#aeris-globe-fallback)" stroke="rgba(130,201,232,0.25)" strokeWidth="0.8" />
        <line x1="12" y1="60" x2="208" y2="60" stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" strokeDasharray="3 3" />
        <line x1="110" y1="8" x2="110" y2="112" stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" strokeDasharray="3 3" />
        {cities.map((city) => {
          const x = 110 + (city.longitude / 180) * 90;
          const y = 60 - (city.latitude / 90) * 44;
          const active = city.id === selectedCity.id;
          return (
            <g
              key={city.id}
              onClick={() => onSelectCity(city)}
              className="cursor-pointer"
              role="button"
              aria-label={`Select ${city.name}`}
            >
              {active && <circle cx={x} cy={y} r="7" fill="rgba(242,184,121,0.24)" />}
              <circle
                cx={x}
                cy={y}
                r={active ? 3.5 : 2.5}
                fill={active ? '#F2B879' : '#82C9E8'}
              />
            </g>
          );
        })}
      </svg>
      <span className="pointer-events-none absolute bottom-2 left-3 text-[10px] tracking-wide text-[#74848B]">
        Static view (WebGL unavailable)
      </span>
    </div>
  );
}

/**
 * Compact Three.js 3D atmospheric globe with glowing city pins, smooth drag rotation,
 * raycasted hover/click selection, and zero external texture dependencies.
 */
export function InteractiveGlobe({
  cities,
  selectedCity,
  citySummaries = {},
  tempUnit = 'C',
  onSelectCity,
  reducedMotion = false,
}: InteractiveGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglOk, setWebglOk] = useState<boolean>(() => isWebGLAvailable());
  const [hoveredCity, setHoveredCity] = useState<CityLocation | null>(null);
  const onSelectRef = useRef(onSelectCity);
  onSelectRef.current = onSelectCity;
  const summariesRef = useRef(citySummaries);
  summariesRef.current = citySummaries;

  // Deduplicate all world city pins cleanly
  const uniqueCities = useMemo(() => {
    const map = new Map<string, CityLocation>();
    map.set(selectedCity.id, selectedCity);
    cities.forEach((c) => map.set(c.id, c));
    return Array.from(map.values());
  }, [cities, selectedCity]);

  const citiesRef = useRef(uniqueCities);
  citiesRef.current = uniqueCities;
  const selectedIdRef = useRef(selectedCity.id);
  selectedIdRef.current = selectedCity.id;

  useEffect(() => {
    if (!webglOk) return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      setWebglOk(false);
      return;
    }

    const width = container.clientWidth || 228;
    const height = container.clientHeight || 168;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.z = 3.85;

    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const radius = 1.05;

    // Core dark glass sphere
    const sphereGeo = new THREE.SphereGeometry(radius, 40, 40);
    const sphereMat = new THREE.MeshPhongMaterial({
      color: new THREE.Color('#0E1B23'),
      emissive: new THREE.Color('#0B1419'),
      emissiveIntensity: 0.45,
      specular: new THREE.Color('#82C9E8'),
      shininess: 18,
      transparent: true,
      opacity: 0.94,
    });
    globeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

    // Delicate latitude/longitude wireframe lattice
    const wireGeo = new THREE.SphereGeometry(radius + 0.004, 24, 14);
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#82C9E8'),
      wireframe: true,
      transparent: true,
      opacity: 0.08,
    });
    globeGroup.add(new THREE.Mesh(wireGeo, wireMat));

    // Procedural continent-like atmospheric dot-field on a canvas texture (crisp & zero external load)
    const texCanvas = document.createElement('canvas');
    texCanvas.width = 512;
    texCanvas.height = 256;
    const ctx = texCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 512, 256);
      // Soft equatorial glow bands & subtle stylized landmass silhouettes via deterministic arcs
      const drawBand = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
        g.addColorStop(0, `rgba(130, 201, 232, ${alpha})`);
        g.addColorStop(1, 'rgba(130, 201, 232, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      // Approximate globe landmass regions for atmospheric depth
      drawBand(118, 86, 46, 28, 0.24); // North America
      drawBand(162, 162, 22, 34, 0.2); // South America
      drawBand(268, 80, 34, 22, 0.26); // Europe
      drawBand(276, 144, 30, 36, 0.22); // Africa
      drawBand(355, 86, 56, 30, 0.24); // Asia
      drawBand(422, 174, 24, 16, 0.2); // Australia

      // Subtle latitude ticks
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let y = 32; y < 256; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
    }
    const surfaceTex = new THREE.CanvasTexture(texCanvas);
    const overlayGeo = new THREE.SphereGeometry(radius + 0.008, 40, 40);
    const overlayMat = new THREE.MeshBasicMaterial({
      map: surfaceTex,
      transparent: true,
      depthWrite: false,
    });
    globeGroup.add(new THREE.Mesh(overlayGeo, overlayMat));

    // Atmospheric Fresnel rim halo
    const haloGeo = new THREE.SphereGeometry(radius * 1.13, 36, 36);
    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8);
          gl_FragColor = vec4(0.51, 0.79, 0.91, intensity * 0.65);
        }
      `,
    });
    scene.add(new THREE.Mesh(haloGeo, haloMat));

    // Lights
    scene.add(new THREE.AmbientLight('#82C9E8', 0.65));
    const keyLight = new THREE.DirectionalLight('#F2B879', 0.95);
    keyLight.position.set(3, 2, 3);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#78DCEB', 0.5);
    rimLight.position.set(-3, -1, -2);
    scene.add(rimLight);

    // Markers group
    const markersGroup = new THREE.Group();
    globeGroup.add(markersGroup);
    const markerMeshes: Array<{ mesh: THREE.Mesh; ring: THREE.Mesh; city: CityLocation }> = [];

    const rebuildMarkers = () => {
      while (markersGroup.children.length > 0) {
        const child = markersGroup.children[0];
        markersGroup.remove(child);
      }
      markerMeshes.length = 0;

      const pinGeoSelected = new THREE.SphereGeometry(0.036, 12, 12);
      const pinGeo = new THREE.SphereGeometry(0.019, 8, 8);
      const ringGeo = new THREE.RingGeometry(0.052, 0.072, 24);

      citiesRef.current.forEach((city) => {
        const isSelected = city.id === selectedIdRef.current;
        const pos = latLonToVec3(city.latitude, city.longitude, radius + (isSelected ? 0.028 : 0.018));
        const tempC = summariesRef.current[city.id]?.temperature;
        const color = isSelected ? '#F2B879' : getTempPinColor(tempC);

        const mesh = new THREE.Mesh(
          isSelected ? pinGeoSelected : pinGeo,
          new THREE.MeshBasicMaterial({ color: new THREE.Color(color) })
        );
        mesh.position.copy(pos);
        mesh.userData = { city };
        markersGroup.add(mesh);

        if (isSelected) {
          const ring = new THREE.Mesh(
            ringGeo,
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(color),
              transparent: true,
              opacity: 0.8,
              side: THREE.DoubleSide,
            })
          );
          ring.position.copy(pos);
          ring.lookAt(pos.clone().multiplyScalar(2));
          markersGroup.add(ring);
          markerMeshes.push({ mesh, ring, city });
        } else {
          markerMeshes.push({ mesh, ring: mesh, city });
        }
      });
    };

    rebuildMarkers();

    // Rotate initially toward selected city
    const focusLon = ((-selectedCity.longitude - 90) * Math.PI) / 180;
    globeGroup.rotation.y = focusLon;
    globeGroup.rotation.x = Math.max(-0.55, Math.min(0.55, (selectedCity.latitude * Math.PI) / 280));

    // Pointer drag & click raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let movedDistance = 0;
    let lastX = 0;
    let lastY = 0;
    let targetRotY = globeGroup.rotation.y;
    let targetRotX = globeGroup.rotation.x;

    const getPointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      isDragging = true;
      movedDistance = 0;
      lastX = ev.clientX;
      lastY = ev.clientY;
      renderer.domElement.setPointerCapture(ev.pointerId);
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (isDragging) {
        const dx = ev.clientX - lastX;
        const dy = ev.clientY - lastY;
        movedDistance += Math.abs(dx) + Math.abs(dy);
        lastX = ev.clientX;
        lastY = ev.clientY;
        targetRotY += dx * 0.009;
        targetRotX = Math.max(-0.75, Math.min(0.75, targetRotX + dy * 0.007));
        return;
      }

      getPointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(markerMeshes.map((m) => m.mesh));
      if (hits.length > 0) {
        const city = hits[0].object.userData.city as CityLocation;
        setHoveredCity(city);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredCity(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (isDragging && movedDistance < 6) {
        getPointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(markerMeshes.map((m) => m.mesh));
        if (hits.length > 0) {
          const city = hits[0].object.userData.city as CityLocation;
          onSelectRef.current(city);
        }
      }
      isDragging = false;
      try {
        renderer.domElement.releasePointerCapture(ev.pointerId);
      } catch {
        // Ignore if not captured
      }
    };

    const onPointerLeave = () => {
      isDragging = false;
      setHoveredCity(null);
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 228;
      const h = container.clientHeight || 168;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!isDragging && !reducedMotion) {
        targetRotY += 0.0014;
      }

      globeGroup.rotation.y += (targetRotY - globeGroup.rotation.y) * 0.08;
      globeGroup.rotation.x += (targetRotX - globeGroup.rotation.x) * 0.08;

      // Subtle breathing pulse on selected pin ring
      markerMeshes.forEach(({ ring, city }) => {
        if (city.id === selectedIdRef.current && !reducedMotion) {
          const s = 1 + Math.sin(t * 2.6) * 0.28;
          ring.scale.set(s, s, 1);
        } else {
          ring.scale.set(1, 1, 1);
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
      sphereGeo.dispose();
      sphereMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      overlayGeo.dispose();
      overlayMat.dispose();
      surfaceTex.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      renderer.dispose();
      if (dom.parentElement === container) {
        container.removeChild(dom);
      }
    };
    // Rebuild cleanly when city set or selected city changes for accurate pin highlights
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webglOk, reducedMotion, uniqueCities.map((c) => c.id).join('|'), selectedCity.id]);

  if (!webglOk) {
    return (
      <StaticGlobeFallback
        cities={uniqueCities}
        selectedCity={selectedCity}
        onSelectCity={onSelectCity}
      />
    );
  }

  return (
    <div className="relative h-[168px] w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#0E1920]/70 to-[#0B1419]/80">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Interactive 3D weather globe — drag to rotate or click a city marker"
        role="region"
      />
      <div className="pointer-events-none absolute inset-x-3 bottom-2 flex items-center justify-between text-[10px] text-[#74848B]">
        <span className="truncate">
          {hoveredCity ? (
            <span className="font-medium text-[#F4F6F7]">
              {hoveredCity.name}
              {citySummaries[hoveredCity.id]
                ? ` · ${formatTemp(citySummaries[hoveredCity.id].temperature, tempUnit)}`
                : ''}
            </span>
          ) : (
            'Drag · Click any pin'
          )}
        </span>
        <span className="shrink-0 text-[#82C9E8]/80">{uniqueCities.length} global</span>
      </div>
    </div>
  );
}
