import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import worldData from 'world-atlas/countries-110m.json';
import {
  Camera,
  CheckCircle2,
  Compass,
  Crosshair,
  Globe,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { DiaryDestination } from '../types';
import { ROAD_CONDITION_META } from '../utils/diaryDefaults';
import { NomadeGoProModal } from './NomadeGoProModal';

export type VideoMapPreset = 'mundo' | 'brasil' | 'america_sul' | 'patagonia';

interface NomadeVideoMapProps {
  destinations: DiaryDestination[];
  selectedId: string | null;
  onSelect: (dest: DiaryDestination) => void;
  initialPreset?: VideoMapPreset | 'gopro';
  compact?: boolean;
  embedded?: boolean;
  seamlessTop?: boolean;
  accessMode?: 'public' | 'member';
  onSubscribeClick?: () => void;
  onMemberLoginClick?: () => void;
}

// Wide editorial equirectangular bounds (Antarctica omitted so Brazil stays bold ~1:1!)
const LON_MIN = -168;
const LON_MAX = 176;
const LAT_MAX = 82;
const LAT_MIN = -61;
const LON_SPAN = LON_MAX - LON_MIN; // 344°
const LAT_SPAN = LAT_MAX - LAT_MIN; // 143°
const MAP_ASPECT = LON_SPAN / LAT_SPAN; // ~2.405

const VB_W = 1200;
const VB_H = Math.round(VB_W / MAP_ASPECT); // 499

const ROUTE_COUNTRY_IDS = new Set(['076', '032', '858', '152']); // BR, AR, UY, CL
const BRAZIL_ID = '076';

function lngLatToPct(lng: number, lat: number): { x: number; y: number } {
  return {
    x: ((lng - LON_MIN) / LON_SPAN) * 100,
    y: ((LAT_MAX - lat) / LAT_SPAN) * 100,
  };
}

interface ViewState {
  scale: number;
  cx: number; // viewport center in map % [0..100]
  cy: number;
}

const PRESET_VIEWS: Record<VideoMapPreset, { label: string; view: ViewState }> = {
  mundo: { label: 'Mundo', view: { scale: 1.0, cx: 50, cy: 50 } },
  brasil: { label: 'Brasil', view: { scale: 2.48, cx: 34.4, cy: 67.2 } },
  america_sul: { label: 'América do Sul', view: { scale: 2.12, cx: 32.8, cy: 76.0 } },
  patagonia: { label: 'Patagônia', view: { scale: 3.25, cx: 29.1, cy: 89.8 } },
};

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function clampView(v: ViewState): ViewState {
  const scale = clamp(v.scale, 1, 4.4);
  const halfW = 50 / scale;
  const halfH = 50 / scale;
  return {
    scale,
    cx: clamp(v.cx, halfW, 100 - halfW),
    cy: clamp(v.cy, halfH, 100 - halfH),
  };
}

interface SvgViewBox {
  vbX: number;
  vbY: number;
  vbW: number;
  vbH: number;
}

function computeSvgViewBox(view: ViewState, containerAspect: number): SvgViewBox {
  const safeAspect = clamp(containerAspect || MAP_ASPECT, 0.7, 4.5);
  let vbW: number;
  let vbH: number;
  if (safeAspect >= MAP_ASPECT) {
    vbH = VB_H / view.scale;
    vbW = vbH * safeAspect;
  } else {
    // Keep true 1:1 geographic proportions on narrow/mobile screens (zero vertical stretch!)
    vbH = VB_H / view.scale;
    vbW = vbH * safeAspect;
  }
  const vbX = (view.cx / 100) * VB_W - vbW / 2;
  const vbY = (view.cy / 100) * VB_H - vbH / 2;
  return { vbX, vbY, vbW, vbH };
}

function mapPctToViewportPct(
  mx: number,
  my: number,
  vb: SvgViewBox
): { vx: number; vy: number } {
  return {
    vx: (((mx / 100) * VB_W - vb.vbX) / vb.vbW) * 100,
    vy: (((my / 100) * VB_H - vb.vbY) / vb.vbH) * 100,
  };
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

interface RouteSample {
  x: number;
  y: number;
  angleDeg: number;
  leanDeg: number;
}

function samplePolyline(
  pts: Array<{ x: number; y: number }>,
  cumLen: number[],
  totalLen: number,
  dist: number
): RouteSample {
  if (pts.length === 0) return { x: 50, y: 50, angleDeg: 0, leanDeg: 0 };
  if (pts.length === 1 || totalLen <= 1e-4) return { x: pts[0].x, y: pts[0].y, angleDeg: 90, leanDeg: 0 };

  const d = clamp(dist, 0, totalLen);
  let i = 1;
  while (i < cumLen.length - 1 && cumLen[i] < d) i++;
  const segStart = cumLen[i - 1];
  const segLen = Math.max(1e-5, cumLen[i] - segStart);
  const t = clamp((d - segStart) / segLen, 0, 1);

  const a = pts[i - 1];
  const b = pts[i];
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const angleDeg = (Math.atan2(b.y - a.y, (b.x - a.x) * MAP_ASPECT) * 180) / Math.PI;

  const iPrev = Math.max(0, i - 2);
  const iNext = Math.min(pts.length - 1, i + 1);
  const a0 = Math.atan2(pts[i].y - pts[iPrev].y, (pts[i].x - pts[iPrev].x) * MAP_ASPECT);
  const a1 = Math.atan2(pts[iNext].y - pts[i - 1].y, (pts[iNext].x - pts[i - 1].x) * MAP_ASPECT);
  let dAng = a1 - a0;
  while (dAng > Math.PI) dAng -= Math.PI * 2;
  while (dAng < -Math.PI) dAng += Math.PI * 2;
  const leanDeg = clamp((dAng * 180) / Math.PI * 1.15, -18, 18);

  return { x, y, angleDeg, leanDeg };
}

function slicePath(
  pts: Array<{ x: number; y: number }>,
  cumLen: number[],
  totalLen: number,
  startDist: number,
  endDist: number
): string {
  if (pts.length < 2 || endDist <= startDist || totalLen <= 1e-4) return '';
  const d0 = clamp(startDist, 0, totalLen);
  const d1 = clamp(endDist, 0, totalLen);
  const parts: string[] = [];

  const s0 = samplePolyline(pts, cumLen, totalLen, d0);
  parts.push(`M${((s0.x / 100) * VB_W).toFixed(1)},${((s0.y / 100) * VB_H).toFixed(1)}`);

  for (let i = 0; i < pts.length; i++) {
    if (cumLen[i] > d0 && cumLen[i] < d1) {
      parts.push(`L${((pts[i].x / 100) * VB_W).toFixed(1)},${((pts[i].y / 100) * VB_H).toFixed(1)}`);
    }
  }

  const s1 = samplePolyline(pts, cumLen, totalLen, d1);
  parts.push(`L${((s1.x / 100) * VB_W).toFixed(1)},${((s1.y / 100) * VB_H).toFixed(1)}`);
  return parts.join(' ');
}

interface CountryVectorPath {
  id: string;
  d: string;
  isBrazil: boolean;
  isRoute: boolean;
}

const VECTOR_CACHE: {
  countries: CountryVectorPath[];
  latLines: string[];
  lngLines: string[];
} = (() => {
  const topo = worldData as any;
  const feats = ((feature(topo, topo.objects.countries) as any).features || []) as Array<any>;

  const scale = VB_W / ((LON_SPAN * Math.PI) / 180);
  const projection = geoEquirectangular()
    .scale(scale)
    .center([(LON_MIN + LON_MAX) / 2, (LAT_MAX + LAT_MIN) / 2])
    .translate([VB_W / 2, VB_H / 2]);
  const pathGen = geoPath(projection);

  const countries: CountryVectorPath[] = [];
  for (let i = 0; i < feats.length; i++) {
    const f = feats[i];
    const idStr = String(f.id || '').padStart(3, '0');
    if (idStr === '010') continue; // Omit Antarctica for clean generous panorama
    const d = pathGen(f) || '';
    if (!d) continue;
    countries.push({
      id: `${idStr}-${i}`,
      d,
      isBrazil: idStr === BRAZIL_ID,
      isRoute: ROUTE_COUNTRY_IDS.has(idStr),
    });
  }

  const latLines: string[] = [];
  for (let lat = -45; lat <= 75; lat += 15) {
    const y = ((LAT_MAX - lat) / LAT_SPAN) * VB_H;
    latLines.push(`M0,${y.toFixed(1)} L${VB_W},${y.toFixed(1)}`);
  }
  const lngLines: string[] = [];
  for (let lng = -150; lng <= 150; lng += 30) {
    const x = ((lng - LON_MIN) / LON_SPAN) * VB_W;
    lngLines.push(`M${x.toFixed(1)},0 L${x.toFixed(1)},${VB_H}`);
  }

  return { countries, latLines, lngLines };
})();

const SCENE_LABELS = [
  'Plano Aberto',
  'Rota Brasil',
  'América do Sul',
  'Patagônia · Ushuaia',
] as const;

export const NomadeVideoMap: React.FC<NomadeVideoMapProps> = ({
  destinations,
  selectedId,
  onSelect,
  initialPreset = 'mundo',
  compact = false,
  embedded = false,
  seamlessTop = false,
  accessMode = 'public',
  onSubscribeClick,
  onMemberLoginClick,
}) => {
  const safeInitial: VideoMapPreset =
    initialPreset && initialPreset !== 'gopro' && PRESET_VIEWS[initialPreset]
      ? initialPreset
      : 'mundo';

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [manualPause, setManualPause] = useState<boolean>(false);
  const [preset, setPreset] = useState<VideoMapPreset | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(selectedId);
  const [selectionFlash, setSelectionFlash] = useState<number>(0);
  const [lastSelectionNote, setLastSelectionNote] = useState<string>('');
  const [goproOpen, setGoproOpen] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [frame, setFrame] = useState<{
    view: ViewState;
    dist: number;
    pose: RouteSample;
    sceneIdx: number;
    cyclePct: number;
    activeStopId: string | null;
    pulse: number;
  }>(() => ({
    view: PRESET_VIEWS[safeInitial].view,
    dist: 0,
    pose: { x: 50, y: 50, angleDeg: 0, leanDeg: 0 },
    sceneIdx: 0,
    cyclePct: 0,
    activeStopId: null,
    pulse: 0,
  }));

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [containerAspect, setContainerAspect] = useState<number>(MAP_ASPECT);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateAspect = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        setContainerAspect(rect.width / rect.height);
      }
    };
    updateAspect();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateAspect);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const dragRef = useRef<{ active: boolean; x: number; y: number; cx: number; cy: number }>({
    active: false,
    x: 0,
    y: 0,
    cx: 50,
    cy: 50,
  });

  useEffect(() => {
    if (selectedId && selectedId !== localSelectedId) {
      setLocalSelectedId(selectedId);
    }
  }, [selectedId, localSelectedId]);

  const sortedStops = useMemo(
    () => [...destinations].sort((a, b) => (a.order || 0) - (b.order || 0)),
    [destinations]
  );

  // Build crisp smoothed route spline + arc-length table
  const route = useMemo(() => {
    const stopsXY = sortedStops.map((s) => {
      const p = lngLatToPct(s.lng, s.lat);
      return { stop: s, x: p.x, y: p.y };
    });

    const dense: Array<{ x: number; y: number }> = [];
    const stopDist: Record<string, number> = {};
    const cumLen: number[] = [0];
    let totalLen = 0;

    if (stopsXY.length > 0) {
      dense.push({ x: stopsXY[0].x, y: stopsXY[0].y });
      stopDist[stopsXY[0].stop.id] = 0;

      for (let i = 1; i < stopsXY.length; i++) {
        const prev = stopsXY[i - 1];
        const curr = stopsXY[i];
        const mx = (prev.x + curr.x) * 0.5;
        const my = (prev.y + curr.y) * 0.5;
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const segD = Math.hypot(dx, dy);
        const sign = i % 2 === 0 ? 1 : -0.7;
        const ctrlX = mx - (dy / Math.max(segD, 1e-4)) * Math.min(0.65, segD * 0.12) * sign;
        const ctrlY = my + (dx / Math.max(segD, 1e-4)) * Math.min(0.42, segD * 0.08) * sign;

        const steps = 14;
        for (let k = 1; k <= steps; k++) {
          const t = k / steps;
          const u = 1 - t;
          const px = u * u * prev.x + 2 * u * t * ctrlX + t * t * curr.x;
          const py = u * u * prev.y + 2 * u * t * ctrlY + t * t * curr.y;
          const last = dense[dense.length - 1];
          totalLen += Math.hypot((px - last.x) * MAP_ASPECT, py - last.y);
          dense.push({ x: px, y: py });
          cumLen.push(totalLen);
        }
        stopDist[curr.stop.id] = totalLen;
      }
    }

    const fullPath = dense
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${((pt.x / 100) * VB_W).toFixed(1)},${((pt.y / 100) * VB_H).toFixed(1)}`)
      .join(' ');

    return { stopsXY, dense, cumLen, totalLen, stopDist, fullPath };
  }, [sortedStops]);

  const resolvedSelectedId =
    localSelectedId ||
    selectedId ||
    (isPlaying && frame.activeStopId ? frame.activeStopId : null) ||
    sortedStops.find((s) => s.isCurrentLocation)?.id ||
    sortedStops[0]?.id ||
    null;

  const activeStopIndex = useMemo(() => {
    const id = hoveredId || (isPlaying && !localSelectedId ? frame.activeStopId : resolvedSelectedId);
    const idx = sortedStops.findIndex((s) => s.id === id);
    return idx >= 0 ? idx : 0;
  }, [sortedStops, hoveredId, isPlaying, localSelectedId, frame.activeStopId, resolvedSelectedId]);

  const activeStop = sortedStops[activeStopIndex] || sortedStops[0] || null;
  const currentLocationStop = sortedStops.find((s) => s.isCurrentLocation) || null;
  const roadMeta = activeStop ? ROAD_CONDITION_META[activeStop.roadCondition] : null;

  // Imperative refs powering subtle, slow 60fps director sequence
  const isPlayingRef = useRef(isPlaying);
  const manualPauseRef = useRef(manualPause);
  const goproOpenRef = useRef(goproOpen);
  const isDraggingRef = useRef(isDragging);
  const hoveredIdRef = useRef(hoveredId);
  const routeRef = useRef(route);
  const lastInteractionRef = useRef<number>(0);

  const curViewRef = useRef<ViewState>(PRESET_VIEWS[safeInitial].view);
  const goalViewRef = useRef<ViewState>(PRESET_VIEWS[safeInitial].view);
  const curDistRef = useRef<number>(0);
  const goalDistRef = useRef<number>(0);
  const clockRef = useRef<number>(0);
  const parallaxGoalRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const parallaxCurRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  isPlayingRef.current = isPlaying;
  manualPauseRef.current = manualPause;
  goproOpenRef.current = goproOpen;
  isDraggingRef.current = isDragging;
  hoveredIdRef.current = hoveredId;
  routeRef.current = route;

  const markInteraction = useCallback(() => {
    lastInteractionRef.current = performance.now();
  }, []);

  // === GENTLE, SLOW AUTO-MOTION ACROSS PINNED REGIONS (with idle resume) ===
  useEffect(() => {
    let rafId = 0;
    let lastNow = performance.now();
    const CYCLE_SEC = 42; // Calm, unhurried editorial pan + gentle zoom
    const IDLE_RESUME_MS = 14000;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;

      const geo = routeRef.current;

      // Optional gentle auto-resume after inactivity if user did not explicitly click Pause
      if (
        !isPlayingRef.current &&
        !manualPauseRef.current &&
        !goproOpenRef.current &&
        !isDraggingRef.current &&
        !hoveredIdRef.current &&
        lastInteractionRef.current > 0 &&
        now - lastInteractionRef.current > IDLE_RESUME_MS
      ) {
        isPlayingRef.current = true;
        setIsPlaying(true);
        setPreset(null);
      }

      // Immediately pause while hovering a pin, dragging, or viewing the stop modal
      const running =
        isPlayingRef.current &&
        !goproOpenRef.current &&
        !isDraggingRef.current &&
        !hoveredIdRef.current;

      // Subtle breathing pointer parallax synced strictly to vector map + pins
      const pLerp = 1 - Math.exp(-4.0 * dt);
      parallaxCurRef.current.x += (parallaxGoalRef.current.x - parallaxCurRef.current.x) * pLerp;
      parallaxCurRef.current.y += (parallaxGoalRef.current.y - parallaxCurRef.current.y) * pLerp;

      let sceneIdx = 0;
      let cyclePct = (clockRef.current / CYCLE_SEC) * 100;
      let activeStopId: string | null = null;

      if (running && geo.totalLen > 1) {
        clockRef.current = (clockRef.current + dt) % CYCLE_SEC;
        const t = clockRef.current;
        cyclePct = (t / CYCLE_SEC) * 100;

        let progress = 0;
        let camScale = 1.0;
        let camCx = 50;
        let camCy = 50;

        if (t < 8.5) {
          // Scene 1: Wide crisp establishing shot -> subtle push toward Americas
          sceneIdx = 0;
          const u = easeInOutCubic(t / 8.5);
          progress = u * 0.1;
          camScale = 1.0 + u * 0.36;
          camCx = 50 - u * 10.5;
          camCy = 50 + u * 10.5;
        } else if (t < 20.5) {
          // Scene 2: Calm drift along the Brazilian coastal route
          sceneIdx = 1;
          const u = easeInOutCubic((t - 8.5) / 12.0);
          progress = 0.1 + u * 0.42;
          const sp = samplePolyline(geo.dense, geo.cumLen, geo.totalLen, progress * geo.totalLen);
          camScale = 1.72 + Math.sin(u * Math.PI) * 0.32;
          camCx = sp.x + 2.5;
          camCy = sp.y;
        } else if (t < 33.0) {
          // Scene 3: Smooth tracking pan through Uruguay & Argentina toward Patagonia
          sceneIdx = 2;
          const u = easeInOutCubic((t - 20.5) / 12.5);
          progress = 0.52 + u * 0.48;
          const sp = samplePolyline(geo.dense, geo.cumLen, geo.totalLen, progress * geo.totalLen);
          camScale = 1.82 + u * 0.45 + Math.sin(t * 0.35) * 0.04;
          camCx = sp.x + 1.0;
          camCy = sp.y - 1.0;
        } else {
          // Scene 4: Ushuaia arrival hold -> gentle wide pull-back to loop cleanly
          sceneIdx = 3;
          const u = (t - 33.0) / 9.0;
          if (u < 0.38) {
            progress = 1.0;
            const hold = easeInOutCubic(u / 0.38);
            const sp = samplePolyline(geo.dense, geo.cumLen, geo.totalLen, geo.totalLen);
            camScale = 2.28 + Math.sin(hold * Math.PI) * 0.16;
            camCx = sp.x + 0.8;
            camCy = sp.y - 1.2;
          } else {
            const back = easeInOutCubic((u - 0.38) / 0.62);
            progress = 1.0 - back;
            camScale = 2.28 - back * 1.28;
            camCx = 29.8 + (50 - 29.8) * back;
            camCy = 88.0 + (50 - 88.0) * back;
          }
        }

        goalDistRef.current = progress * geo.totalLen;
        curDistRef.current += (goalDistRef.current - curDistRef.current) * (1 - Math.exp(-3.2 * dt));
        goalViewRef.current = clampView({ scale: camScale, cx: camCx, cy: camCy });

        // Highlight nearest stop along the active video playhead
        let bestDelta = 1e9;
        for (const { stop } of geo.stopsXY) {
          const d = Math.abs((geo.stopDist[stop.id] ?? 0) - curDistRef.current);
          if (d < bestDelta) {
            bestDelta = d;
            activeStopId = stop.id;
          }
        }
      } else {
        const hov = hoveredIdRef.current;
        if (hov && geo.stopDist[hov] != null) {
          goalDistRef.current = geo.stopDist[hov];
        }
        curDistRef.current += (goalDistRef.current - curDistRef.current) * (1 - Math.exp(-7.5 * dt));
      }

      if (!isDraggingRef.current) {
        const camLerp = 1 - Math.exp((running ? -2.4 : -4.2) * dt);
        const g = goalViewRef.current;
        curViewRef.current = {
          scale: curViewRef.current.scale + (g.scale - curViewRef.current.scale) * camLerp,
          cx: curViewRef.current.cx + (g.cx - curViewRef.current.cx) * camLerp,
          cy: curViewRef.current.cy + (g.cy - curViewRef.current.cy) * camLerp,
        };
      }

      const pAmp = 1.25 / Math.max(1, curViewRef.current.scale * 0.65);
      const renderedView = clampView({
        scale: curViewRef.current.scale,
        cx: curViewRef.current.cx + parallaxCurRef.current.x * pAmp,
        cy: curViewRef.current.cy + parallaxCurRef.current.y * pAmp,
      });

      const pose = samplePolyline(geo.dense, geo.cumLen, geo.totalLen, curDistRef.current);

      setFrame({
        view: renderedView,
        dist: curDistRef.current,
        pose,
        sceneIdx,
        cyclePct,
        activeStopId,
        pulse: (now * 0.002) % 1,
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleSelectStop = useCallback(
    (dest: DiaryDestination, openGoPro = true) => {
      markInteraction();
      setIsPlaying(false);
      setPreset(null);
      setLocalSelectedId(dest.id);
      setHoveredId(null);
      setSelectionFlash((n) => n + 1);
      setLastSelectionNote(`Parada selecionada: ${dest.city} (KM ${dest.kmMarker ?? 0})`);

      const pt = lngLatToPct(dest.lng, dest.lat);
      goalViewRef.current = clampView({
        scale: Math.max(curViewRef.current.scale, 2.45),
        cx: pt.x,
        cy: pt.y,
      });
      const d = routeRef.current.stopDist[dest.id];
      if (d != null) goalDistRef.current = d;

      onSelect(dest);
      if (openGoPro) setGoproOpen(true);
    },
    [onSelect, markInteraction]
  );

  const applyPreset = (key: VideoMapPreset) => {
    markInteraction();
    setIsPlaying(false);
    setPreset(key);
    goalViewRef.current = PRESET_VIEWS[key].view;
  };

  const adjustZoom = (factor: number) => {
    markInteraction();
    setIsPlaying(false);
    setPreset(null);
    goalViewRef.current = clampView({
      ...goalViewRef.current,
      scale: goalViewRef.current.scale * factor,
    });
  };

  const focusCurrent = () => {
    if (!currentLocationStop) return;
    handleSelectStop(currentLocationStop, false);
    const pt = lngLatToPct(currentLocationStop.lng, currentLocationStop.lat);
    goalViewRef.current = clampView({ scale: 3.1, cx: pt.x, cy: pt.y });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    markInteraction();
    if (curViewRef.current.scale <= 1.02) return;
    setIsPlaying(false);
    setPreset(null);
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      cx: curViewRef.current.cx,
      cy: curViewRef.current.cy,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    parallaxGoalRef.current = {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1,
    };

    if (dragRef.current.active) {
      markInteraction();
      const aspect = rect.width / Math.max(1, rect.height);
      const vb = computeSvgViewBox(curViewRef.current, aspect);
      const dxMapPct = ((e.clientX - dragRef.current.x) / Math.max(1, rect.width)) * (vb.vbW / VB_W) * 100;
      const dyMapPct = ((e.clientY - dragRef.current.y) / Math.max(1, rect.height)) * (vb.vbH / VB_H) * 100;
      const next = clampView({
        scale: curViewRef.current.scale,
        cx: dragRef.current.cx - dxMapPct,
        cy: dragRef.current.cy - dyMapPct,
      });
      curViewRef.current = next;
      goalViewRef.current = next;
    }
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const view = frame.view;
  const inv = 1 / Math.sqrt(view.scale);
  const strokeUnit = 1 / view.scale;

  // Delicate thin dotted route segments (no thick yellow fill or glow!)
  const activeTailSpan = Math.max(2.2, route.totalLen * 0.12);
  const drawnRoutePath = slicePath(route.dense, route.cumLen, route.totalLen, 0, frame.dist);
  const activeTailPath = slicePath(
    route.dense,
    route.cumLen,
    route.totalLen,
    Math.max(0, frame.dist - activeTailSpan),
    frame.dist
  );

  // Compute exact SVG viewBox matching the container aspect ratio so continents NEVER stretch on mobile!
  const activeVb = computeSvgViewBox(view, containerAspect);
  const { vbX, vbY, vbW, vbH } = activeVb;

  const skateVp = mapPctToViewportPct(frame.pose.x, frame.pose.y, activeVb);
  const skateVisible = skateVp.vx > -6 && skateVp.vx < 106 && skateVp.vy > -6 && skateVp.vy < 106;

  return (
    <>
      <div
        className={
          embedded
            ? 'w-full relative bg-white rounded-2xl overflow-hidden border border-[#1B201F]/14 shadow-sm'
            : `w-screen relative left-1/2 -translate-x-1/2 bg-white ${
                seamlessTop ? 'border-b border-[#1B201F]/14' : 'border-y border-[#1B201F]/14'
              }`
        }
      >
        {/* === FULL-BLEED OR EMBEDDED VECTOR VIEWPORT === */}
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            handlePointerUp();
            parallaxGoalRef.current = { x: 0, y: 0 };
          }}
          className={`relative w-full overflow-hidden select-none bg-white ${
            embedded
              ? 'h-[235px] sm:h-[265px]'
              : compact
                ? 'h-[245px] sm:h-auto sm:aspect-[2.24/1] sm:min-h-[340px] max-h-[540px]'
                : 'h-[275px] sm:h-auto sm:aspect-[2.405/1] sm:min-h-[380px] max-h-[580px]'
          } ${
            view.scale > 1.02
              ? isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : 'cursor-default'
          }`}
        >
          {/* Crisp Infinite-Resolution Vector World Map SVG (true 1:1 proportions at every screen size!) */}
          <svg
            viewBox={`${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}`}
            preserveAspectRatio="xMidYMid meet"
            aria-label="Mapa vetorial editorial animado — Skate Nômade"
            className="absolute inset-0 w-full h-full block pointer-events-none select-none"
          >
            {/* Airy Minimal Editorial Grid */}
            <g stroke="#E6E9EC" strokeWidth={0.6 * strokeUnit}>
              {VECTOR_CACHE.latLines.map((d, i) => (
                <path key={`lat-${i}`} d={d} fill="none" />
              ))}
              {VECTOR_CACHE.lngLines.map((d, i) => (
                <path key={`lng-${i}`} d={d} fill="none" />
              ))}
            </g>

            {/* Clean White/Off-White Continents with Thin Charcoal-Slate Vector Outlines */}
            <g strokeLinejoin="round" strokeLinecap="round">
              {VECTOR_CACHE.countries.map((c) => (
                <path
                  key={c.id}
                  d={c.d}
                  fill={c.isBrazil ? '#EFE9D6' : c.isRoute ? '#F5F2E8' : '#F4F5F6'}
                  stroke={c.isRoute ? '#1B201F' : '#4A5257'}
                  strokeWidth={(c.isRoute ? 1.15 : 0.65) * strokeUnit}
                />
              ))}
            </g>

            {/* Full Planned Route — Ultra-Fine Faint Black Dotted Line */}
            {route.fullPath && (
              <path
                d={route.fullPath}
                fill="none"
                stroke="#1B201F"
                strokeWidth={1.1 * inv}
                strokeDasharray={`${2.0 * inv} ${3.8 * inv}`}
                strokeLinecap="round"
                opacity={0.28}
              />
            )}

            {/* Traveled Route — Delicate Thin Black Dotted Line (no thick border or glow!) */}
            {drawnRoutePath && (
              <path
                d={drawnRoutePath}
                fill="none"
                stroke="#1B201F"
                strokeWidth={1.35 * inv}
                strokeDasharray={`${2.4 * inv} ${3.6 * inv}`}
                strokeLinecap="round"
                opacity={0.62}
              />
            )}

            {/* Subtle Active Segment Highlight immediately behind the Skate (still fine dotted!) */}
            {activeTailPath && (
              <path
                d={activeTailPath}
                fill="none"
                stroke="#1B201F"
                strokeWidth={1.5 * inv}
                strokeDasharray={`${2.6 * inv} ${3.2 * inv}`}
                strokeLinecap="round"
                opacity={0.88}
              />
            )}
          </svg>

          {/* Subtle seamless white top mist when transitioning directly beneath a hero banner */}
          {seamlessTop && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-12 sm:h-16 pointer-events-none z-[5]"
              style={{
                background:
                  'linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0.68) 45%, rgba(255,255,255,0) 100%)',
              }}
            />
          )}

          {/* Top-Left Minimal Scene Tag (aligned with content container) */}
          <div className="absolute inset-x-0 top-3 sm:top-4 z-10 pointer-events-none">
            <div className="max-w-6xl mx-auto px-4 sm:px-8 flex items-center">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/94 border border-[#1B201F]/16 text-[#1B201F] shadow-xs">
                <span className="w-5 h-5 rounded-md bg-[#F2C94C] border border-[#1B201F] flex items-center justify-center shrink-0">
                  <Compass className="w-3 h-3 text-[#1B201F]" />
                </span>
                <span className="text-[11px] font-bold tracking-tight">
                  {isPlaying && !hoveredId ? SCENE_LABELS[frame.sceneIdx] : 'Mapa Editorial · Rota Nômade'}
                </span>
              </div>
            </div>
          </div>

          {/* === YELLOW + BLACK SKATE MARKER (leaning into turns, pointer-events-none!) === */}
          {skateVisible && (
            <div
              aria-hidden="true"
              className="absolute z-[15] pointer-events-none"
              style={{
                left: `${skateVp.vx.toFixed(3)}%`,
                top: `${skateVp.vy.toFixed(3)}%`,
                transform: `translate(-50%, -50%) rotate(${(frame.pose.angleDeg + frame.pose.leanDeg * 0.45).toFixed(1)}deg)`,
                willChange: 'transform, left, top',
              }}
            >
              <svg
                width={view.scale > 1.8 ? '38' : '32'}
                height={view.scale > 1.8 ? '19' : '16'}
                viewBox="0 0 52 26"
                className="relative drop-shadow-[0_2px_3px_rgba(20,24,23,0.32)]"
              >
                <rect x="8" y="1" width="7" height="4.4" rx="1.6" fill="#F2C94C" stroke="#1B201F" strokeWidth="1.1" />
                <rect x="8" y="20.6" width="7" height="4.4" rx="1.6" fill="#F2C94C" stroke="#1B201F" strokeWidth="1.1" />
                <rect x="37" y="1" width="7" height="4.4" rx="1.6" fill="#F2C94C" stroke="#1B201F" strokeWidth="1.1" />
                <rect x="37" y="20.6" width="7" height="4.4" rx="1.6" fill="#F2C94C" stroke="#1B201F" strokeWidth="1.1" />
                <path
                  d="M2,13 C2,7 7.5,5.2 14,5.4 L38,5.4 C44.5,5.2 50,7 50,13 C50,19 44.5,20.8 38,20.6 L14,20.6 C7.5,20.8 2,19 2,13 Z"
                  fill="#1B201F"
                  stroke="#F2C94C"
                  strokeWidth="1.6"
                />
                <path d="M26,13 C22.5,8.2 17.5,8.6 19.2,12 C20.3,13.6 23,13.6 26,13 Z" fill="#4BB6E8" />
                <path d="M26,13 C29.5,8.2 34.5,8.6 32.8,12 C31.7,13.6 29,13.6 26,13 Z" fill="#2E86B5" />
                <path d="M26,13 C23,16.8 19.8,17.8 20.9,14.6 C22,13.6 24,13 26,13 Z" fill="#2E86B5" />
                <path d="M26,13 C29,16.8 32.2,17.8 31.1,14.6 C30,13.6 28,13 26,13 Z" fill="#4BB6E8" />
                <rect x="25.1" y="9.5" width="1.8" height="7" rx="0.9" fill="#0F171A" />
              </svg>
            </div>
          )}

          {/* === 100% UNBLOCKED INTERACTIVE YELLOW + BLACK PINS === */}
          <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
            {route.stopsXY.map(({ stop: dest, x: mx, y: my }, idx) => {
              const vp = mapPctToViewportPct(mx, my, activeVb);
              if (vp.vx < -4 || vp.vx > 104 || vp.vy < -4 || vp.vy > 107) return null;

              const isSelected = resolvedSelectedId === dest.id;
              const isHovered = hoveredId === dest.id;
              const isTourActive = isPlaying && frame.activeStopId === dest.id;
              const isCurrent = Boolean(dest.isCurrentLocation);
              const isPrimaryActive = isHovered || isSelected || isTourActive;

              // Show labels sparingly to prevent overlap even with dozens of cities:
              // - Always show on hover
              // - Otherwise show active/tour stop, and current location only if paused and not adjacent
              const showLabel =
                isHovered ||
                (!hoveredId &&
                  (isTourActive ||
                    isSelected ||
                    (isCurrent && !isPlaying && Math.abs(idx - activeStopIndex) > 1)));

              return (
                <button
                  key={dest.id}
                  type="button"
                  data-map-pin="true"
                  aria-label={`Abrir parada ${dest.title}, ${dest.country} em visão GoPro`}
                  onMouseEnter={() => {
                    markInteraction();
                    setHoveredId(dest.id);
                  }}
                  onMouseLeave={() => {
                    markInteraction();
                    setHoveredId((prev) => (prev === dest.id ? null : prev));
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectStop(dest, true);
                  }}
                  style={{
                    left: `${vp.vx.toFixed(3)}%`,
                    top: `${vp.vy.toFixed(3)}%`,
                    transform: 'translate(-50%, -100%)',
                    zIndex: isHovered ? 48 : isSelected || isTourActive ? 38 : isCurrent ? 30 : 20,
                    willChange: 'left, top',
                  }}
                  className="absolute p-1 pointer-events-auto group cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B201F] rounded-full flex flex-col items-center active:scale-95"
                >
                  {showLabel && (
                    <span
                      className={`mb-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap border shadow-sm leading-tight pointer-events-none ${
                        isSelected || isTourActive
                          ? 'bg-[#1B201F] text-[#F2C94C] border-[#1B201F]'
                          : isCurrent
                            ? 'bg-[#F2C94C] text-[#1B201F] border-[#1B201F]'
                            : 'bg-white/96 text-[#1B201F] border-[#1B201F]/35'
                      }`}
                    >
                      {dest.city}
                    </span>
                  )}

                  <span className="relative flex items-center justify-center transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:scale-110">
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 w-2.5 h-1 rounded-full bg-[#1B201F]/22 blur-[1px] pointer-events-none"
                    />
                    <svg
                      width={isPrimaryActive ? '22' : isCurrent ? '18' : '14'}
                      height={isPrimaryActive ? '29' : isCurrent ? '24' : '19'}
                      viewBox="0 0 30 38"
                      className="drop-shadow-[0_1.5px_2px_rgba(20,24,23,0.26)]"
                    >
                      <path
                        d="M15 36 C12.5 27.5 3 20.5 3 13 A12 12 0 1 1 27 13 C27 20.5 17.5 27.5 15 36 Z"
                        fill={isSelected || isHovered || isTourActive ? '#FFD95A' : '#F2C94C'}
                        stroke="#1B201F"
                        strokeWidth={isSelected || isTourActive ? '2.5' : '2.1'}
                        strokeLinejoin="round"
                      />
                      <circle cx="15" cy="13" r="4.6" fill="#FFFFFF" stroke="#1B201F" strokeWidth="1.7" />
                      {(isCurrent || isSelected || isTourActive) && (
                        <circle cx="15" cy="13" r="2.0" fill="#1B201F" />
                      )}
                    </svg>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hairline Cinematic Video Timeline Bar */}
        <div className="h-[3px] w-full bg-[#1B201F]/10 overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-[#E8B84B]"
            style={{ width: `${frame.cyclePct.toFixed(1)}%` }}
          />
        </div>

        {/* Minimalist Controls Bar BELOW Viewport (aligned with page content!) */}
        <div className="w-full bg-[#F5F4F0] border-b border-[#1B201F]/10">
          <div
            className={
              embedded
                ? 'w-full px-3 py-2 flex flex-wrap items-center justify-between gap-1.5'
                : 'max-w-6xl mx-auto px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2'
            }
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(PRESET_VIEWS) as VideoMapPreset[]).map((key) => {
                const active = preset === key && !isPlaying;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1B201F] text-[#F2C94C]'
                        : 'bg-white text-[#1B201F] border border-[#1B201F]/14 hover:bg-[#EFECE3]'
                    }`}
                  >
                    {key === 'mundo' && <Globe className="w-3 h-3" />}
                    {PRESET_VIEWS[key].label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying((prev) => {
                    const next = !prev;
                    setManualPause(!next);
                    if (next) {
                      setPreset(null);
                      setLocalSelectedId(null);
                    } else {
                      markInteraction();
                    }
                    return next;
                  });
                }}
                title={isPlaying ? 'Pausar movimento automático' : 'Retomar movimento automático'}
                aria-label={isPlaying ? 'Pausar movimento automático' : 'Retomar movimento automático'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                  isPlaying
                    ? 'bg-[#F2C94C] text-[#1B201F] border-[#1B201F]'
                    : 'bg-white text-[#1B201F] border-[#1B201F]/15 hover:bg-[#EFECE3]'
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isPlaying ? 'Pausar' : 'Reproduzir'}</span>
              </button>

              <button
                type="button"
                onClick={() => adjustZoom(0.75)}
                disabled={view.scale <= 1.04}
                aria-label="Diminuir zoom"
                className="p-1.5 rounded-xl bg-white text-[#1B201F] border border-[#1B201F]/14 hover:bg-[#EFECE3] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => adjustZoom(1.38)}
                disabled={view.scale >= 4.3}
                aria-label="Aumentar zoom"
                className="p-1.5 rounded-xl bg-white text-[#1B201F] border border-[#1B201F]/14 hover:bg-[#EFECE3] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => applyPreset('mundo')}
                aria-label="Resetar visão do mapa-múndi"
                className="p-1.5 rounded-xl bg-white text-[#1B201F] border border-[#1B201F]/14 hover:bg-[#EFECE3] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              {currentLocationStop && (
                <button
                  type="button"
                  onClick={focusCurrent}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#1B201F] text-[#F2C94C] text-[11px] font-bold hover:bg-[#2F3E3D] transition-colors cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Agora</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Active Stop Summary Strip (aligned with page content!) */}
        {activeStop && (
          <div className="w-full bg-white">
            <div
              key={`${activeStop.id}-${selectionFlash}`}
              className={
                embedded
                  ? 'w-full px-3 py-2.5 flex flex-wrap items-center justify-between gap-2'
                  : 'max-w-6xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3'
              }
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="px-2.5 py-1 rounded-lg bg-[#F2C94C] text-[#1B201F] border-2 border-[#1B201F] font-mono font-extrabold text-[11px] tabular-nums shrink-0 leading-none">
                  KM {activeStop.kmMarker ?? 0}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm sm:text-base font-bold text-[#1B201F] truncate">
                      {activeStop.title}
                      <span className="font-normal text-[#1B201F]/65"> · {activeStop.country}</span>
                    </p>
                    {lastSelectionNote && !isPlaying && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#2E7D54]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Ativa
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#1B201F]/68 truncate">
                    Parada {activeStopIndex + 1}/{sortedStops.length} · {activeStop.routeGroup}
                    {roadMeta ? ` · ${roadMeta.label}` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSelectStop(activeStop, true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1B201F] text-[#F2C94C] text-xs font-bold hover:bg-[#2F3E3D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Abrir parada
              </button>
            </div>
          </div>
        )}
      </div>

      {/* === REAL FISH-EYE / GOPRO STOP MODAL === */}
      <NomadeGoProModal
        open={goproOpen}
        destination={activeStop}
        destinations={sortedStops}
        accessMode={accessMode}
        onClose={() => setGoproOpen(false)}
        onSelectStop={(dest) => {
          setIsPlaying(false);
          setLocalSelectedId(dest.id);
          setSelectionFlash((n) => n + 1);
          setLastSelectionNote(`Parada selecionada: ${dest.city} (KM ${dest.kmMarker ?? 0})`);
          const pt = lngLatToPct(dest.lng, dest.lat);
          goalViewRef.current = clampView({
            scale: Math.max(curViewRef.current.scale, 2.45),
            cx: pt.x,
            cy: pt.y,
          });
          const d = routeRef.current.stopDist[dest.id];
          if (d != null) goalDistRef.current = d;
          onSelect(dest);
        }}
        onSubscribeClick={onSubscribeClick}
        onMemberLoginClick={onMemberLoginClick}
      />
    </>
  );
};
