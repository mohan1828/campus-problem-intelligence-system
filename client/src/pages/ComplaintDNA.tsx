import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../store/useStore';
import { apiFetch } from '../lib/api';
import {
  ShieldAlert,
  Wrench,
  History,
  Cpu,
  CheckCircle,
  AlertTriangle,
  Search,
  GitBranch,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function ComplaintDNA() {
  const { assets } = useStore();
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [dnaData, setDnaData] = useState<any>(null);
  const [loadingDna, setLoadingDna] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!selectedAssetId && assets.length > 0) {
      // Pre-select first asset with active issues or first asset overall
      const priorityAsset =
        assets.find((a) => a.status !== 'HEALTHY') || assets[0];
      if (priorityAsset) setSelectedAssetId(priorityAsset.id);
    }
  }, [assets, selectedAssetId]);

  useEffect(() => {
    if (!selectedAssetId) return;
    setLoadingDna(true);
    apiFetch(`/api/assets/${selectedAssetId}/dna`)
      .then((data) => setDnaData(data))
      .catch((err) => console.error('Failed to fetch asset DNA:', err))
      .finally(() => setLoadingDna(false));
  }, [selectedAssetId]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.type.toLowerCase().includes(q) ||
        (a.location?.name || '').toLowerCase().includes(q)
    );
  }, [assets, searchQuery]);

  // Build real timeline from actual complaints and maintenance logs (never fabricated)
  const timelineData = useMemo(() => {
    if (!dnaData) return [];
    const monthBuckets = new Map<string, { month: string; complaints: number; repairs: number }>();

    const addEvent = (dateStr: string, kind: 'complaints' | 'repairs') => {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return;
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const entry = monthBuckets.get(label) || { month: label, complaints: 0, repairs: 0 };
      entry[kind]++;
      monthBuckets.set(label, entry);
    };

    (dnaData.complaints || []).forEach((c: any) => addEvent(c.createdAt, 'complaints'));
    (dnaData.maintenanceLogs || []).forEach((l: any) => addEvent(l.date, 'repairs'));

    if (monthBuckets.size === 0) {
      return [{ month: 'Current', complaints: 0, repairs: 0 }];
    }
    return Array.from(monthBuckets.values());
  }, [dnaData]);

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
            Root Cause Analysis & Asset DNA
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Inspect hardware reliability, dependency lineage, and historical maintenance records.
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 lg:h-[calc(100vh-12rem)]">
        {/* Asset List */}
        <div className="w-full lg:w-80 bg-card border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[340px] lg:max-h-full">
          <div className="p-5 border-b border-white/10 bg-white/5 space-y-3">
            <div>
              <h3 className="font-bold flex items-center gap-2 text-lg">
                <Cpu size={20} /> Asset Registry ({filteredAssets.length})
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Select an asset to inspect its Complaint DNA.
              </p>
            </div>
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search asset, category, location..."
                className="w-full bg-black/40 border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder:text-white/35 outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="p-4 flex-1 overflow-y-auto space-y-2.5 scrollbar-thin">
            {filteredAssets.map((asset) => (
              <button
                key={asset.id}
                onClick={() => setSelectedAssetId(asset.id)}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                  selectedAssetId === asset.id
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-white shadow-inner'
                    : 'border-white/5 hover:bg-white/10 text-muted-foreground'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <p className="font-bold text-sm text-white/90">{asset.name}</p>
                  <span
                    className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 ${
                      asset.status === 'CRITICAL'
                        ? 'bg-red-500 shadow-[0_0_8px_#ef4444]'
                        : asset.status === 'WARNING'
                        ? 'bg-yellow-500 shadow-[0_0_8px_#eab308]'
                        : 'bg-emerald-500 shadow-[0_0_8px_#10b981]'
                    }`}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {asset.location?.name || 'Campus'} • {asset.type}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* DNA Details */}
        <div className="flex-1 bg-card border border-white/10 rounded-3xl shadow-2xl overflow-hidden relative min-h-[420px]">
          {loadingDna ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm">Sequencing Asset DNA...</p>
            </div>
          ) : !dnaData ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
              <History size={48} className="text-white/10 mb-4" />
              <p className="text-xl font-medium">Select an asset to sequence its DNA</p>
            </div>
          ) : (
            <div className="h-full flex flex-col relative z-10">
              <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-cyan-500/10 to-transparent pointer-events-none" />

              <div className="p-6 sm:p-8 border-b border-white/10 relative z-10">
                <div className="flex flex-wrap justify-between items-start gap-4">
                  <div>
                    <h3 className="text-2xl sm:text-3xl font-bold">{dnaData.name}</h3>
                    <p className="text-muted-foreground text-xs sm:text-sm font-mono mt-1.5">
                      {dnaData.type} • {dnaData.location?.name || 'Campus'}
                    </p>
                  </div>
                  <div
                    className={`px-5 py-2 rounded-xl border text-sm font-bold shadow-lg flex items-center gap-2 ${
                      dnaData.status === 'CRITICAL'
                        ? 'bg-red-500/20 border-red-500/50 text-red-400'
                        : dnaData.status === 'WARNING'
                        ? 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400'
                        : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                    }`}
                  >
                    {dnaData.status === 'HEALTHY' ? (
                      <CheckCircle size={16} />
                    ) : (
                      <AlertTriangle size={16} />
                    )}{' '}
                    {dnaData.status}
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 scrollbar-thin">
                {/* Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-black/30 border border-white/10 p-5 rounded-2xl">
                    <p className="text-[10px] text-muted-foreground mb-1 font-bold uppercase tracking-wider">
                      Reliability Score
                    </p>
                    <p
                      className={`text-3xl font-black ${
                        dnaData.reliabilityScore < 65 ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {dnaData.reliabilityScore}%
                    </p>
                  </div>
                  <div className="bg-black/30 border border-white/10 p-5 rounded-2xl">
                    <p className="text-[10px] text-muted-foreground mb-1 font-bold uppercase tracking-wider">
                      Observed Failures
                    </p>
                    <p className="text-3xl font-black text-orange-400">
                      {dnaData.failureCount}
                    </p>
                  </div>
                  <div className="bg-black/30 border border-white/10 p-5 rounded-2xl">
                    <p className="text-[10px] text-muted-foreground mb-1 font-bold uppercase tracking-wider">
                      Est. Maint. Cost
                    </p>
                    <p className="text-3xl font-black text-white">
                      ${dnaData.maintenanceCostEstimate}
                    </p>
                  </div>
                  <div className="bg-black/30 border border-white/10 p-5 rounded-2xl">
                    <p className="text-[10px] text-muted-foreground mb-1 font-bold uppercase tracking-wider">
                      Last Incident
                    </p>
                    <p className="text-lg font-bold mt-1 text-white/80">
                      {dnaData.lastFailureDate
                        ? new Date(dnaData.lastFailureDate).toLocaleDateString()
                        : 'None recorded'}
                    </p>
                  </div>
                </div>

                {/* AI Recommendation (clearly marked as AI inference from observed metrics) */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`border rounded-2xl p-6 flex items-start gap-4 shadow-lg ${
                    dnaData.replacementRecommendation
                      ? 'bg-red-500/10 border-red-500/30'
                      : dnaData.reliabilityScore < 80
                      ? 'bg-yellow-500/10 border-yellow-500/30'
                      : 'bg-emerald-500/10 border-emerald-500/30'
                  }`}
                >
                  <div
                    className={`p-3 rounded-full shrink-0 ${
                      dnaData.replacementRecommendation
                        ? 'bg-red-500/20 text-red-400'
                        : dnaData.reliabilityScore < 80
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {dnaData.replacementRecommendation ? (
                      <ShieldAlert size={24} />
                    ) : dnaData.reliabilityScore < 80 ? (
                      <Wrench size={24} />
                    ) : (
                      <CheckCircle size={24} />
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-1">
                      AI Predictive Assessment
                    </p>
                    <h4
                      className={`font-bold text-lg ${
                        dnaData.replacementRecommendation
                          ? 'text-red-400'
                          : dnaData.reliabilityScore < 80
                          ? 'text-yellow-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      Recommendation:{' '}
                      {dnaData.replacementRecommendation
                        ? 'Schedule Hardware Replacement'
                        : dnaData.reliabilityScore < 80
                        ? 'Preventive Maintenance'
                        : 'Monitor Normally'}
                    </h4>
                    <p className="text-sm text-white/75 mt-1.5 leading-relaxed">
                      {dnaData.replacementRecommendation
                        ? `Observed ${dnaData.failureCount} failure(s) with reliability at ${dnaData.reliabilityScore}%. Accumulated maintenance estimate ($${dnaData.maintenanceCostEstimate}) indicates replacement is cost-effective.`
                        : dnaData.reliabilityScore < 80
                        ? `Reliability score is ${dnaData.reliabilityScore}%. Schedule proactive servicing to prevent escalation.`
                        : `Operating within normal reliability parameters (${dnaData.reliabilityScore}%).`}
                    </p>
                  </div>
                </motion.div>

                {/* Dependency Topology */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-black/25 border border-white/10 rounded-2xl p-5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                      <GitBranch size={14} className="text-orange-400" /> Upstream Dependencies
                    </h4>
                    {dnaData.dependentOn?.length > 0 ? (
                      <div className="space-y-2">
                        {dnaData.dependentOn.map((d: any) => (
                          <div
                            key={d.id}
                            className="text-xs bg-white/5 border border-white/5 px-3 py-2 rounded-lg flex justify-between"
                          >
                            <span className="font-semibold text-white">
                              {d.dependentOnAsset?.name}
                            </span>
                            <span className="text-muted-foreground">
                              {d.dependentOnAsset?.location?.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Root-level asset (no upstream dependency).
                      </p>
                    )}
                  </div>

                  <div className="bg-black/25 border border-white/10 rounded-2xl p-5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                      <GitBranch size={14} className="text-cyan-400" /> Downstream Dependent Assets
                    </h4>
                    {dnaData.dependencies?.length > 0 ? (
                      <div className="space-y-2">
                        {dnaData.dependencies.map((d: any) => (
                          <div
                            key={d.id}
                            className="text-xs bg-white/5 border border-white/5 px-3 py-2 rounded-lg flex justify-between"
                          >
                            <span className="font-semibold text-white">{d.asset?.name}</span>
                            <span className="text-muted-foreground">
                              {d.asset?.location?.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Leaf asset (no downstream dependents).
                      </p>
                    )}
                  </div>
                </div>

                {/* Real Historical Timeline & Maintenance Logs */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="h-[280px] bg-black/20 p-6 rounded-2xl border border-white/5">
                    <h3 className="font-bold mb-4 text-xs uppercase tracking-wider text-muted-foreground">
                      Observed Complaint & Repair Activity
                    </h3>
                    <ResponsiveContainer width="100%" height="80%">
                      <AreaChart data={timelineData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                        <XAxis dataKey="month" stroke="#ffffff60" axisLine={false} tickLine={false} />
                        <YAxis stroke="#ffffff60" axisLine={false} tickLine={false} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid #1e293b',
                            borderRadius: '12px',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="complaints"
                          name="Complaints"
                          stroke="#f97316"
                          strokeWidth={2.5}
                          fill="#f97316"
                          fillOpacity={0.2}
                        />
                        <Area
                          type="monotone"
                          dataKey="repairs"
                          name="Repairs"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          fill="#10b981"
                          fillOpacity={0.2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-black/20 p-6 rounded-2xl border border-white/5">
                    <h3 className="font-bold mb-4 text-xs uppercase tracking-wider text-muted-foreground">
                      Maintenance Logs ({dnaData.maintenanceLogs?.length || 0})
                    </h3>
                    <div className="space-y-3 max-h-[200px] overflow-y-auto pr-2 scrollbar-thin">
                      {!dnaData.maintenanceLogs || dnaData.maintenanceLogs.length === 0 ? (
                        <p className="text-muted-foreground text-sm p-4 bg-white/5 rounded-xl text-center">
                          No maintenance history recorded yet.
                        </p>
                      ) : (
                        dnaData.maintenanceLogs.map((log: any) => (
                          <div
                            key={log.id}
                            className="bg-white/5 border border-white/5 p-3.5 rounded-xl flex gap-3 items-start"
                          >
                            <Wrench size={16} className="text-cyan-400 mt-1 shrink-0" />
                            <div>
                              <p className="font-bold text-sm text-white">{log.action}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {new Date(log.date).toLocaleDateString()} — {log.notes}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
