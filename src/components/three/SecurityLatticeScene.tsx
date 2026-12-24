import { type CSSProperties, type MutableRefObject, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer } from '@react-three/drei';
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
    frame: '#64748B',
    armor: '#1E2736',
    glass: '#141C29',
    edge: '#CBD5E1',
    matrix: '#64748B',
    lockBody: '#E2E8F0',
    bracket: '#CBD5E1',
    accent: '#F97316',
    packet: '#94A3B8',
    ring: '#475569',
    keyLight: '#F8FAFC',
    fillLight: '#60A5FA',
    rimLight: '#F97316',
    ambient: 0.65,
    glassOpacity: 0.34,
    edgeOpacity: 0.62,
  },
  light: {
    frame: '#475569',
    armor: '#DCE3EC',
    glass: '#EEF2F7',
    edge: '#334155',
    matrix: '#64748B',
    lockBody: '#1E293B',
    bracket: '#1E293B',
    accent: '#D94E0A',
    packet: '#475569',
    ring: '#94A3B8',
    keyLight: '#FFFFFF',
    fillLight: '#E2E8F0',
    rimLight: '#EA580C',
    ambient: 1.05,
    glassOpacity: 0.42,
    edgeOpacity: 0.38,
  },
} as const;

// Symmetrical, architectural security shield silhouette
function createShieldShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  const w = 1.24 * scale;
  const topY = 1.48 * scale;
  const midY = 0.22 * scale;
  const botY = -1.62 * scale;
  const shoulderY = 1.12 * scale;

  s.moveTo(0, topY);
  s.quadraticCurveTo(w * 0.55, topY - 0.04 * scale, w, shoulderY);
  s.bezierCurveTo(w * 1.04, midY + 0.14 * scale, w * 0.72, botY + 0.72 * scale, 0, botY);
  s.bezierCurveTo(-w * 0.72, botY + 0.72 * scale, -w * 1.04, midY + 0.14 * scale, -w, shoulderY);
  s.quadraticCurveTo(-w * 0.55, topY - 0.04 * scale, 0, topY);
  return s;
}

// Hollow outer frame rim (outer shield minus inner cutout)
function createShieldFrameShape(outerScale = 1.02, innerScale = 0.87): THREE.Shape {
  const outer = createShieldShape(outerScale);
  const inner = createShieldShape(innerScale);
  const hole = new THREE.Path(inner.getPoints(48).reverse());
  outer.holes.push(hole);
  return outer;
}

