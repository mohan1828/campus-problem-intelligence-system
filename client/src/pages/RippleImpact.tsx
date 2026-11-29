import { useStore } from '../store/useStore';
import { motion } from 'framer-motion';
import {
  Zap,
  Users,
  MapPin,
  ServerCrash,
  Waves,
  ArrowDown,
  AlertTriangle,
  Info,
} from 'lucide-react';

export default function RippleImpact() {
  const { clusters } = useStore();
  const activeClusters = clusters.filter((c) => c.status === 'ACTIVE');

  return (
    <div className="h-full flex flex-col space-y-6 overflow-y-auto pr-2 scrollbar-thin">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            Ripple Impact Predictor
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Distinguishes observed active complaints from AI-predicted downstream service & student disruption.
          </p>
        </div>
      </div>

      {activeClusters.length === 0 ? (
        <div className="flex-1 bg-card border border-white/10 rounded-3xl shadow-2xl flex flex-col items-center justify-center p-12 text-center">
          <Waves size={64} className="text-white/10 mb-4" />
          <p className="text-xl font-medium text-muted-foreground">
            No active ripple impacts predicted.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            All dependency-linked clusters are currently resolved.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-8">
          {activeClusters.map((cluster) => {
            const rootName = cluster.rootCauseAsset?.name || 'Infrastructure Asset';
            const rootLocation = cluster.rootCauseAsset?.location?.name || 'Campus';
            const services: string[] = cluster.affectedServices || [];
            const locNames: string[] = cluster.affectedLocationNames || [rootLocation];
            const openTickets = (cluster.complaints || []).filter(
              (c: any) => c.status !== 'RESOLVED'
            ).length;

            return (
              <motion.div
                key={cluster.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="flex flex-wrap justify-between items-start gap-3 mb-6 relative z-10">
                  <div>
                    <h3 className="text-xl sm:text-2xl font-bold">Impact Flow Forecast</h3>
                    <p className="text-muted-foreground text-sm mt-1">
                      Origin: <span className="text-white font-semibold">{rootName}</span> ({rootLocation})
                    </p>
                  </div>
                  <div
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-2 ${
                      cluster.estimatedDisruptionLevel === 'CRITICAL'
                        ? 'bg-red-500/20 border-red-500/50 text-red-400'
                        : cluster.estimatedDisruptionLevel === 'HIGH'
                        ? 'bg-orange-500/20 border-orange-500/50 text-orange-400'
                        : 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400'
                    }`}
                  >
                    <AlertTriangle size={14} /> {cluster.estimatedDisruptionLevel} RISK
                  </div>
                </div>

                <div className="flex flex-col items-center relative z-10">
                  {/* Step 1: Root Asset */}
                  <div className="w-full max-w-md bg-black/40 border border-white/10 p-4 rounded-2xl flex flex-col items-center text-center">
                    <ServerCrash className="text-red-400 mb-2" size={22} />
                    <p className="font-bold text-base">{rootName}</p>
                    <p className="text-[10px] text-emerald-400 uppercase tracking-wider font-bold mt-1">
                      Observed: {openTickets} Active Ticket(s) • Confidence {cluster.confidence}%
                    </p>
                  </div>

                  <ArrowDown className="text-cyan-500/50 my-2" size={20} />

                  {/* Step 2: Affected Services */}
                  <div className="w-full max-w-md bg-black/40 border border-white/10 p-4 rounded-2xl flex flex-col items-center text-center">
                    <Zap className="text-orange-400 mb-2" size={22} />
                    <p className="font-bold text-base">
                      {services.length > 0
                        ? services.map((s) => s.replace('_', ' ')).join(', ')
                        : 'Core Campus Service'}
                    </p>
                    <p className="text-[10px] text-amber-400 uppercase tracking-wider font-bold mt-1">
                      AI Predicted Downstream Services ({cluster.affectedServicesCount})
                    </p>
                  </div>

                  <ArrowDown className="text-cyan-500/50 my-2" size={20} />

                  {/* Step 3: Affected Locations */}
                  <div className="w-full max-w-md bg-black/40 border border-white/10 p-4 rounded-2xl flex flex-col items-center text-center">
                    <MapPin className="text-yellow-400 mb-2" size={22} />
                    <p className="font-bold text-sm">{locNames.join(', ')}</p>
                    <p className="text-[10px] text-amber-400 uppercase tracking-wider font-bold mt-1">
                      AI Predicted Impacted Locations ({cluster.affectedLocationsCount})
                    </p>
                  </div>

                  <ArrowDown className="text-cyan-500/50 my-2" size={20} />

                  {/* Step 4: Estimated Human Impact + Explanation */}
                  <div className="w-full max-w-md bg-cyan-500/10 border border-cyan-500/30 p-5 rounded-2xl flex flex-col items-center text-center">
                    <Users className="text-cyan-400 mb-2" size={28} />
                    <p className="font-black text-2xl text-cyan-400">
                      ~{cluster.affectedStudentsCount} Students Potentially Impacted
                    </p>
                    <p className="text-[10px] text-cyan-200/70 uppercase tracking-wider font-bold mt-1">
                      Simulated Impact Estimate (Based on Dependency Graph)
                    </p>

                    {cluster.explanation && (
                      <div className="w-full mt-4 bg-black/40 rounded-xl p-3 border border-white/5 text-left">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1 mb-1.5">
                          <Info size={12} /> Prediction Basis
                        </p>
                        <p className="text-xs text-white/80 leading-relaxed">
                          {cluster.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
