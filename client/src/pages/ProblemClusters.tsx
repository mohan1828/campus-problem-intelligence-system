import ReactFlow, { Background, ConnectionLineType, Panel, useReactFlow } from 'reactflow';
import type { Node, Edge } from 'reactflow';
import { useStore } from '../store/useStore';
import { useMemo } from 'react';
import { ZoomIn, ZoomOut, Maximize, Target, Radar } from 'lucide-react';
import 'reactflow/dist/style.css';

const DiagramControls = () => {
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  return (
    <Panel
      position="top-left"
      className="bg-slate-900/90 backdrop-blur-md rounded-xl p-2 flex flex-col gap-2 shadow-2xl ml-2 mt-2 border border-white/15 z-50"
    >
      <button
        onClick={() => zoomIn({ duration: 400 })}
        className="p-2 hover:bg-white/10 rounded-lg flex flex-col items-center gap-1 transition-colors"
      >
        <ZoomIn className="w-5 h-5 text-white" />
        <span className="text-[9px] font-bold text-white/80">Zoom In</span>
      </button>
      <button
        onClick={() => zoomOut({ duration: 400 })}
        className="p-2 hover:bg-white/10 rounded-lg flex flex-col items-center gap-1 transition-colors"
      >
        <ZoomOut className="w-5 h-5 text-white" />
        <span className="text-[9px] font-bold text-white/80">Zoom Out</span>
      </button>
      <div className="w-full h-[1px] bg-white/10 my-0.5" />
      <button
        onClick={() => fitView({ duration: 400, padding: 0.25 })}
        className="p-2 hover:bg-white/10 rounded-lg flex flex-col items-center gap-1 transition-colors"
      >
        <Maximize className="w-5 h-5 text-white" />
        <span className="text-[9px] font-bold text-white/80">Fit View</span>
      </button>
      <button
        onClick={() => fitView({ duration: 400, padding: 0.45 })}
        className="p-2 hover:bg-white/10 rounded-lg flex flex-col items-center gap-1 transition-colors"
      >
        <Target className="w-5 h-5 text-white" />
        <span className="text-[9px] font-bold text-white/80">Center</span>
      </button>
    </Panel>
  );
};