// Rounded padlock body shape
function createPadlockBodyShape(): THREE.Shape {
  const s = new THREE.Shape();
  const hw = 0.31;
  const hh = 0.26;
  const r = 0.065;

  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

// Precision extruded developer code angle bracket "<" (mirror X for ">")
function createAngleBracketShape(): THREE.Shape {
  const s = new THREE.Shape();
  const thick = 0.15;
  const halfH = 0.62;
  const spanX = 0.42;

  // Crisp chevron polygon pointing left
  s.moveTo(spanX, halfH);
  s.lineTo(spanX - thick * 1.25, halfH);
  s.lineTo(-spanX * 0.45, 0);
  s.lineTo(spanX - thick * 1.25, -halfH);
  s.lineTo(spanX, -halfH);
  s.lineTo(-spanX * 0.45 + thick * 1.25, 0);
  s.closePath();
  return s;
}

// High-DPI procedural CanvasTexture for the floating 3D developer policy card
function createTerminalTexture(theme: ThemeMode): THREE.CanvasTexture {
  const width = 560;
  const height = 290;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const isDark = theme === 'dark';
  const bg = isDark ? 'rgba(13, 18, 28, 0.96)' : 'rgba(255, 255, 255, 0.97)';
  const headerBg = isDark ? 'rgba(22, 29, 43, 0.98)' : 'rgba(235, 239, 244, 0.98)';
  const border = isDark ? 'rgba(148, 163, 184, 0.34)' : 'rgba(15, 23, 42, 0.32)';
  const muted = isDark ? '#8B95A5' : '#475569';
  const text = isDark ? '#F1F5F9' : '#0F172A';
  const kw = isDark ? '#FB923C' : '#9A3412';
  const fn = isDark ? '#93C5FD' : '#1E40AF';
  const str = isDark ? '#86EFAC' : '#166534';

  // Outer rounded card
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = bg;
  roundRectPath(ctx, 2, 2, width - 4, height - 4, 18);
  ctx.fill();

  // Header strip
  ctx.save();
  roundRectPath(ctx, 2, 2, width - 4, height - 4, 18);
  ctx.clip();
  ctx.fillStyle = headerBg;
  ctx.fillRect(0, 0, width, 46);
  ctx.fillStyle = border;
  ctx.fillRect(0, 46, width, 1.5);
  ctx.restore();

  // Window control dots
  const dotColors = [isDark ? '#F97316' : '#D94E0A', isDark ? '#475569' : '#94A3B8', isDark ? '#334155' : '#CBD5E1'];
  dotColors.forEach((c, idx) => {
    ctx.beginPath();
    ctx.arc(28 + idx * 20, 24, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });

  // Tab filename
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillStyle = muted;
  ctx.fillText('policy.guard.ts', 98, 29);

  // Border outline
  ctx.strokeStyle = border;
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, 2, 2, width - 4, height - 4, 18);
  ctx.stroke();

  // Code lines
  const lines: Array<Array<{ t: string; c: string }>> = [
    [{ t: '01  ', c: muted }, { t: 'export function ', c: kw }, { t: 'protect', c: fn }, { t: '(data) {', c: text }],
    [{ t: '02    ', c: muted }, { t: 'const ', c: kw }, { t: 'risk = ', c: text }, { t: 'classify', c: fn }, { t: '(data);', c: text }],
    [{ t: '03    ', c: muted }, { t: 'if ', c: kw }, { t: '(risk.sensitive) {', c: text }],
    [{ t: '04      ', c: muted }, { t: 'return ', c: kw }, { t: 'vault.seal', c: fn }, { t: '(data, ', c: text }, { t: '"aes-256"', c: str }, { t: ');', c: text }],
    [{ t: '05    ', c: muted }, { t: '}', c: text }],
    [{ t: '06    ', c: muted }, { t: 'return ', c: kw }, { t: 'allow', c: fn }, { t: '(zeroTrust);', c: text }],
    [{ t: '07  ', c: muted }, { t: '}', c: text }],
  ];

  ctx.font = '500 19px "JetBrains Mono", monospace';
  lines.forEach((segments, rowIdx) => {
    let x = 24;
    const y = 90 + rowIdx * 28;
    segments.forEach((seg) => {
      ctx.fillStyle = seg.c;
      ctx.fillText(seg.t, x, y);
      x += ctx.measureText(seg.t).width;
    });
  });

  // Subtle accent cursor block after line 7
  ctx.fillStyle = kw;
  ctx.fillRect(88, 243, 11, 19);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function sampleChoreography(progress: number, isMobile: boolean) {
  const stops = isMobile
    ? [
        { p: 0.0, x: 0.0, y: 0.15, z: -2.8, scale: 0.56, expand: 0.0, yawOffset: -0.18 },
        { p: 0.25, x: 0.25, y: 0.05, z: -3.1, scale: 0.54, expand: 0.16, yawOffset: 0.2 },
        { p: 0.52, x: -0.2, y: -0.05, z: -2.95, scale: 0.56, expand: 0.38, yawOffset: -0.26 },
        { p: 0.78, x: 0.2, y: 0.05, z: -3.1, scale: 0.54, expand: 0.18, yawOffset: 0.22 },
        { p: 1.0, x: 0.05, y: 0.08, z: -2.9, scale: 0.56, expand: 0.1, yawOffset: -0.18 },
      ]
    : [
        { p: 0.0, x: 2.05, y: 0.32, z: -0.45, scale: 0.78, expand: 0.0, yawOffset: -0.22 },
        { p: 0.24, x: 2.38, y: 0.16, z: -1.1, scale: 0.74, expand: 0.22, yawOffset: -0.32 },
        { p: 0.48, x: -2.35, y: -0.02, z: -0.85, scale: 0.76, expand: 0.52, yawOffset: 0.32 },
        { p: 0.74, x: 2.4, y: -0.04, z: -1.15, scale: 0.73, expand: 0.24, yawOffset: -0.32 },
        { p: 1.0, x: 2.05, y: 0.08, z: -0.9, scale: 0.76, expand: 0.12, yawOffset: -0.22 },
      ];

  const clamped = Math.max(0, Math.min(1, progress));
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (clamped >= a.p && clamped <= b.p) {
      const localT = (clamped - a.p) / (b.p - a.p || 1);
      const t = localT * localT * (3 - 2 * localT);
      return {
        x: THREE.MathUtils.lerp(a.x, b.x, t),
        y: THREE.MathUtils.lerp(a.y, b.y, t),
        z: THREE.MathUtils.lerp(a.z, b.z, t),
        scale: THREE.MathUtils.lerp(a.scale, b.scale, t),
        expand: THREE.MathUtils.lerp(a.expand, b.expand, t),
        yawOffset: THREE.MathUtils.lerp(a.yawOffset, b.yawOffset, t),
      };
    }
  }
  return stops[0];
}

interface PacketSpec {
  phase: number;
  speed: number;
  yBase: number;
  zBase: number;
  arcAmp: number;
  scale: number;
}

function SecurityDeveloperSculpture({
  theme,
  scrollProgressRef,
  exploded,
  isMobile,
  dragDeltaRef,
  pointerNormRef,
}: SceneProps) {
  const { camera } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const frontGlassRef = useRef<THREE.Group>(null);
  const frameRef = useRef<THREE.Group>(null);
  const matrixLayerRef = useRef<THREE.Group>(null);
  const armorCoreRef = useRef<THREE.Group>(null);
  const lockGroupRef = useRef<THREE.Group>(null);
  const bracketLeftRef = useRef<THREE.Group>(null);
  const bracketRightRef = useRef<THREE.Group>(null);
  const terminalRef = useRef<THREE.Group>(null);
  const scanBarRef = useRef<THREE.Mesh>(null);
  const haloRingRef = useRef<THREE.Mesh>(null);
  const packetsRef = useRef<THREE.InstancedMesh>(null);
  const verifiedPacketsRef = useRef<THREE.InstancedMesh>(null);
  const dustRef = useRef<THREE.Points>(null);

  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.PointLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);

  const frameMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const armorMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const glassMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const edgeMatRef = useRef<THREE.LineBasicMaterial>(null);
  const matrixMatRef = useRef<THREE.LineBasicMaterial>(null);
  const lockMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const bracketLeftMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const bracketRightMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const accentMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const packetMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ringMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const dustMatRef = useRef<THREE.PointsMaterial>(null);

  const targetColors = useMemo(
    () => ({
      frame: new THREE.Color(),
      armor: new THREE.Color(),
      glass: new THREE.Color(),
      edge: new THREE.Color(),
      matrix: new THREE.Color(),
      lockBody: new THREE.Color(),
      bracket: new THREE.Color(),
      accent: new THREE.Color(),
      packet: new THREE.Color(),
      ring: new THREE.Color(),
      keyLight: new THREE.Color(),
      fillLight: new THREE.Color(),
      rimLight: new THREE.Color(),
    }),
    [],
  );

  // Separate crisp theme textures for floating code policy card
  const terminalTexture = useMemo(() => createTerminalTexture(theme), [theme]);
  useEffect(() => {
    return () => {
      terminalTexture.dispose();
    };
  }, [terminalTexture]);

  const geometries = useMemo(() => {
    const outerFrameShape = createShieldFrameShape(1.02, 0.87);
    const frameGeo = new THREE.ExtrudeGeometry(outerFrameShape, {
      depth: 0.2,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.032,
      bevelSegments: 4,
      curveSegments: 32,
    });
    frameGeo.center();

    const glassShape = createShieldShape(0.86);
    const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 32,
    });
    glassGeo.center();

    const armorShape = createShieldShape(0.85);
    const armorGeo = new THREE.ExtrudeGeometry(armorShape, {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.028,
      bevelSegments: 3,
      curveSegments: 32,
    });
    armorGeo.center();

    const frameEdges = new THREE.EdgesGeometry(frameGeo, 24);

    // DLP matrix lines strictly inside shield silhouette
    const matrixPts: number[] = [];
    const innerBound = (y: number): number => {
      if (y > 1.05) return 0.88 - (y - 1.05) * 0.4;
      if (y > 0.08) return 0.92;
      const t = Math.max(0, Math.min(1, (y + 1.32) / 1.4));
      return Math.pow(t, 0.72) * 0.9;
    };
    for (let i = -5; i <= 5; i++) {
      const y = i * 0.22;
      const hw = innerBound(y) * 0.92;
      if (hw > 0.12) matrixPts.push(-hw, y, 0, hw, y, 0);
    }
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.24;
      const topLim = 1.12 - Math.abs(x) * 0.18;
      const botLim = -1.2 + Math.pow(Math.abs(x) / 0.94, 1.35) * 1.2;
      if (topLim > botLim + 0.1) matrixPts.push(x, botLim, 0, x, topLim, 0);
    }
    const matrixGeo = new THREE.BufferGeometry();
    matrixGeo.setAttribute('position', new THREE.Float32BufferAttribute(matrixPts, 3));

    // Machined 3D Padlock
    const lockBodyGeo = new THREE.ExtrudeGeometry(createPadlockBodyShape(), {
      depth: 0.13,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.022,
      bevelSegments: 3,
    });
    lockBodyGeo.center();

    const shackleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 0.16, 0),
      new THREE.Vector3(-0.18, 0.4, 0),
      new THREE.Vector3(-0.125, 0.51, 0),
      new THREE.Vector3(0, 0.555, 0),
      new THREE.Vector3(0.125, 0.51, 0),
      new THREE.Vector3(0.18, 0.4, 0),
      new THREE.Vector3(0.18, 0.16, 0),
    ]);
    const shackleGeo = new THREE.TubeGeometry(shackleCurve, 36, 0.052, 16, false);

    // Extruded beveled developer code brackets "<" and ">"
    const bracketGeo = new THREE.ExtrudeGeometry(createAngleBracketShape(), {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    bracketGeo.center();

    // Subtle packets
    const packetGeo = new THREE.BoxGeometry(0.085, 0.085, 0.085);
    const verifiedPacketGeo = new THREE.OctahedronGeometry(0.06, 0);

    // Background dust particles
    const count = isMobile ? 200 : 480;
    const dustPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 14;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      dustPositions[i * 3 + 2] = -1.5 - Math.random() * 7;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));

    return {
      frameGeo,
      glassGeo,
      armorGeo,
      frameEdges,
      matrixGeo,
      lockBodyGeo,
      shackleGeo,
      bracketGeo,
      packetGeo,
      verifiedPacketGeo,
      dustGeo,
    };
  }, [isMobile]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const rawPacketSpecs = useMemo<PacketSpec[]>(
    () => [
      { phase: 0.0, speed: 0.21, yBase: 0.65, zBase: 0.2, arcAmp: 0.14, scale: 0.85 },
      { phase: 0.26, speed: 0.19, yBase: -0.15, zBase: -0.12, arcAmp: 0.12, scale: 0.72 },
      { phase: 0.52, speed: 0.23, yBase: 0.25, zBase: 0.38, arcAmp: 0.16, scale: 0.9 },
      { phase: 0.78, speed: 0.2, yBase: -0.58, zBase: 0.08, arcAmp: 0.12, scale: 0.76 },
    ],
    [],
  );

  const verifiedPacketSpecs = useMemo<PacketSpec[]>(
    () => [
      { phase: 0.12, speed: 0.21, yBase: 0.52, zBase: 0.2, arcAmp: 0.12, scale: 0.96 },
      { phase: 0.36, speed: 0.19, yBase: -0.2, zBase: -0.1, arcAmp: 0.1, scale: 0.84 },
      { phase: 0.62, speed: 0.22, yBase: 0.14, zBase: 0.3, arcAmp: 0.11, scale: 1.0 },
      { phase: 0.86, speed: 0.2, yBase: -0.52, zBase: 0.12, arcAmp: 0.1, scale: 0.86 },
    ],
    [],
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, rawDelta) => {
    if (document.hidden) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const p = PALETTES[theme];

    const cLerp = 1 - Math.exp(-delta * 5.2);
    targetColors.frame.set(p.frame);
    targetColors.armor.set(p.armor);
    targetColors.glass.set(p.glass);
    targetColors.edge.set(p.edge);
    targetColors.matrix.set(p.matrix);
    targetColors.lockBody.set(p.lockBody);
    targetColors.bracket.set(p.bracket);
    targetColors.accent.set(p.accent);
    targetColors.packet.set(p.packet);
    targetColors.ring.set(p.ring);
    targetColors.keyLight.set(p.keyLight);
    targetColors.fillLight.set(p.fillLight);
    targetColors.rimLight.set(p.rimLight);

    if (frameMatRef.current) frameMatRef.current.color.lerp(targetColors.frame, cLerp);
    if (armorMatRef.current) armorMatRef.current.color.lerp(targetColors.armor, cLerp);
    if (glassMatRef.current) {
      glassMatRef.current.color.lerp(targetColors.glass, cLerp);
      glassMatRef.current.opacity = THREE.MathUtils.lerp(glassMatRef.current.opacity, p.glassOpacity, cLerp);
    }
    if (edgeMatRef.current) {
      edgeMatRef.current.color.lerp(targetColors.edge, cLerp);
      edgeMatRef.current.opacity = THREE.MathUtils.lerp(edgeMatRef.current.opacity, p.edgeOpacity, cLerp);
    }
    if (matrixMatRef.current) matrixMatRef.current.color.lerp(targetColors.matrix, cLerp);
    if (lockMatRef.current) lockMatRef.current.color.lerp(targetColors.lockBody, cLerp);
    if (bracketLeftMatRef.current) bracketLeftMatRef.current.color.lerp(targetColors.bracket, cLerp);
    if (bracketRightMatRef.current) bracketRightMatRef.current.color.lerp(targetColors.bracket, cLerp);
    if (accentMatRef.current) {
      accentMatRef.current.color.lerp(targetColors.accent, cLerp);
      accentMatRef.current.emissive.lerp(targetColors.accent, cLerp);
    }
    if (packetMatRef.current) packetMatRef.current.color.lerp(targetColors.packet, cLerp);
    if (ringMatRef.current) ringMatRef.current.color.lerp(targetColors.ring, cLerp);
    if (dustMatRef.current) dustMatRef.current.color.lerp(targetColors.packet, cLerp);
    if (keyLightRef.current) keyLightRef.current.color.lerp(targetColors.keyLight, cLerp);
    if (fillLightRef.current) fillLightRef.current.color.lerp(targetColors.fillLight, cLerp);
    if (rimLightRef.current) rimLightRef.current.color.lerp(targetColors.rimLight, cLerp);
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(ambientLightRef.current.intensity, p.ambient, cLerp);
    }

    const drag = dragDeltaRef.current;
    drag.yaw += drag.velX;
    drag.pitch = THREE.MathUtils.clamp(drag.pitch + drag.velY, -0.75, 0.75);
    drag.velX *= 0.92;
    drag.velY *= 0.92;

    const choreo = sampleChoreography(scrollProgressRef.current, isMobile);
    const posLerp = 1 - Math.exp(-delta * 4.4);

    const ptr = pointerNormRef.current;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, ptr.x * 0.28, posLerp * 0.7);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, ptr.y * 0.18, posLerp * 0.7);
    camera.lookAt(0, 0, 0);

    const expandAmt = exploded ? 1.0 : choreo.expand;

    if (rootRef.current) {
      rootRef.current.position.x = THREE.MathUtils.lerp(rootRef.current.position.x, choreo.x, posLerp);
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        choreo.y + Math.sin(t * 0.85) * 0.07,
        posLerp,
      );
      rootRef.current.position.z = THREE.MathUtils.lerp(rootRef.current.position.z, choreo.z, posLerp);

      const s = THREE.MathUtils.lerp(rootRef.current.scale.x, choreo.scale, posLerp);
      rootRef.current.scale.setScalar(s);

      const swayYaw = Math.sin(t * 0.45) * 0.12;
      const targetYaw = choreo.yawOffset + drag.yaw + swayYaw + ptr.x * 0.2;
      const targetPitch = 0.05 + drag.pitch + Math.cos(t * 0.36) * 0.035 + ptr.y * 0.1;

      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetYaw, posLerp);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetPitch, posLerp);
    }

    // Exploded security + developer layers
    if (frontGlassRef.current) {
      frontGlassRef.current.position.z = THREE.MathUtils.lerp(
        frontGlassRef.current.position.z,
        0.15 + expandAmt * 0.85,
        posLerp,
      );
    }
    if (frameRef.current) {
      frameRef.current.position.z = THREE.MathUtils.lerp(
        frameRef.current.position.z,
        0.04 + expandAmt * 0.35,
        posLerp,
      );
    }
    if (matrixLayerRef.current) {
      matrixLayerRef.current.position.z = THREE.MathUtils.lerp(
        matrixLayerRef.current.position.z,
        -0.02,
        posLerp,
      );
    }
    if (armorCoreRef.current) {
      armorCoreRef.current.position.z = THREE.MathUtils.lerp(
        armorCoreRef.current.position.z,
        -0.13 - expandAmt * 0.62,
        posLerp,
      );
    }
    if (lockGroupRef.current) {
      lockGroupRef.current.position.z = THREE.MathUtils.lerp(
        lockGroupRef.current.position.z,
        0.23 + expandAmt * 1.12,
        posLerp,
      );
    }

    // Machined developer code brackets "<" and ">" flanking the shield
    if (bracketLeftRef.current) {
      bracketLeftRef.current.position.x = THREE.MathUtils.lerp(
        bracketLeftRef.current.position.x,
        -1.82 - expandAmt * 0.42,
        posLerp,
      );
      bracketLeftRef.current.position.y = Math.sin(t * 0.9 + 0.6) * 0.08 + 0.08;
      bracketLeftRef.current.position.z = THREE.MathUtils.lerp(
        bracketLeftRef.current.position.z,
        0.18 + expandAmt * 0.25,
        posLerp,
      );
    }
    if (bracketRightRef.current) {
      bracketRightRef.current.position.x = THREE.MathUtils.lerp(
        bracketRightRef.current.position.x,
        1.82 + expandAmt * 0.42,
        posLerp,
      );
      bracketRightRef.current.position.y = Math.sin(t * 0.9 + 2.1) * 0.08 + 0.08;
      bracketRightRef.current.position.z = THREE.MathUtils.lerp(
        bracketRightRef.current.position.z,
        0.18 + expandAmt * 0.25,
        posLerp,
      );
    }

    // Floating 3D policy code terminal card tucked cleanly near bottom-left front
    if (terminalRef.current) {
      terminalRef.current.position.x = THREE.MathUtils.lerp(
        terminalRef.current.position.x,
        -0.95 - expandAmt * 0.32,
        posLerp,
      );
      terminalRef.current.position.y = THREE.MathUtils.lerp(
        terminalRef.current.position.y,
        -1.08 + Math.sin(t * 1.05) * 0.055,
        posLerp,
      );
      terminalRef.current.position.z = THREE.MathUtils.lerp(
        terminalRef.current.position.z,
        0.52 + expandAmt * 0.48,
        posLerp,
      );
    }

    // Animated DLP inspection laser sweep vertically inside the glass face
    if (scanBarRef.current) {
      const scanY = Math.sin(t * 1.15) * 1.06;
      scanBarRef.current.position.y = scanY;
      const widthRatio = scanY > 0.08 ? 0.94 : Math.max(0.18, Math.pow((scanY + 1.4) / 1.48, 0.72));
      scanBarRef.current.scale.x = widthRatio;
    }

    if (haloRingRef.current) {
      haloRingRef.current.rotation.z += delta * 0.07;
    }

    // Flowing raw data packets (left -> shield)
    if (packetsRef.current) {
      rawPacketSpecs.forEach((spec, i) => {
        const u = (t * spec.speed + spec.phase) % 1;
        const x = THREE.MathUtils.lerp(-3.2, -1.0, u);
        const y = spec.yBase + Math.sin(u * Math.PI * 2 + i) * spec.arcAmp;
        const z = spec.zBase + Math.cos(u * Math.PI) * 0.3;
        const fade = Math.sin(u * Math.PI);
        dummy.position.set(x, y, z);
        dummy.rotation.set(t * 0.8 + i, t * 0.5 + i, 0);
        dummy.scale.setScalar(spec.scale * Math.max(0.01, fade));
        dummy.updateMatrix();
        packetsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      packetsRef.current.instanceMatrix.needsUpdate = true;
    }

    // Flowing verified orange data packets (shield -> right)
    if (verifiedPacketsRef.current) {
      verifiedPacketSpecs.forEach((spec, i) => {
        const u = (t * spec.speed + spec.phase) % 1;
        const x = THREE.MathUtils.lerp(1.0, 3.2, u);
        const y = spec.yBase + Math.sin(u * Math.PI * 1.5 + i) * spec.arcAmp;
        const z = spec.zBase + Math.sin(u * Math.PI) * 0.25;
        const fade = Math.sin(u * Math.PI);
        dummy.position.set(x, y, z);
        dummy.rotation.set(t * 0.5 + i, t * 1.0 + i, 0.35);
        dummy.scale.setScalar(spec.scale * Math.max(0.01, fade));
        dummy.updateMatrix();
        verifiedPacketsRef.current!.setMatrixAt(i, dummy.matrix);
      });
      verifiedPacketsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (dustRef.current) {
      dustRef.current.rotation.y = Math.sin(t * 0.08) * 0.035;
    }
  });

  const labelStyle: CSSProperties = {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: '10px',
    letterSpacing: '0.08em',
    whiteSpace: 'nowrap',
    padding: '4px 8px',
    borderRadius: '4px',
    background: theme === 'dark' ? 'rgba(10, 13, 18, 0.88)' : 'rgba(255, 255, 255, 0.94)',
    color: theme === 'dark' ? '#F2F4F7' : '#0F131A',
    border:
      theme === 'dark'
        ? '1px solid rgba(249, 115, 22, 0.5)'
        : '1px solid rgba(217, 78, 10, 0.45)',
    pointerEvents: 'none',
    backdropFilter: 'blur(6px)',
  };

  return (
    <>
      <Environment resolution={128} frames={1} environmentIntensity={theme === 'dark' ? 0.65 : 0.82}>
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[5, 5, 5]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={[6, 6, 1]}
          color="#FFFFFF"
        />
        <Lightformer
          form="ring"
          intensity={1.7}
          position={[-5, 2, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={5}
          color={theme === 'dark' ? '#94A3B8' : '#E2E8F0'}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          position={[0, -3.5, 4]}
          rotation={[-Math.PI / 3, 0, 0]}
          scale={[7, 3.5, 1]}
          color="#F97316"
        />
      </Environment>

      <ambientLight ref={ambientLightRef} intensity={0.58} />
      <directionalLight ref={keyLightRef} position={[5, 6, 7]} intensity={1.5} />
      <pointLight ref={fillLightRef} position={[-6, 1, 3]} intensity={0.65} distance={20} />
      <pointLight ref={rimLightRef} position={[3, -2, -3]} intensity={1.35} distance={18} />

      <group ref={rootRef}>
        {/* Calibration halo ring */}
        <mesh ref={haloRingRef} position={[0, 0.04, -0.78]}>
          <ringGeometry args={[2.32, 2.35, 96]} />
          <meshStandardMaterial
            ref={ringMatRef}
            color={PALETTES[theme].ring}
            metalness={0.6}
            roughness={0.4}
            transparent
            opacity={theme === 'dark' ? 0.34 : 0.42}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Left Developer Code Bracket "<" */}
        <group ref={bracketLeftRef} position={[-1.82, 0.08, 0.18]} rotation={[0, 0.22, 0]}>
          <mesh geometry={geometries.bracketGeo}>
            <meshPhysicalMaterial
              ref={bracketLeftMatRef}
              color={PALETTES[theme].bracket}
              metalness={theme === 'dark' ? 0.8 : 0.48}
              roughness={0.24}
              clearcoat={0.55}
            />
          </mesh>
        </group>

        {/* Right Developer Code Bracket ">" */}
        <group ref={bracketRightRef} position={[1.82, 0.08, 0.18]} rotation={[0, Math.PI - 0.22, 0]}>
          <mesh geometry={geometries.bracketGeo}>
            <meshPhysicalMaterial
              ref={bracketRightMatRef}
              color={PALETTES[theme].bracket}
              metalness={theme === 'dark' ? 0.8 : 0.48}
              roughness={0.24}
              clearcoat={0.55}
            />
          </mesh>
        </group>

        {/* Layer 03 (Back): Machined Armor Core / Data Vault */}
        <group ref={armorCoreRef} position={[0, 0, -0.13]}>
          <mesh geometry={geometries.armorGeo}>
            <meshPhysicalMaterial
              ref={armorMatRef}
              color={PALETTES[theme].armor}
              metalness={theme === 'dark' ? 0.78 : 0.36}
              roughness={theme === 'dark' ? 0.28 : 0.34}
              clearcoat={0.45}
            />
          </mesh>
          {exploded && (
            <Html position={[0.45, -1.62, 0]} center distanceFactor={8}>
              <div style={labelStyle}>03 · DATA VAULT</div>
            </Html>
          )}
        </group>

        {/* Layer 02 (Mid): DLP Policy Matrix + Live Inspection Sweep */}
        <group ref={matrixLayerRef} position={[0, 0, -0.02]}>
          <lineSegments geometry={geometries.matrixGeo}>
            <lineBasicMaterial
              ref={matrixMatRef}
              color={PALETTES[theme].matrix}
              transparent
              opacity={theme === 'dark' ? 0.45 : 0.4}
            />
          </lineSegments>
          <mesh ref={scanBarRef} position={[0, 0, 0.055]}>
            <planeGeometry args={[1.9, 0.032]} />
            <meshBasicMaterial
              color={PALETTES[theme].accent}
              transparent
              opacity={theme === 'dark' ? 0.85 : 0.78}
              side={THREE.DoubleSide}
            />
          </mesh>
          {exploded && (
            <Html position={[1.0, 0.55, 0]} center distanceFactor={8}>
              <div style={labelStyle}>02 · DLP ENGINE</div>
            </Html>
          )}
        </group>

        {/* Shield Frame Rim */}
        <group ref={frameRef} position={[0, 0, 0.04]}>
          <mesh geometry={geometries.frameGeo}>
            <meshPhysicalMaterial
              ref={frameMatRef}
              color={PALETTES[theme].frame}
              metalness={0.82}
              roughness={0.22}
              clearcoat={0.7}
            />
          </mesh>
          <lineSegments geometry={geometries.frameEdges}>
            <lineBasicMaterial
              ref={edgeMatRef}
              color={PALETTES[theme].edge}
              transparent
              opacity={PALETTES[theme].edgeOpacity}
            />
          </lineSegments>
        </group>

        {/* Layer 01 (Front): Translucent Zero-Trust Glass Shield */}
        <group ref={frontGlassRef} position={[0, 0, 0.15]}>
          <mesh geometry={geometries.glassGeo}>
            <meshPhysicalMaterial
              ref={glassMatRef}
              color={PALETTES[theme].glass}
              transparent
              opacity={PALETTES[theme].glassOpacity}
              roughness={0.12}
              metalness={0.25}
              clearcoat={1.0}
              depthWrite={false}
            />
          </mesh>
          {exploded && (
            <Html position={[0.0, 1.56, 0]} center distanceFactor={8}>
              <div style={labelStyle}>01 · ZERO-TRUST SHIELD</div>
            </Html>
          )}
        </group>

        {/* Center Focal Emblem: Precision Machined 3D Padlock */}
        <group ref={lockGroupRef} position={[0, 0.12, 0.23]} scale={1.06}>
          <mesh geometry={geometries.shackleGeo}>
            <meshStandardMaterial
              color={theme === 'dark' ? '#CBD5E1' : '#334155'}
              metalness={0.88}
              roughness={0.2}
            />
          </mesh>
          <mesh geometry={geometries.lockBodyGeo} position={[0, -0.02, 0]}>
            <meshPhysicalMaterial
              ref={lockMatRef}
              color={PALETTES[theme].lockBody}
              metalness={theme === 'dark' ? 0.65 : 0.45}
              roughness={0.22}
              clearcoat={0.6}
            />
          </mesh>
          {/* Crisp machined keyhole (circle + vertical slot) */}
          <group position={[0, -0.015, 0.105]}>
            <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.062, 0.062, 0.026, 24]} />
              <meshStandardMaterial
                ref={accentMatRef}
                color={PALETTES[theme].accent}
                emissive={PALETTES[theme].accent}
                emissiveIntensity={theme === 'dark' ? 1.4 : 0.55}
                roughness={0.22}
                metalness={0.3}
              />
            </mesh>
            <mesh position={[0, -0.048, 0]}>
              <boxGeometry args={[0.056, 0.125, 0.026]} />
              <meshStandardMaterial
                color={PALETTES[theme].accent}
                emissive={PALETTES[theme].accent}
                emissiveIntensity={theme === 'dark' ? 1.4 : 0.55}
                roughness={0.22}
                metalness={0.3}
              />
            </mesh>
          </group>
        </group>

        {/* Floating 3D Developer Code Terminal Card (policy.guard.ts) */}
        <group
          ref={terminalRef}
          position={[-0.68, -0.96, 0.54]}
          rotation={[-0.08, 0.16, 0.02]}
        >
          <mesh>
            <planeGeometry args={[1.92, 0.99]} />
            <meshBasicMaterial map={terminalTexture} transparent toneMapped={false} />
          </mesh>
          {/* Subtle 3D thickness backing plate behind terminal card */}
          <mesh position={[0, 0, -0.02]}>
            <boxGeometry args={[1.93, 1.0, 0.028]} />
            <meshPhysicalMaterial
              color={theme === 'dark' ? '#0D121C' : '#E2E8F0'}
              metalness={0.5}
              roughness={0.35}
            />
          </mesh>
          {exploded && (
            <Html position={[-0.2, -0.66, 0]} center distanceFactor={8}>
              <div style={labelStyle}>CODE · POLICY AS CODE</div>
            </Html>
          )}
        </group>

        {/* Raw data packets flowing IN */}
        <instancedMesh ref={packetsRef} args={[geometries.packetGeo, undefined, rawPacketSpecs.length]}>
          <meshStandardMaterial
            ref={packetMatRef}
            color={PALETTES[theme].packet}
            metalness={0.65}
            roughness={0.35}
            transparent
            opacity={0.78}
          />
        </instancedMesh>

        {/* Verified orange packets flowing OUT */}
        <instancedMesh
          ref={verifiedPacketsRef}
          args={[geometries.verifiedPacketGeo, undefined, verifiedPacketSpecs.length]}
        >
          <meshStandardMaterial
            color={PALETTES[theme].accent}
            emissive={PALETTES[theme].accent}
            emissiveIntensity={theme === 'dark' ? 1.05 : 0.4}
            metalness={0.5}
            roughness={0.25}
          />
        </instancedMesh>
      </group>

      {/* Ambient depth field */}
      <points ref={dustRef} geometry={geometries.dustGeo}>
        <pointsMaterial
          ref={dustMatRef}
          size={isMobile ? 0.03 : 0.024}
          color={PALETTES[theme].packet}
          transparent
          opacity={theme === 'dark' ? 0.34 : 0.28}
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
  const dragDeltaRef = useRef({ yaw: 0, pitch: 0, velX: 0, velY: 0 });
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
            <SecurityDeveloperSculpture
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
