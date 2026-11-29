import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store/useStore';
import {
  Building2,
  Server,
  X,
  ShieldAlert,
  Cpu,
  Activity,
  AlertTriangle,
  Route,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  BookOpen,
  FlaskConical,
  Home,
  Utensils,
  Trophy,
  ShieldCheck,
  Car,
  DoorOpen,
  Droplets,
  Landmark,
} from 'lucide-react';

// Balanced 5-tier hierarchical campus topology (zero line intersections, generous spacing)
const TOPOLOGY_POSITIONS: Record<string, { x: number; y: number }> = {
  // Tier 1: Residential, Recreation & Dining
  'Main Hostel': { x: 260, y: 130 },
  'Sports Area': { x: 810, y: 130 },
  'Central Canteen': { x: 1360, y: 130 },

  // Tier 2: Knowledge & Core IT Spine
  'Computer Laboratory A': { x: 260, y: 360 },
  'Central Library': { x: 810, y: 360 },
  'Main Server Room': { x: 1360, y: 360 },

  // Tier 3: Engineering Lab Complex
  'CSE Lab Complex': { x: 260, y: 590 },
  'ECE Lab Complex': { x: 810, y: 590 },
  'Mechanical Lab': { x: 1360, y: 590 },

  // Tier 4: Academic Blocks & Facilities
  'Washrooms Block A': { x: 145, y: 820 },
  'Academic Block A': { x: 485, y: 820 },
  'Academic Block B': { x: 905, y: 820 },
  'Academic Block C': { x: 1360, y: 820 },

  // Tier 5: Administration, Entry & Parking
  'Security Office': { x: 145, y: 1050 },
  'Main Gate': { x: 455, y: 1050 },
  'Administration Block': { x: 810, y: 1050 },
  'Student Parking': { x: 1165, y: 1050 },
  'Parking Area': { x: 1475, y: 1050 },
};

// Planar campus infrastructure & pathway topology (zero intersecting lines)
const CAMPUS_CONNECTIONS: Array<[string, string]> = [
  // Tier 1 horizontal + vertical links to Tier 2
  ['Main Hostel', 'Sports Area'],
  ['Sports Area', 'Central Canteen'],
  ['Main Hostel', 'Computer Laboratory A'],
  ['Sports Area', 'Central Library'],
  ['Central Canteen', 'Main Server Room'],

  // Tier 2 horizontal + vertical links to Tier 3
  ['Computer Laboratory A', 'Central Library'],
  ['Central Library', 'Main Server Room'],
  ['Computer Laboratory A', 'CSE Lab Complex'],
  ['Central Library', 'ECE Lab Complex'],
  ['Main Server Room', 'Mechanical Lab'],

  // Tier 3 horizontal + links to Tier 4
  ['CSE Lab Complex', 'ECE Lab Complex'],
  ['ECE Lab Complex', 'Mechanical Lab'],
  ['CSE Lab Complex', 'Academic Block A'],
  ['ECE Lab Complex', 'Academic Block B'],
  ['Mechanical Lab', 'Academic Block C'],

  // Tier 4 horizontal + link to Tier 5
  ['Washrooms Block A', 'Academic Block A'],
  ['Academic Block A', 'Academic Block B'],
  ['Academic Block B', 'Academic Block C'],
  ['Academic Block B', 'Administration Block'],

  // Tier 5 horizontal spine
  ['Security Office', 'Main Gate'],
  ['Main Gate', 'Administration Block'],
  ['Administration Block', 'Student Parking'],
  ['Student Parking', 'Parking Area'],
];

interface PositionedLoc {
  [key: string]: any;
  renderX: number;
  renderY: number;
}

