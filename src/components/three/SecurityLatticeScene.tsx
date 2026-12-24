import { MutableRefObject, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { useDeviceCapabilities } from '../../hooks/useDeviceCapabilities';

export type ThemeMode = 'dark' | 'light';

interface SceneProps {
  theme: ThemeMode;
  scrollProgressRef: MutableRefObject<number>;
  exploded: boolean;
  isMobile: boolean;
  dragDeltaRef: MutableRefObject<{ yaw: number; pitch: number; velX: number; velY: number }>;
  pointerNormRef: MutableRefObject<{ x: number; y: number }>;
}

const PALETTES = {
  dark: {
    shellEdge: '#94A3B8',
    shellFace: '#1A2332',
    coreFill: '#243044',
    coreEdge: '#E2E8F0',
    accent: '#F97316',
    ringPrimary: '#64748B',
    ringSecondary: '#94A3B8',
    particles: '#94A3B8',
    keyLight: '#F8FAFC',
    fillLight: '#60A5FA',
    rimLight: '#F97316',
    ambient: 0.45,
    shellOpacity: 0.34,
    faceOpacity: 0.14,
  },
  light: {
    shellEdge: '#64748B',
    shellFace: '#E2E8F0',
    coreFill: '#CBD5E1',
    coreEdge: '#475569',
    accent: '#D94E0A',
    ringPrimary: '#64748B',
    ringSecondary: '#94A3B8',
    particles: '#64748B',
    keyLight: '#FFFFFF',
    fillLight: '#E2E8F0',
    rimLight: '#EA580C',
    ambient: 1.05,
    shellOpacity: 0.28,
    faceOpacity: 0.14,
  },
} as const;

// Smooth keyframe interpolation across scroll progress [0..1]
function sampleChoreography(progress: number, isMobile: boolean) {
  // Desktop positions keep focal lattice framing whitespace opposite text blocks
  const stops = isMobile
    ? [
        { p: 0.0, x: 0.35, y: 0.1, z: -2.4, scale: 0.64, expand: 0.0 },
        { p: 0.25, x: 0.45, y: 0.05, z: -2.9, scale: 0.58, expand: 0.18 },
        { p: 0.52, x: -0.35, y: -0.05, z: -2.7, scale: 0.64, expand: 0.4 },
        { p: 0.78, x: 0.35, y: 0.05, z: -3.0, scale: 0.58, expand: 0.22 },
        { p: 1.0, x: 0.25, y: 0.1, z: -2.8, scale: 0.6, expand: 0.12 },
      ]
    : [
        { p: 0.0, x: 2.38, y: -0.05, z: -0.25, scale: 0.96, expand: 0.0 },
        { p: 0.24, x: 2.68, y: 0.12, z: -1.1, scale: 0.86, expand: 0.22 },
        { p: 0.48, x: -2.55, y: -0.08, z: -0.8, scale: 0.9, expand: 0.48 },
        { p: 0.74, x: 2.65, y: -0.1, z: -1.15, scale: 0.84, expand: 0.24 },
        { p: 1.0, x: 2.35, y: 0.04, z: -0.85, scale: 0.9, expand: 0.15 },
      ];

  const clamped = Math.max(0, Math.min(1, progress));
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (clamped >= a.p && clamped <= b.p) {
      const localT = (clamped - a.p) / (b.p - a.p || 1);
      // Smoothstep easing
      const t = localT * localT * (3 - 2 * localT);
      return {
        x: THREE.MathUtils.lerp(a.x, b.x, t),
        y: THREE.MathUtils.lerp(a.y, b.y, t),
        z: THREE.MathUtils.lerp(a.z, b.z, t),
        scale: THREE.MathUtils.lerp(a.scale, b.scale, t),
        expand: THREE.MathUtils.lerp(a.expand, b.expand, t),
      };
    }
  }
  return stops[0];
}

