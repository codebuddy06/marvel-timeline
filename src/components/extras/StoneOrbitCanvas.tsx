"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Lightformer,
  MeshTransmissionMaterial,
} from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import type { StoneDefinition, StoneState } from "../../../data/stones";

export interface StoneOrbitItem {
  stone: StoneDefinition;
  state: StoneState;
}

interface StoneOrbitCanvasProps {
  items: StoneOrbitItem[];
  focusedIndex: number;
  scrollProgressRef: React.MutableRefObject<number>;
  isVisible: boolean;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  unlockedCount: number;
  onSelectStone: (index: number) => void;
  onSwipeStep: (delta: number) => void;
}

const emptySubscribe = () => () => { };

/** Builds an original 16-facet bipyramid gem geometry (8 equatorial vertices + 2 apices) */
function createSixteenFacetGemGeometry(): THREE.BufferGeometry {
  const segments = 8;
  const radiusX = 0.5;
  const radiusZ = 0.42;
  const height = 0.72;

  const ring: [number, number, number][] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    ring.push([Math.cos(a) * radiusX, 0, Math.sin(a) * radiusZ]);
  }
  const top: [number, number, number] = [0, height, 0];
  const bottom: [number, number, number] = [0, -height, 0];

  const positions: number[] = [];
  for (let i = 0; i < segments; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % segments];
    // Top facet
    positions.push(...top, ...p2, ...p1);
    // Bottom facet
    positions.push(...bottom, ...p1, ...p2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createCoreGeometry(): THREE.BufferGeometry {
  const geo = new THREE.OctahedronGeometry(0.22, 0);
  geo.computeVertexNormals();
  return geo;
}

function createFloorGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, "rgba(255,255,255,0.42)");
    grad.addColorStop(0.45, "rgba(255,255,255,0.12)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function OrbitingSparks({
  color,
  visible,
}: {
  color: string;
  visible: boolean;
}) {
  const pointsRef = useRef<THREE.Points>(null);

  const { geometry, material } = useMemo(() => {
    const count = 200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const theta = i * 2.399963229728653; // golden angle
      const phi = Math.acos(1 - 2 * t);
      const r = 0.72 + ((i * 37) % 100) * 0.0048;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 1.15;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color,
      size: 0.036,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return { geometry: geo, material: mat };
  }, [color]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    if (!pointsRef.current || !visible) return;
    pointsRef.current.rotation.y += delta * 0.45;
    pointsRef.current.rotation.x += delta * 0.18;
  });

  if (!visible) return null;

  return <points ref={pointsRef} geometry={geometry} material={material} />;
}

