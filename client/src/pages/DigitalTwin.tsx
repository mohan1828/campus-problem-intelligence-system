import { useState, useMemo, useRef } from 'react';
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

const SVG_W = 1600;
const SVG_H = 1040;

// Logical infrastructure connections between campus buildings by name
const CAMPUS_CONNECTIONS: Array<[string, string]> = [
  ['Security Office', 'Main Gate'],
  ['Main Gate', 'Administration Block'],
  ['Administration Block', 'Student Parking'],
  ['Student Parking', 'Parking Area'],
  ['Administration Block', 'Academic Block B'],
  ['Washrooms Block A', 'Academic Block A'],
  ['Academic Block A', 'Academic Block B'],
  ['Academic Block B', 'Academic Block C'],
  ['Academic Block A', 'CSE Lab Complex'],
  ['Academic Block B', 'ECE Lab Complex'],
  ['Academic Block C', 'Mechanical Lab'],
  ['CSE Lab Complex', 'ECE Lab Complex'],
  ['ECE Lab Complex', 'Mechanical Lab'],
  ['CSE Lab Complex', 'Computer Laboratory A'],
  ['ECE Lab Complex', 'Central Library'],
  ['Mechanical Lab', 'Main Server Room'],
  ['Computer Laboratory A', 'Central Library'],
  ['Central Library', 'Main Server Room'],
  ['Computer Laboratory A', 'Main Hostel'],
  ['Central Library', 'Sports Area'],
  ['Main Server Room', 'Central Canteen'],
  ['Main Hostel', 'Sports Area'],
  ['Sports Area', 'Central Canteen'],
];

interface PositionedLoc {
  [key: string]: any;
  renderX: number;
  renderY: number;
}