export default function ProblemClusters() {
  const { clusters, analytics } = useStore();
  const activeClusters = useMemo(
    () => clusters.filter((c) => c.status === 'ACTIVE'),
    [clusters]
  );
  const hiddenProblems = analytics?.hiddenProblems || [];

  const { nodes, edges } = useMemo(() => {
    const _nodes: Node[] = [];
    const _edges: Edge[] = [];

    activeClusters.forEach((cluster, i) => {
      const clusterWidth = Math.max(1, cluster.complaints?.length || 1) * 280;
      const offsetX = i * (clusterWidth + 240);
      const rootName = cluster.rootCauseAsset?.name || 'Root Infrastructure Asset';
      const rootLoc = cluster.rootCauseAsset?.location?.name || 'Campus';

      // Root Cause Node
      _nodes.push({
        id: `root-${cluster.id}`,
        position: { x: 220 + offsetX, y: 40 },
        data: {
          label: (
            <div className="p-3 min-w-[220px] max-w-[270px] flex flex-col items-center text-center">
              <p className="text-[10px] uppercase text-orange-300 font-bold tracking-wider mb-1.5">
                AI Root Cause Inference
              </p>
              <p className="font-bold text-sm text-white leading-snug bg-black/30 px-3 py-2 rounded-lg w-full">
                {rootName}
              </p>
              <p className="text-[11px] text-white/70 mt-1">{rootLoc}</p>
              <p className="text-xs text-orange-400 mt-2 font-mono font-bold">
                Confidence: {cluster.confidence}%
              </p>
            </div>
          ),
        },
        style: {
          background: 'rgba(249, 115, 22, 0.16)',
          border: '2px solid rgba(249, 115, 22, 0.65)',
          borderRadius: '14px',
          color: '#fff',
          width: 'auto',
        },
      });

      // Complaints & Assets
      (cluster.complaints || []).forEach((comp: any, j: number) => {
        const xPos = 60 + j * 290 + offsetX;
        const depAssetObj = comp.asset?.dependentOn?.[0]?.dependentOnAsset;

        if (depAssetObj && depAssetObj.id !== cluster.rootCauseId) {
          _nodes.push({
            id: `dep-${comp.id}`,
            position: { x: xPos, y: 210 },
            data: {
              label: (
                <div className="p-3 min-w-[180px] max-w-[230px] flex flex-col items-center text-center">
                  <p className="text-[10px] uppercase text-cyan-300 font-bold mb-1">
                    Intermediate Dependency
                  </p>
                  <p className="font-bold text-xs text-white break-words whitespace-normal">
                    {depAssetObj.name}
                  </p>
                  {depAssetObj.location?.name && (
                    <p className="text-[10px] text-white/60 mt-1">{depAssetObj.location.name}</p>
                  )}
                </div>
              ),
            },
            style: {
              background: 'rgba(6, 182, 212, 0.14)',
              border: '1px solid rgba(6, 182, 212, 0.5)',
              borderRadius: '10px',
              color: '#fff',
              width: 'auto',
            },
          });
          _edges.push({
            id: `e-root-dep-${comp.id}`,
            source: `root-${cluster.id}`,
            target: `dep-${comp.id}`,
            animated: true,
            type: 'smoothstep',
            style: { stroke: '#f97316', strokeWidth: 2, strokeDasharray: '5 5' },
          });
          _edges.push({
            id: `e-dep-asset-${comp.id}`,
            source: `dep-${comp.id}`,
            target: `asset-${comp.id}`,
            animated: true,
            type: 'smoothstep',
            style: { stroke: '#06b6d4', strokeWidth: 2, strokeDasharray: '5 5' },
          });
        } else {
          _edges.push({
            id: `e-root-asset-${comp.id}`,
            source: `root-${cluster.id}`,
            target: `asset-${comp.id}`,
            animated: true,
            type: 'smoothstep',
            style: { stroke: '#f97316', strokeWidth: 2, strokeDasharray: '5 5' },
          });
        }

        // Affected Asset Node
        _nodes.push({
          id: `asset-${comp.id}`,
          position: { x: xPos, y: 340 },
          data: {
            label: (
              <div className="p-3 min-w-[180px] max-w-[230px] flex flex-col items-center text-center">
                <p className="text-[10px] uppercase text-emerald-300 font-bold mb-1">
                  Affected Asset
                </p>
                <p className="font-bold text-xs text-white break-words whitespace-normal">
                  {comp.asset?.name || comp.category}
                </p>
                {comp.asset?.location?.name && (
                  <p className="text-[10px] text-white/60 mt-1">{comp.asset.location.name}</p>
                )}
              </div>
            ),
          },
          style: {
            background: 'rgba(16, 185, 129, 0.16)',
            border: '1px solid rgba(16, 185, 129, 0.5)',
            borderRadius: '10px',
            color: '#fff',
            width: 'auto',
          },
        });

        // Complaint Node
        _nodes.push({
          id: `comp-${comp.id}`,
          position: { x: xPos, y: 470 },
          data: {
            label: (
              <div className="p-3 min-w-[190px] max-w-[240px] flex flex-col items-center text-center">
                <p className="text-[10px] uppercase text-red-300 font-bold mb-1">
                  Observed Complaint ({comp.status})
                </p>
                <p className="font-bold text-xs text-white break-words whitespace-normal leading-snug">
                  {comp.title}
                </p>
              </div>
            ),
          },
          style: {
            background: 'rgba(239, 68, 68, 0.16)',
            border: '1px solid rgba(239, 68, 68, 0.5)',
            borderRadius: '10px',
            color: '#fff',
            width: 'auto',
          },
        });

        _edges.push({
          id: `e-asset-comp-${comp.id}`,
          source: `asset-${comp.id}`,
          target: `comp-${comp.id}`,
          animated: true,
          type: 'smoothstep',
          style: { stroke: '#ef4444', strokeWidth: 2, strokeDasharray: '5 5' },
        });
      });
    });

    return { nodes: _nodes, edges: _edges };
  }, [activeClusters]);

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">
            Problem Groups & Clustering
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Dependency-correlated complaint clusters & hidden systemic anomaly detection.
          </p>
        </div>
      </div>

      <div className="flex-1 bg-[#070b14] border border-white/10 rounded-3xl shadow-2xl relative overflow-hidden flex flex-col lg:flex-row min-h-[520px]">
        <div className="flex-1 relative min-h-[360px]">
          {nodes.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-6 text-center">
              <p className="text-lg font-semibold">No active problem clusters</p>
              <p className="text-xs mt-1">
                Clusters appear automatically when active complaints link to infrastructure dependencies.
              </p>
            </div>
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              fitView
              fitViewOptions={{ padding: 0.25 }}
              connectionLineType={ConnectionLineType.SmoothStep}
              proOptions={{ hideAttribution: true }}
              minZoom={0.2}
              maxZoom={3}
            >
              <Background color="#334155" gap={24} size={1} />
              <DiagramControls />
            </ReactFlow>
          )}
        </div>

        {/* Intelligence Side Panel */}
        <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-white/10 bg-black/40 p-6 overflow-y-auto scrollbar-thin space-y-6">
          <div>
            <h3 className="font-bold uppercase tracking-wider text-xs text-muted-foreground mb-4">
              Active Clusters Breakdown ({activeClusters.length})
            </h3>
            {activeClusters.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active clusters.</p>
            ) : (
              activeClusters.map((c) => (
                <div
                  key={c.id}
                  className="bg-orange-500/10 border border-orange-500/25 p-4 rounded-xl mb-4"
                >
                  <p className="text-xs font-bold text-orange-400 mb-1">
                    ROOT: {c.rootCauseAsset?.name || 'Correlated Infrastructure'}
                  </p>
                  {c.rootCauseAsset?.location?.name && (
                    <p className="text-[11px] text-white/60 mb-2">
                      Location: {c.rootCauseAsset.location.name}
                    </p>
                  )}
                  {c.explanation && (
                    <p className="text-[11px] text-white/80 leading-relaxed mb-3">
                      {c.explanation}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-[10px] uppercase font-bold tracking-wider">
                    <div className="bg-black/40 p-2 rounded border border-white/5">
                      <span className="text-muted-foreground block mb-1">Confidence</span>
                      <span className="text-white">{c.confidence}%</span>
                    </div>
                    <div className="bg-black/40 p-2 rounded border border-white/5">
                      <span className="text-muted-foreground block mb-1">Severity</span>
                      <span className="text-red-400">{c.impactSeverityScore}/10</span>
                    </div>
                    <div className="bg-black/40 p-2 rounded border border-white/5">
                      <span className="text-muted-foreground block mb-1">Locations</span>
                      <span className="text-white">{c.affectedLocationsCount} Affected</span>
                    </div>
                    <div className="bg-black/40 p-2 rounded border border-white/5">
                      <span className="text-muted-foreground block mb-1">Est. Students</span>
                      <span className="text-red-400">~{c.affectedStudentsCount}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div>
            <h3 className="font-bold uppercase tracking-wider text-xs text-cyan-400 mb-3 flex items-center gap-2">
              <Radar size={14} /> Hidden Problem Discovery ({hiddenProblems.length})
            </h3>
            {hiddenProblems.length === 0 ? (
              <p className="text-xs text-muted-foreground">No systemic patterns detected.</p>
            ) : (
              <div className="space-y-3">
                {hiddenProblems.map((hp: any) => (
                  <div
                    key={hp.id}
                    className="bg-cyan-500/5 border border-cyan-500/20 p-3.5 rounded-xl space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-cyan-300">{hp.title}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-black/40 text-amber-300">
                        {hp.severity}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/80">
                      <strong className="text-emerald-400">Observed:</strong> {hp.observedEvidence}
                    </p>
                    <p className="text-[11px] text-white/70">
                      <strong className="text-amber-400">AI Inference:</strong> {hp.aiInference}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