function SecurityLatticeCore({
  theme,
  scrollProgressRef,
  exploded,
  isMobile,
  dragDeltaRef,
  pointerNormRef,
}: SceneProps) {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const outerShellRef = useRef<THREE.Group>(null);
  const midCageRef = useRef<THREE.Group>(null);
  const innerCoreRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Group>(null);
  const ringBRef = useRef<THREE.Group>(null);
  const ringCRef = useRef<THREE.Group>(null);
  const nodesRef = useRef<THREE.InstancedMesh>(null);
  const orbiterRef = useRef<THREE.InstancedMesh>(null);
  const dustRef = useRef<THREE.Points>(null);

  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.PointLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);

  // Materials refs for smooth dark/light color lerping
  const shellEdgeMatRef = useRef<THREE.LineBasicMaterial>(null);
  const shellFaceMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const coreFillMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const coreEdgeMatRef = useRef<THREE.LineBasicMaterial>(null);
  const ringAMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ringBMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const accentMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const dustMatRef = useRef<THREE.PointsMaterial>(null);
  const linkMatRef = useRef<THREE.LineBasicMaterial>(null);

  // Reusable color targets (zero GC allocation in useFrame)
  const targetColors = useMemo(
    () => ({
      shellEdge: new THREE.Color(),
      shellFace: new THREE.Color(),
      coreFill: new THREE.Color(),
      coreEdge: new THREE.Color(),
      accent: new THREE.Color(),
      ringPrimary: new THREE.Color(),
      ringSecondary: new THREE.Color(),
      particles: new THREE.Color(),
      keyLight: new THREE.Color(),
      fillLight: new THREE.Color(),
      rimLight: new THREE.Color(),
    }),
    [],
  );

  // Build geometries cleanly and dispose on unmount
  const geometries = useMemo(() => {
    const outerIco = new THREE.IcosahedronGeometry(1.75, 1);
    const outerEdges = new THREE.EdgesGeometry(outerIco, 1);

    const midDodeca = new THREE.DodecahedronGeometry(1.18, 0);
    const midEdges = new THREE.EdgesGeometry(midDodeca, 1);

    const innerOcta = new THREE.OctahedronGeometry(0.68, 0);
    const innerEdges = new THREE.EdgesGeometry(innerOcta, 1);

    const nodeGeo = new THREE.IcosahedronGeometry(0.055, 0);
    const orbiterGeo = new THREE.OctahedronGeometry(0.06, 0);

    // Extract 12 unique vertices of an icosahedron (level 0) for policy beacons
    const beaconBase = new THREE.IcosahedronGeometry(1.75, 0);
    const posAttr = beaconBase.attributes.position;
    const uniqueVerts: THREE.Vector3[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const key = `${vx.toFixed(2)},${vy.toFixed(2)},${vz.toFixed(2)}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueVerts.push(new THREE.Vector3(vx, vy, vz));
      }
    }
    beaconBase.dispose();

    // Build radial strut lines from core to outer beacons
    const strutPositions = new Float32Array(uniqueVerts.length * 2 * 3);
    uniqueVerts.forEach((v, idx) => {
      const inner = v.clone().multiplyScalar(0.38);
      const base = idx * 6;
      strutPositions[base] = inner.x;
      strutPositions[base + 1] = inner.y;
      strutPositions[base + 2] = inner.z;
      strutPositions[base + 3] = v.x;
      strutPositions[base + 4] = v.y;
      strutPositions[base + 5] = v.z;
    });
    const strutGeo = new THREE.BufferGeometry();
    strutGeo.setAttribute('position', new THREE.BufferAttribute(strutPositions, 3));

    // Ambient spatial particle field (capped strictly under mobile ceiling)
    const count = isMobile ? 360 : 900;
    const dustPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Deterministic-feeling spread on a thick shell
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const radius = 3.2 + Math.random() * 8.5;
      dustPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      dustPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      dustPositions[i * 3 + 2] = radius * Math.cos(phi) - 1.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));

    return {
      outerIco,
      outerEdges,
      midDodeca,
      midEdges,
      innerOcta,
      innerEdges,
      nodeGeo,
      orbiterGeo,
      uniqueVerts,
      strutGeo,
      dustGeo,
    };
  }, [isMobile]);

  useEffect(() => {
    return () => {
      geometries.outerIco.dispose();
      geometries.outerEdges.dispose();
      geometries.midDodeca.dispose();
      geometries.midEdges.dispose();
      geometries.innerOcta.dispose();
      geometries.innerEdges.dispose();
      geometries.nodeGeo.dispose();
      geometries.orbiterGeo.dispose();
      geometries.strutGeo.dispose();
      geometries.dustGeo.dispose();
    };
  }, [geometries]);

  // Populate static beacon instances once
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (!nodesRef.current) return;
    geometries.uniqueVerts.forEach((v, i) => {
      dummy.position.copy(v);
      dummy.rotation.set(i * 0.4, i * 0.7, 0);
      dummy.scale.setScalar(i % 3 === 0 ? 1.35 : 0.85);
      dummy.updateMatrix();
      nodesRef.current!.setMatrixAt(i, dummy.matrix);
    });
    nodesRef.current.instanceMatrix.needsUpdate = true;
  }, [geometries.uniqueVerts, dummy]);

  const orbiterOffsets = useMemo(
    () => [
      { radius: 2.25, speed: 0.42, phase: 0.0, tiltX: 0.55, tiltZ: 0.2 },
      { radius: 2.25, speed: 0.42, phase: Math.PI, tiltX: 0.55, tiltZ: 0.2 },
      { radius: 2.55, speed: -0.31, phase: 1.1, tiltX: -0.65, tiltZ: 0.85 },
      { radius: 2.55, speed: -0.31, phase: 1.1 + Math.PI, tiltX: -0.65, tiltZ: 0.85 },
      { radius: 2.82, speed: 0.24, phase: 2.2, tiltX: 0.15, tiltZ: -0.75 },
      { radius: 2.82, speed: 0.24, phase: 2.2 + Math.PI, tiltX: 0.15, tiltZ: -0.75 },
    ],
    [],
  );

  useFrame((state, rawDelta) => {
    if (document.hidden) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const p = PALETTES[theme];

    // Update target colors
    targetColors.shellEdge.set(p.shellEdge);
    targetColors.shellFace.set(p.shellFace);
    targetColors.coreFill.set(p.coreFill);
    targetColors.coreEdge.set(p.coreEdge);
    targetColors.accent.set(p.accent);
    targetColors.ringPrimary.set(p.ringPrimary);
    targetColors.ringSecondary.set(p.ringSecondary);
    targetColors.particles.set(p.particles);
    targetColors.keyLight.set(p.keyLight);
    targetColors.fillLight.set(p.fillLight);
    targetColors.rimLight.set(p.rimLight);

    const colorLerp = 1 - Math.exp(-delta * 5.0);
    if (shellEdgeMatRef.current) {
      shellEdgeMatRef.current.color.lerp(targetColors.shellEdge, colorLerp);
      shellEdgeMatRef.current.opacity = THREE.MathUtils.lerp(
        shellEdgeMatRef.current.opacity,
        p.shellOpacity,
        colorLerp,
      );
    }
    if (shellFaceMatRef.current) {
      shellFaceMatRef.current.color.lerp(targetColors.shellFace, colorLerp);
      shellFaceMatRef.current.opacity = THREE.MathUtils.lerp(
        shellFaceMatRef.current.opacity,
        p.faceOpacity,
        colorLerp,
      );
    }
    if (coreFillMatRef.current) {
      coreFillMatRef.current.color.lerp(targetColors.coreFill, colorLerp);
    }
    if (coreEdgeMatRef.current) {
      coreEdgeMatRef.current.color.lerp(targetColors.coreEdge, colorLerp);
    }
    if (ringAMatRef.current) {
      ringAMatRef.current.color.lerp(targetColors.ringPrimary, colorLerp);
    }
    if (ringBMatRef.current) {
      ringBMatRef.current.color.lerp(targetColors.ringSecondary, colorLerp);
    }
    if (accentMatRef.current) {
      accentMatRef.current.color.lerp(targetColors.accent, colorLerp);
      accentMatRef.current.emissive.lerp(targetColors.accent, colorLerp);
    }
    if (dustMatRef.current) {
      dustMatRef.current.color.lerp(targetColors.particles, colorLerp);
    }
    if (linkMatRef.current) {
      linkMatRef.current.color.lerp(targetColors.shellEdge, colorLerp);
    }
    if (keyLightRef.current) {
      keyLightRef.current.color.lerp(targetColors.keyLight, colorLerp);
    }
    if (fillLightRef.current) {
      fillLightRef.current.color.lerp(targetColors.fillLight, colorLerp);
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.lerp(targetColors.rimLight, colorLerp);
    }
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(
        ambientLightRef.current.intensity,
        p.ambient,
        colorLerp,
      );
    }

    // Damped drag inertia
    const drag = dragDeltaRef.current;
    drag.yaw += drag.velX;
    drag.pitch = THREE.MathUtils.clamp(drag.pitch + drag.velY, -0.95, 0.95);
    drag.velX *= 0.93;
    drag.velY *= 0.93;

    // Sample scroll choreography
    const choreo = sampleChoreography(scrollProgressRef.current, isMobile);
    const posLerp = 1 - Math.exp(-delta * 4.2);

    // Subtle pointer camera parallax
    const ptr = pointerNormRef.current;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, ptr.x * 0.35, posLerp * 0.7);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, ptr.y * 0.22, posLerp * 0.7);
    camera.lookAt(0, 0, 0);

    const targetExpand = exploded ? 1.0 : choreo.expand;

    if (rootRef.current) {
      rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, choreo.x, posLerp);
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        choreo.y + Math.sin(t * 0.7) * 0.08,
        posLerp,
      );
      rootRef.current.position.z = THREE.MathUtils.lerp(rootRef.current.position.z, choreo.z, posLerp);

      const s = THREE.MathUtils.lerp(rootRef.current.scale.x, choreo.scale, posLerp);
      rootRef.current.scale.setScalar(s);

      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        drag.yaw + scrollProgressRef.current * Math.PI * 1.15 + ptr.x * 0.22,
        posLerp,
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        drag.pitch + 0.22 + ptr.y * 0.14,
        posLerp,
      );
    }

    // Layered differential rotation & architectural expansion
    if (outerShellRef.current) {
      outerShellRef.current.rotation.y += delta * 0.11;
      outerShellRef.current.rotation.x += delta * 0.04;
      const shellScale = THREE.MathUtils.lerp(
        outerShellRef.current.scale.x,
        1 + targetExpand * 0.32,
        posLerp,
      );
      outerShellRef.current.scale.setScalar(shellScale);
    }

    if (midCageRef.current) {
      midCageRef.current.rotation.y -= delta * 0.18;
      midCageRef.current.rotation.z += delta * 0.09;
      const midScale = THREE.MathUtils.lerp(
        midCageRef.current.scale.x,
        1 + targetExpand * 0.18,
        posLerp,
      );
      midCageRef.current.scale.setScalar(midScale);
    }

    if (innerCoreRef.current) {
      innerCoreRef.current.rotation.y += delta * 0.38;
      innerCoreRef.current.rotation.x -= delta * 0.21;
      const pulse = 1 + Math.sin(t * 2.0) * 0.035;
      innerCoreRef.current.scale.setScalar(pulse);
    }

    if (ringARef.current) {
      ringARef.current.rotation.z += delta * 0.14;
      const rScale = THREE.MathUtils.lerp(ringARef.current.scale.x, 1 + targetExpand * 0.14, posLerp);
      ringARef.current.scale.setScalar(rScale);
    }

    if (ringBRef.current) {
      ringBRef.current.rotation.y -= delta * 0.19;
      const rScale = THREE.MathUtils.lerp(ringBRef.current.scale.x, 1 + targetExpand * 0.24, posLerp);
      ringBRef.current.scale.setScalar(rScale);
    }

    if (ringCRef.current) {
      ringCRef.current.rotation.x += delta * 0.12;
      const rScale = THREE.MathUtils.lerp(ringCRef.current.scale.x, 1 + targetExpand * 0.36, posLerp);
      ringCRef.current.scale.setScalar(rScale);
    }

    // Animate orbiting policy beacons along their calibrated rings
    if (orbiterRef.current) {
      const expandRadius = 1 + targetExpand * 0.22;
      for (let i = 0; i < orbiterOffsets.length; i++) {
        const o = orbiterOffsets[i];
        const angle = t * o.speed + o.phase;
        const r = o.radius * expandRadius;
        const v = new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 0);
        v.applyEuler(new THREE.Euler(o.tiltX, 0, o.tiltZ));
        dummy.position.copy(v);
        dummy.rotation.set(t + i, t * 0.7, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        orbiterRef.current.setMatrixAt(i, dummy.matrix);
      }
      orbiterRef.current.instanceMatrix.needsUpdate = true;
    }

    if (dustRef.current) {
      dustRef.current.rotation.y += delta * 0.015;
      dustRef.current.rotation.x = THREE.MathUtils.lerp(
        dustRef.current.rotation.x,
        ptr.y * 0.06,
        posLerp * 0.4,
      );
    }
  });

  return (
    <>
      {/* Self-contained procedural studio environment (no external HDRI fetch) */}
      <Environment resolution={128} frames={1} environmentIntensity={theme === 'dark' ? 0.55 : 0.75}>
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[5, 5, 5]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={[6, 6, 1]}
          color="#FFFFFF"
        />
        <Lightformer
          form="ring"
          intensity={1.6}
          position={[-5, 2, -4]}
          rotation={[0, Math.PI / 2, 0]}
          scale={5}
          color={theme === 'dark' ? '#94A3B8' : '#E2E8F0'}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          position={[0, -4, 4]}
          rotation={[-Math.PI / 3, 0, 0]}
          scale={[8, 4, 1]}
          color="#F97316"
        />
      </Environment>

      {/* Three-point architectural lighting rig */}
      <ambientLight ref={ambientLightRef} intensity={0.45} />
      <directionalLight ref={keyLightRef} position={[6, 7, 6]} intensity={1.35} />
      <pointLight ref={fillLightRef} position={[-6, 1, 2]} intensity={0.55} distance={20} />
      <pointLight ref={rimLightRef} position={[3, -3, -4]} intensity={1.25} distance={18} />

      {/* Main Zero-Trust Data Lattice Sculpture */}
      <group ref={rootRef}>
        {/* Outer geodesic protective shell */}
        <group ref={outerShellRef}>
          <mesh geometry={geometries.outerIco}>
            <meshPhysicalMaterial
              ref={shellFaceMatRef}
              color={PALETTES[theme].shellFace}
              transparent
              opacity={PALETTES[theme].faceOpacity}
              roughness={0.22}
              metalness={0.65}
              clearcoat={0.6}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
          <lineSegments geometry={geometries.outerEdges}>
            <lineBasicMaterial
              ref={shellEdgeMatRef}
              color={PALETTES[theme].shellEdge}
              transparent
              opacity={PALETTES[theme].shellOpacity}
            />
          </lineSegments>
          <lineSegments geometry={geometries.strutGeo}>
            <lineBasicMaterial
              ref={linkMatRef}
              color={PALETTES[theme].shellEdge}
              transparent
              opacity={0.14}
            />
          </lineSegments>
          {/* Outer vertex security beacons */}
          <instancedMesh
            ref={nodesRef}
            args={[geometries.nodeGeo, undefined, geometries.uniqueVerts.length]}
          >
            <meshStandardMaterial
              ref={accentMatRef}
              color={PALETTES[theme].accent}
              emissive={PALETTES[theme].accent}
              emissiveIntensity={theme === 'dark' ? 1.15 : 0.45}
              roughness={0.28}
              metalness={0.55}
            />
          </instancedMesh>
        </group>

        {/* Mid cryptographic dodecahedral cage */}
        <group ref={midCageRef}>
          <lineSegments geometry={geometries.midEdges}>
            <lineBasicMaterial
              ref={coreEdgeMatRef}
              color={PALETTES[theme].coreEdge}
              transparent
              opacity={0.55}
            />
          </lineSegments>
        </group>

        {/* Inner solid brushed core */}
        <group ref={innerCoreRef}>
          <mesh geometry={geometries.innerOcta}>
            <meshPhysicalMaterial
              ref={coreFillMatRef}
              color={PALETTES[theme].coreFill}
              metalness={0.82}
              roughness={0.24}
              clearcoat={0.8}
              flatShading
            />
          </mesh>
          <mesh scale={0.42}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={PALETTES[theme].accent}
              emissive={PALETTES[theme].accent}
              emissiveIntensity={theme === 'dark' ? 1.6 : 0.7}
              roughness={0.2}
              metalness={0.4}
            />
          </mesh>
        </group>

        {/* Calibrated policy gimbal rings */}
        <group ref={ringARef} rotation={[0.55, 0, 0.2]}>
          <mesh>
            <torusGeometry args={[2.25, 0.011, 12, 120]} />
            <meshStandardMaterial
              ref={ringAMatRef}
              color={PALETTES[theme].ringPrimary}
              metalness={0.8}
              roughness={0.3}
              transparent
              opacity={0.72}
            />
          </mesh>
        </group>

        <group ref={ringBRef} rotation={[-0.65, 0, 0.85]}>
          <mesh>
            <torusGeometry args={[2.55, 0.009, 12, 128]} />
            <meshStandardMaterial
              ref={ringBMatRef}
              color={PALETTES[theme].ringSecondary}
              metalness={0.75}
              roughness={0.35}
              transparent
              opacity={0.46}
            />
          </mesh>
        </group>

        <group ref={ringCRef} rotation={[0.15, 0, -0.75]}>
          <mesh>
            <torusGeometry args={[2.82, 0.007, 8, 128]} />
            <meshBasicMaterial
              color={theme === 'dark' ? '#F97316' : '#D94E0A'}
              transparent
              opacity={theme === 'dark' ? 0.34 : 0.28}
            />
          </mesh>
        </group>

        {/* Orbiting node beacons */}
        <instancedMesh
          ref={orbiterRef}
          args={[geometries.orbiterGeo, undefined, orbiterOffsets.length]}
        >
          <meshStandardMaterial
            color={PALETTES[theme].accent}
            emissive={PALETTES[theme].accent}
            emissiveIntensity={theme === 'dark' ? 1.25 : 0.5}
            roughness={0.2}
            metalness={0.6}
          />
        </instancedMesh>
      </group>

      {/* Ambient spatial dust field */}
      <points ref={dustRef} geometry={geometries.dustGeo}>
        <pointsMaterial
          ref={dustMatRef}
          size={isMobile ? 0.032 : 0.026}
          color={PALETTES[theme].particles}
          transparent
          opacity={theme === 'dark' ? 0.42 : 0.32}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </>
  );
}

function CSSFallbackStage() {
  return (
    <div className="css-fallback-stage" aria-hidden="true">
      <div className="css-fallback-ring" />
    </div>
  );
}

interface SecurityLatticeCanvasProps {
  theme: ThemeMode;
  scrollProgressRef: MutableRefObject<number>;
  exploded: boolean;
}

export function SecurityLatticeScene({
  theme,
  scrollProgressRef,
  exploded,
}: SecurityLatticeCanvasProps) {
  const { webglSupported, isMobile, prefersReducedMotion } = useDeviceCapabilities();
  const dragDeltaRef = useRef({ yaw: -0.25, pitch: 0.08, velX: 0, velY: 0 });
  const pointerNormRef = useRef({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerNormRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNormRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);

      if (isDraggingRef.current) {
        const dx = e.clientX - lastPosRef.current.x;
        const dy = e.clientY - lastPosRef.current.y;
        lastPosRef.current = { x: e.clientX, y: e.clientY };
        dragDeltaRef.current.velX = dx * 0.0055;
        dragDeltaRef.current.velY = dy * 0.0045;
      }
    };

    const onPointerUp = () => {
      isDraggingRef.current = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  if (!webglSupported || prefersReducedMotion) {
    return <CSSFallbackStage />;
  }

  return (
    <WebGLErrorBoundary fallback={<CSSFallbackStage />}>
      <div
        className="scene-backdrop is-interactive"
        aria-hidden="true"
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          isDraggingRef.current = true;
          lastPosRef.current = { x: e.clientX, y: e.clientY };
        }}
      >
        <Canvas
          camera={{ position: [0, 0, 6.4], fov: 42, near: 0.1, far: 50 }}
          dpr={isMobile ? [1, 1.5] : [1, 2]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            outputColorSpace: THREE.SRGBColorSpace,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
        >
          <Suspense fallback={null}>
            <SecurityLatticeCore
              theme={theme}
              scrollProgressRef={scrollProgressRef}
              exploded={exploded}
              isMobile={isMobile}
              dragDeltaRef={dragDeltaRef}
              pointerNormRef={pointerNormRef}
            />
          </Suspense>
        </Canvas>
      </div>
      <div className="scene-vignette" aria-hidden="true" />
    </WebGLErrorBoundary>
  );
}
