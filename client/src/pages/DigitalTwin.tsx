import { useState, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store/useStore';
import {
  Building2,
  ServerCrash,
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
} from 'lucide-react';

// Balanced, naturally proportioned campus topology matching the original Digital Twin layout
const CAMPUS_POSITIONS: Record<string, { x: number; y: number }> = {
  // North Campus
  'Main Hostel': { x: 260, y: 95 },
  'Sports Area': { x: 680, y: 95 },
  'Central Canteen': { x: 1180, y: 95 },

  // Knowledge & Core IT Spine
  'Computer Laboratory A': { x: 260, y: 265 },
  'Central Library': { x: 680, y: 265 },
  'Main Server Room': { x: 1120, y: 265 },

  // Engineering Labs
  'CSE Lab Complex': { x: 260, y: 435 },
  'ECE Lab Complex': { x: 680, y: 435 },
  'Mechanical Lab': { x: 1120, y: 435 },

  // Academic Blocks & Facilities
  'Washrooms Block A': { x: 140, y: 605 },
  'Academic Block A': { x: 430, y: 605 },
  'Academic Block B': { x: 740, y: 605 },
  'Academic Block C': { x: 1120, y: 605 },

  // Administration, Entry & Parking
  'Security Office': { x: 220, y: 775 },
  'Main Gate': { x: 500, y: 775 },
  'Administration Block': { x: 800, y: 775 },
  'Student Parking': { x: 1110, y: 775 },
  'Parking Area': { x: 1370, y: 775 },
};

// Infrastructure & pathway relationships between campus buildings
const CAMPUS_CONNECTIONS: Array<[string, string]> = [
  ['Main Hostel', 'Sports Area'],
  ['Sports Area', 'Central Canteen'],
  ['Main Hostel', 'Computer Laboratory A'],
  ['Sports Area', 'Central Library'],
  ['Central Canteen', 'Main Server Room'],
  ['Computer Laboratory A', 'Central Library'],
  ['Central Library', 'Main Server Room'],
  ['Computer Laboratory A', 'CSE Lab Complex'],
  ['Central Library', 'ECE Lab Complex'],
  ['Main Server Room', 'Mechanical Lab'],
  ['CSE Lab Complex', 'ECE Lab Complex'],
  ['ECE Lab Complex', 'Mechanical Lab'],
  ['CSE Lab Complex', 'Academic Block A'],
  ['ECE Lab Complex', 'Academic Block B'],
  ['Mechanical Lab', 'Academic Block C'],
  ['Washrooms Block A', 'Academic Block A'],
  ['Academic Block A', 'Academic Block B'],
  ['Academic Block B', 'Academic Block C'],
  ['Academic Block B', 'Administration Block'],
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

function computeNonOverlappingLayout(locs: any[]): PositionedLoc[] {
  const nodes: PositionedLoc[] = locs.map((loc, idx) => {
    const mapped = CAMPUS_POSITIONS[loc.name];
    return {
      ...loc,
      renderX: mapped ? mapped.x : typeof loc.x === 'number' ? loc.x : 260 + (idx % 4) * 300,
      renderY: mapped ? mapped.y : typeof loc.y === 'number' ? loc.y : 100 + Math.floor(idx / 4) * 170,
    };
  });

  // Safety-net separation for any additional/custom locations
  const minDx = 230;
  const minDy = 155;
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

export default function DigitalTwin() {
  const { locations, complaints } = useStore();
  const [selectedLoc, setSelectedLoc] = useState<any>(null);
  const [hoveredLocId, setHoveredLocId] = useState<string | null>(null);

  // Zoom & Pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const positionedLocations = useMemo(
    () => computeNonOverlappingLayout(locations),
    [locations]
  );

  // Complete map bounds including health badges (above) and building labels (below) + padding
  const viewBoxBounds = useMemo(() => {
    if (positionedLocations.length === 0) {
      return { minX: 0, minY: 0, width: 1500, height: 880 };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const loc of positionedLocations) {
      const halfLabel = Math.max(76, (loc.name?.length || 10) * 4.4 + 16);
      minX = Math.min(minX, loc.renderX - halfLabel);
      maxX = Math.max(maxX, loc.renderX + halfLabel);
      minY = Math.min(minY, loc.renderY - 68); // includes health badge above node
      maxY = Math.max(maxY, loc.renderY + 72); // includes label pill below node
    }

    const padX = 48;
    const padTop = 32;
    const padBottom = 40;
    return {
      minX: Math.round(minX - padX),
      minY: Math.round(minY - padTop),
      width: Math.round(maxX - minX + padX * 2),
      height: Math.round(maxY - minY + padTop + padBottom),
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

  const getLocVisualStatus = useCallback(
    (loc: any) => {
      const score = computeLocationScore(loc);
      const active = complaints.filter(
        (c) => (c.asset?.locationId === loc.id || c.locationId === loc.id) && c.status !== 'RESOLVED'
      );
      const hasCriticalAsset = (loc.assets || []).some(
        (a: any) => a.status === 'CRITICAL' || a.reliabilityScore < 60
      );

      if (score < 60 || active.some((c) => c.priority === 'CRITICAL') || hasCriticalAsset) {
        return {
          score,
          tier: 'CRITICAL' as const,
          fill: 'rgba(239, 68, 68, 0.32)',
          stroke: '#ef4444',
          badgeBg: '#450a0a',
          badgeText: '#fecaca',
        };
      }
      if (score < 90 || active.length > 0 || (loc.assets || []).some((a: any) => a.status === 'WARNING')) {
        return {
          score,
          tier: 'WARNING' as const,
          fill: 'rgba(234, 179, 8, 0.30)',
          stroke: '#eab308',
          badgeBg: '#3b2604',
          badgeText: '#fef08a',
        };
      }
      return {
        score,
        tier: 'HEALTHY' as const,
        fill: 'rgba(16, 185, 129, 0.28)',
        stroke: '#10b981',
        badgeBg: '#042f24',
        badgeText: '#a7f3d0',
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
    setZoom((z) => Math.min(2.6, Math.max(0.65, Number((z + delta).toFixed(2)))));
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
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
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

  const hexR = 36;
  const hexPoints = (cx: number, cy: number, r: number) => {
    const w = Math.round(r * 0.88);
    const hHalf = Math.round(r * 0.5);
    return `${cx},${cy - r} ${cx + w},${cy - hHalf} ${cx + w},${cy + hHalf} ${cx},${cy + r} ${cx - w},${cy + hHalf} ${cx - w},${cy - hHalf}`;
  };

  return (
    <div className="h-full flex flex-col space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Campus Digital Twin Map
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Interactive infrastructure topology • Drag to pan, scroll to zoom, click any building to inspect assets &amp; health
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981]" />
            <span>Healthy</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500 shadow-[0_0_10px_#eab308]" />
            <span>Warning</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]" />
            <span>Critical</span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-[520px] overflow-hidden">
        {/* Interactive Pan/Zoom SVG Map Container */}
        <div
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopPan}
          onPointerCancel={stopPan}
          className={`flex-1 bg-[#070b14] border border-white/10 rounded-3xl shadow-2xl relative overflow-hidden flex items-center justify-center select-none touch-none ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.06)_1px,transparent_1px)] bg-[size:36px_36px] pointer-events-none" />

          {/* Map Zoom/Pan Controls */}
          <div
            data-controls="true"
            className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 bg-slate-900/90 backdrop-blur-md border border-white/15 rounded-2xl p-2 shadow-xl"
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
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.2).toFixed(2))))}
              className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut size={18} />
            </button>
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
              className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors"
              title="Reset Pan & Zoom"
              aria-label="Reset Pan & Zoom"
            >
              <RotateCcw size={18} />
            </button>
            <span className="text-[10px] font-mono font-bold text-center text-cyan-300 pt-1 border-t border-white/10">
              {Math.round(zoom * 100)}%
            </span>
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
              {/* Connection Lines (rendered behind nodes) */}
              <g className="fill-none stroke-linecap-round">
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
                      stroke={isHighlighted ? '#22d3ee' : 'rgba(56, 189, 248, 0.25)'}
                      strokeWidth={isHighlighted ? 3.5 : 2.5}
                      strokeDasharray="6 6"
                      className="transition-colors duration-200"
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
                const labelWidth = Math.max(134, (loc.name?.length || 10) * 8.4 + 26);

                return (
                  <g
                    key={loc.id}
                    data-node="true"
                    onClick={() => setSelectedLoc(loc)}
                    onMouseEnter={() => setHoveredLocId(loc.id)}
                    onMouseLeave={() => setHoveredLocId(null)}
                    className="cursor-pointer transition-all hover:brightness-125"
                  >
                    {visual.tier === 'CRITICAL' && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r="50"
                        fill="rgba(239, 68, 68, 0.14)"
                        className="animate-pulse"
                      />
                    )}

                    {(isSelected || isHovered) && (
                      <polygon
                        points={hexPoints(cx, cy, hexR + 6)}
                        fill="none"
                        stroke={isSelected ? '#ffffff' : '#22d3ee'}
                        strokeWidth={1.8}
                        strokeDasharray="4 4"
                      />
                    )}

                    <polygon
                      points={hexPoints(cx, cy, hexR)}
                      fill={visual.fill}
                      stroke={isSelected ? '#ffffff' : visual.stroke}
                      strokeWidth={isSelected ? 3.5 : 2.5}
                      style={{ color: visual.stroke }}
                    />

                    <foreignObject x={cx - 12} y={cy - 12} width="24" height="24">
                      {loc.type === 'SERVER_ROOM' ? (
                        <ServerCrash size={24} className="text-white" />
                      ) : (
                        <Building2 size={24} className="text-white" />
                      )}
                    </foreignObject>

                    {/* Health % Badge — Clearly Positioned Above Every Building Node */}
                    <g transform={`translate(${cx}, ${cy - 53})`}>
                      <rect
                        x="-28"
                        y="-12"
                        width="56"
                        height="24"
                        rx="12"
                        fill={visual.badgeBg}
                        stroke={visual.stroke}
                        strokeWidth="1.8"
                      />
                      <text
                        x="0"
                        y="4.5"
                        textAnchor="middle"
                        fill={visual.badgeText}
                        fontSize="12"
                        fontWeight="800"
                      >
                        {visual.score}%
                      </text>
                    </g>

                    {/* Building Name Pill — Complete, Unclipped, Consistently Below Node */}
                    <g transform={`translate(${cx}, ${cy + 55})`}>
                      <rect
                        x={-labelWidth / 2}
                        y="-13"
                        width={labelWidth}
                        height="26"
                        rx="8"
                        fill="rgba(10, 15, 28, 0.94)"
                        stroke={isSelected ? '#22d3ee' : 'rgba(255,255,255,0.16)'}
                        strokeWidth={isSelected ? 1.5 : 1}
                      />
                      <text
                        x="0"
                        y="4.5"
                        textAnchor="middle"
                        fill="#f1f5f9"
                        fontSize="13"
                        fontWeight="700"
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
                  selectedVisual.tier === 'CRITICAL'
                    ? 'bg-red-500/20'
                    : selectedVisual.tier === 'WARNING'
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
                  <span className="text-sm font-black px-2.5 py-0.5 rounded-lg bg-black/30">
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
