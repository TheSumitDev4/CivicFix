import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { STATUS_STYLES } from '../../utils/constants.js';

export default function AdminCharts({ byCategory = [], byStatus = [], monthlyTrend = [] }) {
  const nonZeroStatus = byStatus.filter((s) => s.count > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="card-surface p-5 min-w-0">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900">Complaints by Category</h3>
          <p className="text-xs text-slate-500">Live distribution across civic infrastructure sectors</p>
        </div>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height={256} minWidth={0}>
            <BarChart data={byCategory} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip
                contentStyle={{
                  borderRadius: '0.75rem',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 8px 20px -6px rgba(12, 35, 68, 0.14)',
                  fontSize: '0.8rem',
                }}
              />
              <Bar dataKey="count" name="Complaints" fill="#1d4f96" radius={[6, 6, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card-surface p-5 min-w-0">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900">Workflow Status Breakdown</h3>
          <p className="text-xs text-slate-500">Current stage of all reported civic issues</p>
        </div>
        <div className="h-64 w-full min-w-0 flex items-center justify-center">
          {nonZeroStatus.length === 0 ? (
            <p className="text-sm text-slate-400">No complaints recorded yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={256} minWidth={0}>
              <PieChart>
                <Pie
                  data={nonZeroStatus}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={2}
                >
                  {nonZeroStatus.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_STYLES[entry.status]?.chart || '#1f6b43'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '0.75rem',
                    border: '1px solid #e2e8e4',
                    fontSize: '0.8rem',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card-surface p-5 lg:col-span-2 min-w-0">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900">6-Month Reporting vs. Resolution Trend</h3>
          <p className="text-xs text-slate-500">Monthly inflow compared to resolved cases</p>
        </div>
        <div className="h-64 w-full min-w-0">
          <ResponsiveContainer width="100%" height={256} minWidth={0}>
            <AreaChart data={monthlyTrend} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="submittedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1d4f96" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#1d4f96" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="resolvedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f7d50" stopOpacity={0.24} />
                  <stop offset="95%" stopColor="#0f7d50" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip
                contentStyle={{
                  borderRadius: '0.75rem',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 8px 20px -6px rgba(12, 35, 68, 0.14)',
                  fontSize: '0.8rem',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area
                type="monotone"
                dataKey="submitted"
                name="Reported"
                stroke="#1d4f96"
                strokeWidth={2.25}
                fill="url(#submittedFill)"
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#0f7d50"
                strokeWidth={2.25}
                fill="url(#resolvedFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
