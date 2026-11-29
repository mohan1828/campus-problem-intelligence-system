import { useState } from 'react';
import { useStore } from '../store/useStore';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Network,
  ServerCrash,
  TrendingUp,
  Users,
  Zap,
  Bell,
  Clock,
  Info,
  Radar,
} from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts';

export default function Dashboard() {
  const { complaints, clusters, assets, analytics } = useStore();
  const [showMethodology, setShowMethodology] = useState(false);

  const health = analytics?.health || { overall: 100 };
  const methodology = analytics?.healthMethodology;
  const metrics = analytics?.metrics || {
    activeClusters: 0,
    criticalAssets: 0,
    activeComplaints: 0,
    resolvedToday: 0,
    escalated: 0,
  };

  const overallHealth = health.overall;
  const openComplaints = metrics.activeComplaints;
  const resolvedToday = metrics.resolvedToday;
  const criticalAssets = metrics.criticalAssets;
  const activeClusters = metrics.activeClusters;
  const escalatedCount = metrics.escalated;

  const chartData =
    analytics?.complaintTrend?.length > 0
      ? analytics.complaintTrend
      : [{ time: 'Today', vol: openComplaints }];

  const hiddenProblems = analytics?.hiddenProblems || [];

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Enterprise Command Center
          </h2>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Real-time infrastructure intelligence derived from live assets, dependencies, and complaints.
          </p>
        </div>

        <button
          onClick={() => setShowMethodology((s) => !s)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-cyan-300 transition-colors"
        >
          <Info size={15} /> {showMethodology ? 'Hide' : 'View'} Health Scoring Formula
        </button>
      </div>

      {/* Transparent Scoring Methodology Drawer */}
      <AnimatePresence>
        {showMethodology && methodology && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-cyan-500/10 border border-cyan-500/25 rounded-3xl p-6 overflow-hidden"
          >
            <h3 className="text-sm font-bold text-cyan-300 uppercase tracking-wider mb-2">
              Transparent Health Score Methodology
            </h3>
            <p className="text-xs text-white/80 mb-4 leading-relaxed">{methodology.formulaSummary}</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <span className="text-muted-foreground block text-[10px]">Scope Assets</span>
                <span className="font-bold text-white">{methodology.scopeAssetsCount}</span>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <span className="text-muted-foreground block text-[10px]">Active / Resolved</span>
                <span className="font-bold text-white">
                  {methodology.openComplaintsCount} / {methodology.resolvedComplaintsCount}
                </span>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <span className="text-muted-foreground block text-[10px]">Severity Impact</span>
                <span className="font-bold text-orange-300">-{methodology.severityPenalty}</span>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <span className="text-muted-foreground block text-[10px]">Age Multiplier</span>
                <span className="font-bold text-cyan-300">{methodology.durationMultiplierAvg}x</span>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <span className="text-muted-foreground block text-[10px]">Scope Scale</span>
                <span className="font-bold text-white">{methodology.scopeScaleFactor}</span>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-white/5">
                <span className="text-muted-foreground block text-[10px]">Final Score</span>
                <span className="font-bold text-emerald-400">{methodology.finalScore}%</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Widgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Health Score Widget */}
        <div className="bg-card border border-white/10 p-6 rounded-3xl shadow-xl flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
            <Activity size={64} />
          </div>
          <div className="relative z-10">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Campus Health Score
            </p>
            <div className="flex items-end gap-2 mt-2">
              <span
                className={`text-5xl font-black ${
                  overallHealth < 75
                    ? 'text-red-400'
                    : overallHealth < 92
                    ? 'text-yellow-400'
                    : 'text-emerald-400'
                }`}
              >
                {overallHealth}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4 text-[10px] uppercase font-bold tracking-wider max-h-32 overflow-y-auto scrollbar-thin pr-1">
              {Object.keys(health)
                .filter((k) => k !== 'overall')
                .map((cat) => {
                  const val = health[cat];
                  return (
                    <div key={cat} className="bg-black/30 rounded p-2 border border-white/5">
                      <span className="text-muted-foreground block mb-1 truncate">
                        {cat.replace('_', ' ')}
                      </span>
                      <span
                        className={
                          val < 75
                            ? 'text-red-400'
                            : val < 92
                            ? 'text-yellow-400'
                            : 'text-emerald-400'
                        }
                      >
                        {val}%
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Complaints Widget */}
        <div className="bg-card border border-white/10 p-6 rounded-3xl shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <AlertTriangle size={64} />
          </div>
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Active Complaints
            </p>
            <p className="text-5xl font-black mt-2">{openComplaints}</p>
          </div>
          <div className="flex justify-between items-center mt-4">
            <div className="text-xs font-bold text-emerald-400 flex items-center gap-1">
              <CheckCircle size={14} /> {resolvedToday} Resolved Today
            </div>
            <div className="h-10 w-28">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: '8px',
                      fontSize: '10px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="vol"
                    stroke="#06b6d4"
                    fill="#06b6d4"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Intelligence Widget */}
        <div className="bg-card border border-white/10 p-6 rounded-3xl shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Network size={64} />
          </div>
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Active Problem Groups
            </p>
            <p className="text-5xl font-black mt-2 text-orange-400">{activeClusters}</p>
          </div>
          <div className="mt-4 bg-orange-500/10 border border-orange-500/20 rounded-xl p-2 text-xs font-bold text-orange-400 flex items-center justify-center gap-2">
            <TrendingUp size={14} /> Dependency Graph Traced
          </div>
        </div>

        {/* Risk Widget */}
        <div className="bg-card border border-white/10 p-6 rounded-3xl shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <ServerCrash size={64} />
          </div>
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Critical Assets
            </p>
            <p className="text-5xl font-black mt-2 text-red-400">{criticalAssets}</p>
          </div>
          {escalatedCount > 0 ? (
            <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-xl p-2 text-xs font-bold text-red-400 flex items-center justify-center gap-2 animate-pulse">
              <Bell size={14} /> {escalatedCount} Escalated Issues
            </div>
          ) : (
            <div className="mt-4 bg-white/5 border border-white/10 rounded-xl p-2 text-xs font-bold text-muted-foreground flex items-center justify-center gap-2">
              <CheckCircle size={14} /> No Escalations
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Live Activity Feed */}
        <div className="lg:col-span-2 bg-card border border-white/10 rounded-3xl shadow-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Zap size={20} className="text-emerald-400" /> Live Activity Feed
            </h3>
            <span className="flex items-center gap-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping" /> Live Sync
            </span>
          </div>

          <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2 scrollbar-thin">
            {complaints.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No complaints recorded yet.
              </p>
            ) : (
              <AnimatePresence>
                {complaints.slice(0, 10).map((c: any) => (
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={c.id}
                    className="bg-black/30 border border-white/5 p-4 rounded-2xl flex gap-4 hover:border-white/20 transition-all"
                  >
                    <div
                      className={`mt-1 p-2 rounded-full h-fit shadow-inner ${
                        c.status === 'RESOLVED'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20'
                          : c.status === 'IN_PROGRESS'
                          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/20'
                          : 'bg-red-500/20 text-red-400 border border-red-500/20'
                      }`}
                    >
                      {c.status === 'RESOLVED' ? (
                        <CheckCircle size={16} />
                      ) : c.status === 'IN_PROGRESS' ? (
                        <Activity size={16} />
                      ) : (
                        <AlertTriangle size={16} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <p className="font-bold text-sm text-white/90 truncate">{c.title}</p>
                        <span className="text-[10px] text-muted-foreground font-mono flex items-center gap-1 shrink-0">
                          <Clock size={10} /> {new Date(c.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/5 border border-white/10 text-muted-foreground">
                          {c.priority}
                        </span>
                        {c.asset && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-cyan-300">
                            {c.asset.name}
                          </span>
                        )}
                        {(c.asset?.location?.name || c.location?.name) && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/70">
                            {c.asset?.location?.name || c.location?.name}
                          </span>
                        )}
                        {c.escalationLevel !== 'NONE' && c.status !== 'RESOLVED' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-1">
                            <Bell size={10} /> ESCALATED
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Right Col: High Risk, Predicted Impact & Hidden Problem Discovery */}
        <div className="space-y-6">
          <div className="bg-card border border-white/10 rounded-3xl shadow-xl p-6">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <ServerCrash size={20} className="text-red-400" /> High Risk Assets
            </h3>
            <div className="space-y-3">
              {assets.filter((a) => a.status === 'CRITICAL' || a.reliabilityScore < 65).length === 0 ? (
                <p className="text-sm text-muted-foreground">No critical assets detected.</p>
              ) : (
                assets
                  .filter((a) => a.status === 'CRITICAL' || a.reliabilityScore < 65)
                  .slice(0, 5)
                  .map((a) => (
                    <div
                      key={a.id}
                      className="bg-red-500/5 border border-red-500/20 p-3 rounded-xl flex justify-between items-center"
                    >
                      <div>
                        <p className="font-bold text-sm">{a.name}</p>
                        <p className="text-[10px] text-muted-foreground">{a.location?.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-red-400">{a.status}</p>
                        <p className="text-[10px] font-bold text-orange-400">
                          {a.failureCount} Past Issues
                        </p>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>

          <div className="bg-card border border-white/10 rounded-3xl shadow-xl p-6">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Users size={20} className="text-orange-400" /> Predicted Impact Alerts
            </h3>
            {clusters.filter((c) => c.status === 'ACTIVE').length > 0 ? (
              <div className="space-y-3">
                {clusters
                  .filter((c) => c.status === 'ACTIVE')
                  .map((cluster) => (
                    <div
                      key={cluster.id}
                      className="bg-orange-500/10 border border-orange-500/20 p-4 rounded-xl"
                    >
                      <p className="text-[10px] uppercase font-bold text-orange-300/80 mb-1">
                        AI Dependency Prediction • {cluster.confidence}% Confidence
                      </p>
                      <p className="text-xs text-orange-100 leading-relaxed font-medium">
                        Unresolved{' '}
                        <span className="font-bold text-orange-400">
                          {cluster.rootCauseAsset?.name || 'root infrastructure'}
                        </span>{' '}
                        fault may disrupt{' '}
                        <span className="font-bold text-orange-400">
                          ~{cluster.affectedStudentsCount} Students
                        </span>{' '}
                        across{' '}
                        <span className="font-bold text-orange-400">
                          {cluster.affectedLocationsCount} Location(s)
                        </span>
                        . Risk:{' '}
                        <span className="font-bold text-red-400">
                          {cluster.estimatedDisruptionLevel}
                        </span>
                        .
                      </p>
                    </div>
                  ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No active ripple impacts predicted.</p>
            )}
          </div>

          <div className="bg-card border border-white/10 rounded-3xl shadow-xl p-6">
            <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Radar size={20} className="text-cyan-400" /> Hidden Problem Discovery
            </h3>
            {hiddenProblems.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hidden systemic anomalies detected.
              </p>
            ) : (
              <div className="space-y-3">
                {hiddenProblems.slice(0, 3).map((hp: any) => (
                  <div
                    key={hp.id}
                    className="bg-cyan-500/5 border border-cyan-500/20 p-3.5 rounded-xl space-y-1.5"
                  >
                    <p className="text-xs font-bold text-cyan-300">{hp.title}</p>
                    <p className="text-[11px] text-white/80">
                      <span className="text-emerald-400 font-semibold">Observed:</span>{' '}
                      {hp.observedEvidence}
                    </p>
                    <p className="text-[11px] text-white/70">
                      <span className="text-amber-400 font-semibold">AI Insight:</span>{' '}
                      {hp.aiInference}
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