function computeTopologyLayout(locs: any[]): PositionedLoc[] {
  const nodes: PositionedLoc[] = locs.map((loc, idx) => {
    const mapped = TOPOLOGY_POSITIONS[loc.name];
    return {
      ...loc,
      renderX: mapped ? mapped.x : typeof loc.x === 'number' ? loc.x : 260 + (idx % 4) * 360,
      renderY: mapped ? mapped.y : typeof loc.y === 'number' ? loc.y : 140 + Math.floor(idx / 4) * 230,
    };
  });

  // Safety-net collision separation for any dynamic or custom locations
  const minDx = 270;
  const minDy = 205;
  for (let iter = 0; iter < 40; iter++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = b.renderX - a.renderX;
        const dy = b.renderY - a.renderY;
        if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
          moved = true;
          const pushX = dx >= 0 ? (minDx - Math.abs(dx)) / 2 : -(minDx - Math.abs(dx)) / 2;
          const pushY = dy >= 0 ? (minDy - Math.abs(dy)) / 2 : -(minDy - Math.abs(dy)) / 2;
          if (Math.abs(dx) > Math.abs(dy)) {
            a.renderX -= pushX;
            b.renderX += pushX;
          } else {
            a.renderY -= pushY;
            b.renderY += pushY;
          }
        }
      }
    }
    if (!moved) break;
  }

  return nodes;
}

function getBuildingIcon(loc: any) {
  const name = (loc.name || '').toLowerCase();
  const type = (loc.type || '').toUpperCase();
  const props = { size: 36, strokeWidth: 2, className: 'text-white drop-shadow-md' };

  if (type === 'SERVER_ROOM' || name.includes('server')) return <Server {...props} />;
  if (name.includes('library')) return <BookOpen {...props} />;
  if (name.includes('hostel')) return <Home {...props} />;
  if (name.includes('canteen')) return <Utensils {...props} />;
  if (name.includes('sports')) return <Trophy {...props} />;
  if (name.includes('security')) return <ShieldCheck {...props} />;
  if (name.includes('gate')) return <DoorOpen {...props} />;
  if (name.includes('parking')) return <Car {...props} />;
  if (name.includes('washroom')) return <Droplets {...props} />;
  if (name.includes('admin')) return <Landmark {...props} />;
  if (type === 'LAB' || name.includes('lab')) return <FlaskConical {...props} />;
  return <Building2 {...props} />;
}

