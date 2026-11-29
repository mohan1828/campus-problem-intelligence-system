import { useStore } from '../store/useStore';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { motion } from 'framer-motion';

export default function Analytics() {
  const { analytics } = useStore();

  if (!analytics) {
    return <div className="p-8 text-center text-muted-foreground">Loading Analytics...</div>;
  }

  const COLORS = ['#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
  const resolutionTimes = analytics.resolutionTimes || [];
  const locationHealth = analytics.locationHealth || [];

  return (
    <div className="h-full flex flex-col space-y-6 overflow-y-auto pr-2 scrollbar-thin">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            Infrastructure Analytics
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Observed operational metrics, location-wise health scores, and resolution benchmarks.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-8">
        {/* Dept Wise Issues */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-white/10 rounded-3xl p-6 shadow-2xl h-[380px]"
        >
          <h3 className="font-bold mb-4 text-sm uppercase tracking-wider text-muted-foreground">
            Department Wise Issues
          </h3>
          {analytics.byDepartment?.length > 0 ? (
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={analytics.byDepartment} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                <XAxis type="number" stroke="#ffffff60" allowDecimals={false} />
                <YAxis dataKey="name" type="category" stroke="#ffffff60" width={110} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="value" fill="#ec4899" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[80%] flex items-center justify-center text-sm text-muted-foreground">
              No department complaint data yet.
            </div>
          )}
        </motion.div>

        {/* Complaints By Category */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-card border border-white/10 rounded-3xl p-6 shadow-2xl h-[380px]"
        >
          <h3 className="font-bold mb-4 text-sm uppercase tracking-wider text-muted-foreground">
            Complaints by Category
          </h3>
          {analytics.byCategory?.length > 0 ? (
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={analytics.byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="name" stroke="#ffffff60" axisLine={false} tickLine={false} />
                <YAxis stroke="#ffffff60" axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="value" fill="#06b6d4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[80%] flex items-center justify-center text-sm text-muted-foreground">
              No category complaint data yet.
            </div>
          )}
        </motion.div>

        {/* Real Avg Resolution Time by Category */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card border border-white/10 rounded-3xl p-6 shadow-2xl h-[380px]"
        >
          <h3 className="font-bold mb-4 text-sm uppercase tracking-wider text-muted-foreground">
            Avg Resolution Time by Category (Hours)
          </h3>
          {resolutionTimes.length > 0 ? (
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={resolutionTimes}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="name" stroke="#ffffff60" axisLine={false} tickLine={false} />
                <YAxis stroke="#ffffff60" axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="hours" name="Avg Hours" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[80%] flex items-center justify-center text-sm text-muted-foreground text-center px-6">
              Resolution time metrics appear once complaints are marked as resolved.
            </div>
          )}
        </motion.div>

        {/* Current Status Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-card border border-white/10 rounded-3xl p-6 shadow-2xl h-[380px]"
        >
          <h3 className="font-bold mb-4 text-sm uppercase tracking-wider text-muted-foreground">
            Current Status Distribution
          </h3>
          {analytics.byStatus?.length > 0 ? (
            <ResponsiveContainer width="100%" height="85%">
              <PieChart>
                <Pie
                  data={analytics.byStatus}
                  innerRadius={75}
                  outerRadius={110}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {analytics.byStatus.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                  }}
                />
                <Legend verticalAlign="bottom" height={36} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[80%] flex items-center justify-center text-sm text-muted-foreground">
              No complaints recorded yet.
            </div>
          )}
        </motion.div>

        {/* Location-wise Health Scores */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-2 bg-card border border-white/10 rounded-3xl p-6 shadow-2xl"
        >
          <h3 className="font-bold mb-4 text-sm uppercase tracking-wider text-muted-foreground">
            Location-wise Infrastructure Health Scores ({locationHealth.length} Locations)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {locationHealth.map((loc: any) => (
              <div
                key={loc.id}
                className="bg-black/35 border border-white/5 rounded-2xl p-4 flex items-center justify-between"
              >
                <div className="min-w-0 pr-2">
                  <p className="text-sm font-bold truncate">{loc.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {loc.assetCount} Assets • {loc.openComplaints} Active
                  </p>
                </div>
                <span
                  className={`text-lg font-black shrink-0 ${
                    loc.score < 75
                      ? 'text-red-400'
                      : loc.score < 92
                      ? 'text-yellow-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {loc.score}%
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