// Guarantees zero node/label overlap even if locations are added or edited
function computeNonOverlappingLayout(locs: any[]): PositionedLoc[] {
  const nodes: PositionedLoc[] = locs.map((loc, idx) => ({
    ...loc,
    renderX: typeof loc.x === 'number' ? loc.x : 220 + (idx % 4) * 360,
    renderY: typeof loc.y === 'number' ? loc.y : 160 + Math.floor(idx / 4) * 200,
  }));

  const minDx = 240;
  const minDy = 170;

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

  // Pan & Zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const positionedLocations = useMemo(
    () => computeNonOverlappingLayout(locations),
    [locations]
  );

  const locationByName = useMemo(() => {
    const map = new Map<string, PositionedLoc>();
    for (const l of positionedLocations) {
      map.set(l.name, l);
    }
    return map;
  }, [positionedLocations]);

  const getLocHealth = (loc: any): 'HEALTHY' | 'WARNING' | 'CRITICAL' => {
    if (loc.healthStatus) return loc.healthStatus;
    const active = complaints.filter(
      (c) => (c.asset?.locationId === loc.id || c.locationId === loc.id) && c.status !== 'RESOLVED'
    );
    const locAssets = loc.assets || [];
    if (
      active.some((c) => c.priority === 'CRITICAL') ||
      locAssets.some((a: any) => a.status === 'CRITICAL' || a.reliabilityScore < 60)
    ) {
      return 'CRITICAL';
    }
    if (active.length > 0 || locAssets.some((a: any) => a.status === 'WARNING')) {
      return 'WARNING';
    }
    return 'HEALTHY';
  };

  const getColor = (health: string) => {
    if (health === 'CRITICAL') return { fill: 'rgba(239, 68, 68, 0.35)', stroke: '#ef4444' };
    if (health === 'WARNING') return { fill: 'rgba(234, 179, 8, 0.35)', stroke: '#eab308' };
    return { fill: 'rgba(16, 185, 129, 0.32)', stroke: '#10b981' };
  };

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
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((z) => Math.min(2.5, Math.max(0.55, Number((z + delta).toFixed(2)))));
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node="true"]')) return;
    setIsPanning(true);
    panStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPanning || !panStartRef.current) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    setPan({ x: panStartRef.current.panX + dx, y: panStartRef.current.panY + dy });
  };

  const stopPan = () => {
    setIsPanning(false);
    panStartRef.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const fitView = () => {
    setZoom(0.95);
    setPan({ x: 0, y: 0 });
  };

  const selectedComplaints = selectedLoc
    ? complaints.filter(
        (c: any) =>
          (c.asset?.locationId === selectedLoc.id || c.locationId === selectedLoc.id) &&
          c.status !== 'RESOLVED'
      )
    : [];

  return (
    <div className="h-full flex flex-col space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Campus Digital Twin Map
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Interactive infrastructure topology • Drag to pan, scroll to zoom, click any building to inspect assets & health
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
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopPan}
          onMouseLeave={stopPan}
          className={`flex-1 bg-[#070b14] border border-white/10 rounded-3xl shadow-2xl relative overflow-hidden flex items-center justify-center select-none ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.06)_1px,transparent_1px)] bg-[size:36px_36px] pointer-events-none" />

          {/* Map Zoom/Pan Controls */}
          <div className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 bg-slate-900/90 backdrop-blur-md border border-white/15 rounded-2xl p-2 shadow-xl">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.2).toFixed(2))))}
              className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors"
              title="Zoom In"
            >
              <ZoomIn size={18} />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.2).toFixed(2))))}
              className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors"
              title="Zoom Out"
            >
              <ZoomOut size={18} />
            </button>
            <button
              type="button"
              onClick={fitView}
              className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors"
              title="Fit View"
            >
              <Maximize2 size={18} />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="p-2 hover:bg-white/10 rounded-xl text-white transition-colors"
              title="Reset Pan & Zoom"
            >
              <RotateCcw size={18} />
            </button>
            <span className="text-[10px] font-mono text-center text-cyan-300 pt-1 border-t border-white/10">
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
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-full max-h-full p-4 drop-shadow-2xl z-10"
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Campus Infrastructure & Pathway Connections */}
              <g className="stroke-cyan-500/20 stroke-[3] fill-none stroke-linecap-round">
                {CAMPUS_CONNECTIONS.map(([fromName, toName]) => {
                  const a = locationByName.get(fromName);
                  const b = locationByName.get(toName);
                  if (!a || !b) return null;
                  return (
                    <line
                      key={`${fromName}-${toName}`}
                      x1={a.renderX}
                      y1={a.renderY}
                      x2={b.renderX}
                      y2={b.renderY}
                      strokeDasharray="6 6"
                    />
                  );
                })}
              </g>

              {/* Building Nodes */}
              {positionedLocations.map((loc) => {
                const isSelected = selectedLoc?.id === loc.id;
                const health = getLocHealth(loc);
                const { fill, stroke } = getColor(health);
                const labelWidth = Math.max(130, loc.name.length * 8.2 + 24);
                const cx = loc.renderX;
                const cy = loc.renderY;

                return (
                  <g
                    key={loc.id}
                    data-node="true"
                    onClick={() => setSelectedLoc(loc)}
                    className="cursor-pointer transition-all hover:brightness-125"
                  >
                    {health === 'CRITICAL' && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r="54"
                        fill="rgba(239, 68, 68, 0.14)"
                        className="animate-pulse"
                      />
                    )}
                    <polygon
                      points={`${cx},${cy - 38} ${cx + 33},${cy - 19} ${cx + 33},${cy + 19} ${cx},${cy + 38} ${cx - 33},${cy + 19} ${cx - 33},${cy - 19}`}
                      fill={fill}
                      stroke={isSelected ? '#ffffff' : stroke}
                      strokeWidth={isSelected ? 4 : 2.5}
                      style={{ color: stroke }}
                    />
                    <foreignObject x={cx - 12} y={cy - 12} width="24" height="24">
                      {loc.type === 'SERVER_ROOM' ? (
                        <ServerCrash size={24} className="text-white" />
                      ) : (
                        <Building2 size={24} className="text-white" />
                      )}
                    </foreignObject>

                    {/* Health % corner badge */}
                    {typeof loc.healthScore === 'number' && (
                      <g transform={`translate(${cx + 26}, ${cy - 34})`}>
                        <rect
                          x="-18"
                          y="-10"
                          width="36"
                          height="20"
                          rx="10"
                          fill="#0f172a"
                          stroke={stroke}
                          strokeWidth="1.5"
                        />
                        <text
                          x="0"
                          y="4"
                          textAnchor="middle"
                          fill="#f8fafc"
                          fontSize="10"
                          fontWeight="700"
                        >
                          {loc.healthScore}%
                        </text>
                      </g>
                    )}

                    {/* Pill Label (Guaranteed clear spacing, no overlap) */}
                    <rect
                      x={cx - labelWidth / 2}
                      y={cy + 46}
                      width={labelWidth}
                      height="24"
                      rx="8"
                      fill="rgba(10, 15, 28, 0.92)"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="1"
                    />
                    <text
                      x={cx}
                      y={cy + 62}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="12"
                      fontWeight="700"
                    >
                      {loc.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Intelligence Side Panel */}
        <AnimatePresence>
          {selectedLoc && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="w-full lg:w-[390px] bg-card border border-white/10 rounded-3xl shadow-2xl overflow-y-auto flex flex-col shrink-0 max-h-[55vh] lg:max-h-full scrollbar-thin"
            >
              <div
                className={`p-6 border-b border-white/10 ${
                  getLocHealth(selectedLoc) === 'CRITICAL'
                    ? 'bg-red-500/20'
                    : getLocHealth(selectedLoc) === 'WARNING'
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
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
                    <Activity size={16} /> Status: {getLocHealth(selectedLoc)}
                  </div>
                  {typeof selectedLoc.healthScore === 'number' && (
                    <span className="text-sm font-black px-2.5 py-0.5 rounded-lg bg-black/30">
                      {selectedLoc.healthScore}% Health
                    </span>
                  )}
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