export default function DigitalTwin() {
  const { locations, complaints } = useStore();
  const [selectedLoc, setSelectedLoc] = useState<any>(null);
  const [hoveredLocId, setHoveredLocId] = useState<string | null>(null);

  // Pan & Zoom state
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 1200, height: 700 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const positionedLocations = useMemo(
    () => computeTopologyLayout(locations),
    [locations]
  );

  // Tight balanced SVG viewBox around the actual topology so it fills the container edge-to-edge
  const viewBoxBounds = useMemo(() => {
    if (positionedLocations.length === 0) {
      return { minX: 0, minY: 0, width: 1620, height: 1180 };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const loc of positionedLocations) {
      const halfLabel = Math.max(85, loc.name.length * 5.2 + 20);
      minX = Math.min(minX, loc.renderX - halfLabel);
      maxX = Math.max(maxX, loc.renderX + halfLabel);
      minY = Math.min(minY, loc.renderY - 102); // top of health badge
      maxY = Math.max(maxY, loc.renderY + 110); // bottom of name pill
    }

    const padX = 50;
    const padY = 36;
    return {
      minX: Math.round(minX - padX),
      minY: Math.round(minY - padY),
      width: Math.round(maxX - minX + padX * 2),
      height: Math.round(maxY - minY + padY * 2),
    };
  }, [positionedLocations]);

  const locationByName = useMemo(() => {
    const map = new Map<string, PositionedLoc>();
    for (const l of positionedLocations) {
      map.set(l.name, l);
    }
    return map;
  }, [positionedLocations]);

  const computeLocationScore = useCallback(
    (loc: any): number => {
      if (typeof loc.healthScore === 'number') return loc.healthScore;
      const active = complaints.filter(
        (c) => (c.asset?.locationId === loc.id || c.locationId === loc.id) && c.status !== 'RESOLVED'
      );
      if (active.length === 0 && !(loc.assets || []).some((a: any) => a.status !== 'HEALTHY')) {
        return 100;
      }
      const penalty = active.reduce((acc, c) => {
        if (c.priority === 'CRITICAL') return acc + 25;
        if (c.priority === 'HIGH') return acc + 15;
        if (c.priority === 'MEDIUM') return acc + 8;
        return acc + 4;
      }, 0);
      return Math.max(0, Math.min(100, 100 - penalty));
    },
    [complaints]
  );

  // Strict status colors per health thresholds: Green (90-100%), Yellow (60-89%), Red (<60%)
  const getLocVisualStatus = useCallback(
    (loc: any) => {
      const score = computeLocationScore(loc);
      const active = complaints.filter(
        (c) => (c.asset?.locationId === loc.id || c.locationId === loc.id) && c.status !== 'RESOLVED'
      );
      const hasCriticalAsset = (loc.assets || []).some(
        (a: any) => a.status === 'CRITICAL' || a.reliabilityScore < 60
      );

      let tier: 'HEALTHY' | 'WARNING' | 'CRITICAL' = 'HEALTHY';
      if (score < 60 || active.some((c) => c.priority === 'CRITICAL') || hasCriticalAsset) {
        tier = score < 60 ? 'CRITICAL' : score < 90 ? 'WARNING' : 'CRITICAL';
      } else if (score < 90 || active.length > 0) {
        tier = 'WARNING';
      }

      // Badge & ring strictly match percentage bands (90-100 Green, 60-89 Yellow, <60 Red)
      if (score < 60) {
        return {
          score,
          tier: 'CRITICAL' as const,
          fill: 'rgba(239, 68, 68, 0.28)',
          stroke: '#ef4444',
          badgeBg: '#450a0a',
          badgeText: '#fecaca',
          glow: 'rgba(239, 68, 68, 0.45)',
        };
      }
      if (score < 90 || tier === 'WARNING') {
        return {
          score,
          tier: score < 60 ? ('CRITICAL' as const) : ('WARNING' as const),
          fill: 'rgba(234, 179, 8, 0.25)',
          stroke: '#eab308',
          badgeBg: '#3b2604',
          badgeText: '#fef08a',
          glow: 'rgba(234, 179, 8, 0.4)',
        };
      }
      return {
        score,
        tier: 'HEALTHY' as const,
        fill: 'rgba(16, 185, 129, 0.24)',
        stroke: '#10b981',
        badgeBg: '#042f24',
        badgeText: '#a7f3d0',
        glow: 'rgba(16, 185, 129, 0.35)',
      };
    },
    [computeLocationScore, complaints]
  );

  const getLocClusters = (locId: string) => {
    const active = complaints.filter(
      (c) =>
        (c.asset?.locationId === locId || c.locationId === locId) &&
        c.status !== 'RESOLVED' &&
        c.cluster
    );
    if (active.length === 0) return null;
    return active[0];
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setZoom((z) => Math.min(2.6, Math.max(0.6, Number((z + delta).toFixed(2)))));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node="true"]')) return;
    if ((e.target as HTMLElement).closest('[data-controls="true"]')) return;
    setIsPanning(true);
    panStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panStartRef.current) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    setPan({ x: panStartRef.current.panX + dx, y: panStartRef.current.panY + dy });
  };

  const stopPan = () => {
    setIsPanning(false);
    panStartRef.current = null;
  };

  const fitToScreen = useCallback(() => {
    setPan({ x: 0, y: 0 });
    setZoom(1);
  }, []);

  const resetView = useCallback(() => {
    setPan({ x: 0, y: 0 });
    setZoom(1);
  }, []);

  const activeHighlightName =
    selectedLoc?.name ||
    positionedLocations.find((l) => l.id === hoveredLocId)?.name ||
    null;

  const selectedComplaints = selectedLoc
    ? complaints.filter(
        (c: any) =>
          (c.asset?.locationId === selectedLoc.id || c.locationId === selectedLoc.id) &&
          c.status !== 'RESOLVED'
      )
    : [];

  const selectedVisual = selectedLoc ? getLocVisualStatus(selectedLoc) : null;

  // Responsive node geometry on narrower viewports
  const isCompactScreen = containerSize.width < 640;
  const hexR = isCompactScreen ? 46 : 54;
  const hexPoints = (cx: number, cy: number, r: number) => {
    const w = Math.round(r * 0.866);
    const hHalf = Math.round(r * 0.5);
    return `${cx},${cy - r} ${cx + w},${cy - hHalf} ${cx + w},${cy + hHalf} ${cx},${cy + r} ${cx - w},${cy + hHalf} ${cx - w},${cy - hHalf}`;
  };

  return (
    <div className="h-full flex flex-col space-y-4">
      {/* Header & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Campus Digital Twin Map
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Interactive campus infrastructure topology • Drag to pan, scroll to zoom, click any building to inspect
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs sm:text-sm bg-card/70 border border-white/10 px-4 py-2 rounded-2xl">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981]" />
            <span className="font-medium text-emerald-300">Healthy (90–100%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-yellow-500 shadow-[0_0_10px_#eab308]" />
            <span className="font-medium text-yellow-300">Warning (60–89%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
            <span className="font-medium text-red-300">Critical (&lt;60%)</span>
          </div>
        </div>
      </div>

      {/* Main Map + Optional Side Inspection Panel */}
      <div className="flex-1 flex flex-col lg:flex-row gap-5 min-h-[560px] overflow-hidden">
        {/* Interactive Pan/Zoom Topology Canvas */}
        <div
          ref={containerRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopPan}
          onPointerCancel={stopPan}
          className={`flex-1 bg-[#060b16] border border-cyan-500/20 rounded-3xl shadow-2xl relative overflow-hidden flex items-center justify-center select-none touch-none ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {/* Subtle architectural blueprint grid & ambient glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.08)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.06),transparent_60%)] pointer-events-none" />

          {/* Floating Zoom & Fit Controls */}
          <div
            data-controls="true"
            className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 bg-slate-900/95 backdrop-blur-md border border-white/15 rounded-2xl p-2 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.2).toFixed(2))))}
              className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <ZoomIn size={18} />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(2))))}
              className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut size={18} />
            </button>
            <div className="h-[1px] bg-white/10 my-0.5" />
            <button
              type="button"
              onClick={fitToScreen}
              className="p-2 hover:bg-cyan-500/20 rounded-xl text-cyan-300 transition-colors"
              title="Fit to Screen"
              aria-label="Fit to Screen"
            >
              <Maximize2 size={18} />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="p-2 hover:bg-white/10 rounded-xl text-white/80 transition-colors"
              title="Reset View"
              aria-label="Reset View"
            >
              <RotateCcw size={18} />
            </button>
            <span className="text-[11px] font-mono font-bold text-center text-cyan-300 pt-1 border-t border-white/10">
              {Math.round(zoom * 100)}%
            </span>
          </div>

          {/* Topology Counter Pill */}
          <div
            data-controls="true"
            className="hidden sm:flex absolute bottom-4 left-4 z-20 items-center gap-3 bg-slate-900/90 backdrop-blur-md border border-white/10 rounded-xl px-3.5 py-2 text-xs text-slate-300"
          >
            <span className="font-semibold text-cyan-400">
              {positionedLocations.length} Campus Locations
            </span>
            <span className="text-white/20">•</span>
            <span>{CAMPUS_CONNECTIONS.length} Infrastructure Links</span>
          </div>

          <div
            className="w-full h-full flex items-center justify-center transition-transform duration-75 ease-out"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <svg
              viewBox={`${viewBoxBounds.minX} ${viewBoxBounds.minY} ${viewBoxBounds.width} ${viewBoxBounds.height}`}
              className="w-full h-full max-w-full max-h-full p-2 sm:p-4 drop-shadow-2xl z-10"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <filter id="node-glow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Infrastructure Connection Lines */}
              <g>
                {CAMPUS_CONNECTIONS.map(([fromName, toName]) => {
                  const a = locationByName.get(fromName);
                  const b = locationByName.get(toName);
                  if (!a || !b) return null;

                  const isHighlighted =
                    activeHighlightName &&
                    (activeHighlightName === fromName || activeHighlightName === toName);

                  return (
                    <line
                      key={`${fromName}-${toName}`}
                      x1={a.renderX}
                      y1={a.renderY}
                      x2={b.renderX}
                      y2={b.renderY}
                      stroke={isHighlighted ? '#22d3ee' : 'rgba(56, 189, 248, 0.34)'}
                      strokeWidth={isHighlighted ? 4 : 2.75}
                      strokeDasharray={isHighlighted ? '10 6' : '8 7'}
                      strokeLinecap="round"
                      className="transition-all duration-200"
                    />
                  );
                })}
              </g>

              {/* Building Nodes */}
              {positionedLocations.map((loc) => {
                const isSelected = selectedLoc?.id === loc.id;
                const isHovered = hoveredLocId === loc.id;
                const visual = getLocVisualStatus(loc);
                const cx = loc.renderX;
                const cy = loc.renderY;
                const labelWidth = Math.max(150, loc.name.length * 10 + 30);

                return (
                  <g
                    key={loc.id}
                    data-node="true"
                    onClick={() => setSelectedLoc(loc)}
                    onMouseEnter={() => setHoveredLocId(loc.id)}
                    onMouseLeave={() => setHoveredLocId(null)}
                    className="cursor-pointer"
                  >
                    {/* Pulse aura for critical nodes */}
                    {visual.tier === 'CRITICAL' && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={hexR + 18}
                        fill="rgba(239, 68, 68, 0.16)"
                        className="animate-pulse"
                      />
                    )}

                    {/* Outer highlight ring when selected or hovered */}
                    {(isSelected || isHovered) && (
                      <polygon
                        points={hexPoints(cx, cy, hexR + 8)}
                        fill="none"
                        stroke={isSelected ? '#ffffff' : '#22d3ee'}
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        opacity={0.85}
                      />
                    )}

                    {/* Main Hexagonal Building Node */}
                    <polygon
                      points={hexPoints(cx, cy, hexR)}
                      fill={visual.fill}
                      stroke={isSelected ? '#ffffff' : visual.stroke}
                      strokeWidth={isSelected ? 4 : 3}
                      filter={isSelected || visual.tier === 'CRITICAL' ? 'url(#node-glow)' : undefined}
                    />

                    {/* Inner subtle backing circle for crisp icon legibility */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={Math.round(hexR * 0.56)}
                      fill="rgba(6, 11, 22, 0.55)"
                    />

                    {/* Sharp Building Icon */}
                    <foreignObject x={cx - 18} y={cy - 18} width="36" height="36">
                      <div className="w-full h-full flex items-center justify-center">
                        {getBuildingIcon(loc)}
                      </div>
                    </foreignObject>

                    {/* Health Percentage Badge — Consistently ABOVE Building Node */}
                    <g transform={`translate(${cx}, ${cy - hexR - 20})`}>
                      <rect
                        x="-38"
                        y="-15"
                        width="76"
                        height="30"
                        rx="15"
                        fill={visual.badgeBg}
                        stroke={visual.stroke}
                        strokeWidth="2.2"
                      />
                      <text
                        x="0"
                        y="5"
                        textAnchor="middle"
                        fill={visual.badgeText}
                        fontSize="15"
                        fontWeight="800"
                        style={{ letterSpacing: '0.02em' }}
                      >
                        {visual.score}%
                      </text>
                    </g>

                    {/* Building Name Label — Consistently BELOW Building Node */}
                    <g transform={`translate(${cx}, ${cy + hexR + 24})`}>
                      <rect
                        x={-labelWidth / 2}
                        y="-16"
                        width={labelWidth}
                        height="32"
                        rx="10"
                        fill="rgba(8, 13, 26, 0.94)"
                        stroke={isSelected ? '#22d3ee' : 'rgba(148, 163, 184, 0.28)'}
                        strokeWidth={isSelected ? 1.8 : 1.2}
                      />
                      <text
                        x="0"
                        y="5"
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="16"
                        fontWeight="700"
                        style={{ letterSpacing: '0.01em' }}
                      >
                        {loc.name}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Intelligence Side Panel */}
        <AnimatePresence>
          {selectedLoc && selectedVisual && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="w-full lg:w-[390px] bg-card border border-white/10 rounded-3xl shadow-2xl overflow-y-auto flex flex-col shrink-0 max-h-[55vh] lg:max-h-full scrollbar-thin"
            >
              <div
                className={`p-6 border-b border-white/10 ${
                  selectedVisual.score < 60
                    ? 'bg-red-500/20'
                    : selectedVisual.score < 90
                    ? 'bg-yellow-500/20'
                    : 'bg-emerald-500/20'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-xl font-bold">{selectedLoc.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 uppercase tracking-wider">
                      {selectedLoc.type} • {selectedLoc.assets?.length || 0} Assets
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedLoc(null)}
                    className="bg-black/30 p-1.5 rounded-full hover:bg-black/50 transition-colors"
                    aria-label="Close inspection panel"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
                    <Activity size={16} /> Status: {selectedVisual.tier}
                  </div>
                  <span className="text-sm font-black px-3 py-1 rounded-lg bg-black/40 border border-white/10">
                    {selectedVisual.score}% Health
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Risk & Intelligence Summary */}
                {getLocClusters(selectedLoc.id) && (
                  <div className="bg-orange-500/10 border border-orange-500/25 rounded-2xl p-4 shadow-lg relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                      <Route size={56} />
                    </div>
                    <h4 className="text-orange-400 font-bold text-xs uppercase tracking-wider mb-2 flex items-center gap-2">
                      <AlertTriangle size={14} /> Active Ripple Intelligence
                    </h4>
                    <div className="space-y-2 mt-3 relative z-10">
                      <div>
                        <p className="text-[10px] text-muted-foreground">Linked Asset / Cause</p>
                        <p className="text-sm font-bold text-white">
                          {getLocClusters(selectedLoc.id).asset?.name || 'Infrastructure Cluster'}
                        </p>
                      </div>
                      <div className="flex justify-between">
                        <div>
                          <p className="text-[10px] text-muted-foreground">Est. Students Affected</p>
                          <p className="text-sm font-bold text-red-400">
                            {getLocClusters(selectedLoc.id).cluster.affectedStudentsCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">Severity</p>
                          <p className="text-sm font-bold text-red-400">
                            {getLocClusters(selectedLoc.id).cluster.impactSeverityScore}/10
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Assets List */}
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2 mb-3">
                    <Cpu size={14} /> Deployed Assets ({selectedLoc.assets?.length || 0})
                  </h4>
                  <div className="space-y-2">
                    {!selectedLoc.assets || selectedLoc.assets.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">No tracked assets.</p>
                    ) : (
                      selectedLoc.assets.map((a: any) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between bg-black/30 border border-white/5 p-3 rounded-xl"
                        >
                          <div>
                            <p className="text-sm font-bold">{a.name}</p>
                            <p className="text-[10px] text-muted-foreground font-mono">
                              {a.type} • Reliability {a.reliabilityScore}%
                            </p>
                          </div>
                          <span
                            className={`w-3 h-3 rounded-full ${
                              a.status === 'CRITICAL'
                                ? 'bg-red-500 shadow-[0_0_10px_#ef4444]'
                                : a.status === 'WARNING'
                                ? 'bg-yellow-500 shadow-[0_0_10px_#eab308]'
                                : 'bg-emerald-500 shadow-[0_0_10px_#10b981]'
                            }`}
                          />
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Active Complaints */}
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2 mb-3">
                    <ShieldAlert size={14} /> Active Reports ({selectedComplaints.length})
                  </h4>
                  <div className="space-y-2">
                    {selectedComplaints.length === 0 ? (
                      <p className="text-sm text-muted-foreground italic">No active reports.</p>
                    ) : (
                      selectedComplaints.map((c: any) => (
                        <div
                          key={c.id}
                          className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl"
                        >
                          <p className="text-xs font-bold text-red-400 mb-1">
                            {c.priority} PRIORITY • {c.status}
                          </p>
                          <p className="text-sm font-medium">{c.title}</p>
                          <p className="text-[10px] text-muted-foreground mt-2">
                            {new Date(c.createdAt).toLocaleString()}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