function StoneMesh({
  item,
  index,
  radius,
  isFocused,
  prefersReducedMotion,
  gemGeo,
  coreGeo,
  onSelect,
}: {
  item: StoneOrbitItem;
  index: number;
  radius: number;
  isFocused: boolean;
  prefersReducedMotion: boolean;
  gemGeo: THREE.BufferGeometry;
  coreGeo: THREE.BufferGeometry;
  onSelect: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const gemRef = useRef<THREE.Mesh>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const angle = (index * Math.PI) / 3;
  const x = Math.sin(angle) * radius;
  const z = Math.cos(angle) * radius;

  const { status, current, target } = item.state;
  const progressRatio = target > 0 ? Math.min(1, current / target) : 0;

  useFrame((state, delta) => {
    if (!groupRef.current || !gemRef.current) return;
    const t = state.clock.elapsedTime;

    const targetScale = isFocused ? 1.35 : 0.86;
    const currentScale = groupRef.current.scale.x;
    const nextScale = THREE.MathUtils.lerp(
      currentScale,
      targetScale,
      Math.min(1, delta * 7)
    );
    groupRef.current.scale.setScalar(nextScale);

    if (!prefersReducedMotion) {
      groupRef.current.position.y = Math.sin(t * 1.4 + index * 1.1) * 0.12;
      gemRef.current.rotation.y += delta * (isFocused ? 0.55 : 0.25);
    } else {
      groupRef.current.position.y = 0;
    }

    if (coreMatRef.current) {
      if (status === "locked") {
        coreMatRef.current.emissiveIntensity = prefersReducedMotion
          ? 0.05
          : 0.04 + Math.sin(t * 7 + index * 2.3) * 0.025;
      } else if (status === "progress") {
        coreMatRef.current.emissiveIntensity = 0.5 + progressRatio * 1.3;
      } else {
        coreMatRef.current.emissiveIntensity = isFocused ? 2.6 : 1.9;
      }
    }
  });

  const shellColor = status === "locked" ? "#2a2d36" : item.stone.colour;
  const lightIntensity =
    status === "locked"
      ? 0.15
      : status === "progress"
        ? 0.7 + progressRatio * 1.4
        : isFocused
          ? 3.2
          : 1.8;

  return (
    <group
      ref={groupRef}
      position={[x, 0, z]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={() => {
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <pointLight
        color={item.stone.colour}
        intensity={lightIntensity}
        distance={4.8}
        decay={2}
      />

      {/* Outer faceted gem shell */}
      <mesh ref={gemRef} geometry={gemGeo}>
        {isFocused ? (
          <MeshTransmissionMaterial
            transmission={0.82}
            thickness={0.75}
            roughness={0.14}
            ior={1.5}
            chromaticAberration={0.03}
            color={shellColor}
            attenuationColor={item.stone.colour}
            attenuationDistance={0.9}
            clearcoat={1}
            clearcoatRoughness={0.12}
          />
        ) : (
          <meshPhysicalMaterial
            transmission={0.62}
            ior={1.5}
            clearcoat={1}
            roughness={0.18}
            color={shellColor}
            attenuationColor={item.stone.colour}
            attenuationDistance={1.1}
            transparent
            opacity={status === "locked" ? 0.65 : 0.92}
          />
        )}
      </mesh>

      {/* Inner emissive core (blooms when in-progress or unlocked) */}
      <mesh geometry={coreGeo}>
        <meshStandardMaterial
          ref={coreMatRef}
          color={status === "locked" ? "#1e2028" : item.stone.colour}
          emissive={status === "locked" ? "#3b3f4c" : item.stone.colour}
          emissiveIntensity={status === "unlocked" ? 2.2 : 0.4}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>

      <OrbitingSparks
        color={item.stone.colour}
        visible={status === "unlocked" && !prefersReducedMotion}
      />
    </group>
  );
}

function OrbitScene({
  items,
  focusedIndex,
  scrollProgressRef,
  isVisible,
  isMobile,
  prefersReducedMotion,
  onSelectStone,
}: {
  items: StoneOrbitItem[];
  focusedIndex: number;
  scrollProgressRef: React.MutableRefObject<number>;
  isVisible: boolean;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  onSelectStone: (index: number) => void;
}) {
  const ringRef = useRef<THREE.Group>(null);
  const { invalidate } = useThree();

  const gemGeo = useMemo(() => createSixteenFacetGemGeometry(), []);
  const coreGeo = useMemo(() => createCoreGeometry(), []);
  const floorTex = useMemo(() => createFloorGlowTexture(), []);

  useEffect(() => {
    return () => {
      gemGeo.dispose();
      coreGeo.dispose();
      floorTex.dispose();
    };
  }, [gemGeo, coreGeo, floorTex]);

  // Demand frameloop driver: invalidate smoothly while visible
  useEffect(() => {
    if (!isVisible) return;
    invalidate();
    if (prefersReducedMotion) return;
    let rafId = 0;
    const loop = () => {
      invalidate();
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [isVisible, prefersReducedMotion, invalidate, focusedIndex]);

  useFrame((_, delta) => {
    if (!ringRef.current) return;
    const targetRot = -(scrollProgressRef.current * (5 * Math.PI)) / 3;
    ringRef.current.rotation.y = THREE.MathUtils.lerp(
      ringRef.current.rotation.y,
      targetRot,
      Math.min(1, delta * 9)
    );
  });

  const radius = isMobile ? 2.15 : 3.0;
  const focusedColor = items[focusedIndex]?.stone.colour ?? "#3b82f6";

  return (
    <>
      <ambientLight intensity={0.28} />

      <Environment resolution={128}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#e2e8f0"
          position={[0, 5, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color={focusedColor}
          position={[-5, 2, 3]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[4, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#cbd5e1"
          position={[5, 1.5, 3]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[4, 6, 1]}
        />
        <Lightformer
          form="ring"
          intensity={0.9}
          color={focusedColor}
          position={[0, -3, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[6, 6, 1]}
        />
      </Environment>

      <group ref={ringRef}>
        {items.map((item, idx) => (
          <StoneMesh
            key={item.stone.id}
            item={item}
            index={idx}
            radius={radius}
            isFocused={idx === focusedIndex}
            prefersReducedMotion={prefersReducedMotion}
            gemGeo={gemGeo}
            coreGeo={coreGeo}
            onSelect={() => onSelectStone(idx)}
          />
        ))}
      </group>

      {/* Soft reflection/glow disc under the ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.35, 0]}>
        <planeGeometry args={[radius * 3.1, radius * 3.1]} />
        <meshBasicMaterial
          map={floorTex}
          color={focusedColor}
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </mesh>

      <EffectComposer multisampling={0}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1}
          intensity={0.75}
        />
      </EffectComposer>
    </>
  );
}

/** 2D Fallback Carousel for no-WebGL or prefers-reduced-motion */
function FallbackGemRow({
  items,
  focusedIndex,
  onSelectStone,
}: {
  items: StoneOrbitItem[];
  focusedIndex: number;
  onSelectStone: (index: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 py-8">
      {items.map(({ stone, state }, idx) => {
        const isFocused = idx === focusedIndex;
        const isLocked = state.status === "locked";
        return (
          <button
            key={stone.id}
            type="button"
            onClick={() => onSelectStone(idx)}
            className={`group relative flex flex-col items-center gap-2 p-3 rounded-xl transition-all duration-300 cursor-pointer ${isFocused ? "scale-110" : "opacity-75 hover:opacity-100"
              }`}
            aria-label={`${stone.name}: ${state.status}`}
          >
            <div
              className="relative grid h-20 w-16 place-items-center transition-transform duration-300"
              style={{
                filter: isLocked
                  ? "grayscale(0.8) brightness(0.45)"
                  : `drop-shadow(0 0 ${isFocused ? 22 : 10}px ${stone.colour})`,
              }}
            >
              <svg viewBox="0 0 64 80" className="h-full w-full">
                <polygon
                  points="32,4 58,28 58,52 32,76 6,52 6,28"
                  fill={isLocked ? "#2a2d36" : stone.colour}
                  fillOpacity={isLocked ? 0.65 : 0.88}
                  stroke="#ffffff"
                  strokeOpacity={isFocused ? 0.75 : 0.25}
                  strokeWidth="1.5"
                />
                <polygon
                  points="32,12 46,30 32,68 18,30"
                  fill="#ffffff"
                  fillOpacity={isLocked ? 0.08 : 0.28}
                />
              </svg>
            </div>
            <span className="text-sm font-medium text-[var(--text)]">
              {stone.name.replace(" Stone", "")}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function StoneOrbitCanvas({
  items,
  focusedIndex,
  scrollProgressRef,
  isVisible,
  isMobile,
  prefersReducedMotion,
  unlockedCount,
  onSelectStone,
  onSwipeStep,
}: StoneOrbitCanvasProps) {
  const [mountReady, setMountReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const webglSupported = useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        const test = document.createElement("canvas");
        return Boolean(
          test.getContext("webgl2") || test.getContext("webgl")
        );
      } catch {
        return false;
      }
    },
    () => true
  );

  // Mount Canvas only when within ~1.5 viewports
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setMountReady(true);
        }
      },
      { rootMargin: "150% 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 36) {
      onSwipeStep(dx < 0 ? 1 : -1);
    }
  };

  const showFallback = !webglSupported || prefersReducedMotion;

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`${unlockedCount} of 6 infinity stones collected`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full h-[320px] sm:h-[420px] lg:h-[480px] touch-pan-y select-none"
    >
      {showFallback ? (
        <div className="flex h-full items-center justify-center">
          <FallbackGemRow
            items={items}
            focusedIndex={focusedIndex}
            onSelectStone={onSelectStone}
          />
        </div>
      ) : mountReady ? (
        <Canvas
          frameloop="demand"
          dpr={[1, 1.75]}
          camera={{
            position: isMobile ? [0, 1.5, 6.2] : [0, 1.7, 6.6],
            fov: 38,
            near: 0.1,
            far: 50,
          }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          className="h-full w-full"
        >
          <OrbitScene
            items={items}
            focusedIndex={focusedIndex}
            scrollProgressRef={scrollProgressRef}
            isVisible={isVisible}
            isMobile={isMobile}
            prefersReducedMotion={prefersReducedMotion}
            onSelectStone={onSelectStone}
          />
        </Canvas>
      ) : null}
    </div>
  );
}
