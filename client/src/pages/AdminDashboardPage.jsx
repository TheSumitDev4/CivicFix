import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RefreshCw,
  Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminService } from '../services/adminService.js';
import { extractErrorMessage } from '../services/api.js';
import { formatDate, formatDurationHours } from '../utils/formatters.js';
import StatCard from '../components/admin/StatCard.jsx';
import AdminCharts from '../components/admin/AdminCharts.jsx';
import ManageComplaintModal from '../components/admin/ManageComplaintModal.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import CategoryBadge from '../components/common/CategoryBadge.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getDashboardStats();
      setStats(res.stats);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load administrator dashboard statistics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleUpdated = (updated) => {
    setSelectedComplaint(updated);
    loadStats();
  };

  if (loading && !stats) {
    return <LoadingSpinner label="Computing real-time municipal analytics..." fullScreen />;
  }

  const overview = stats?.overview || {
    total: 0,
    open: 0,
    resolved: 0,
    rejected: 0,
    resolutionRate: 0,
    avgResolutionHours: null,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Operations Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live civic complaint metrics aggregated directly from MongoDB
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadStats}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <Link
            to="/admin/complaints"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest-700 text-white text-xs font-semibold hover:bg-forest-800 shadow-xs"
          >
            Manage All Complaints
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Complaints"
          value={overview.total}
          subtitle="All-time citizen submissions"
          icon={FileText}
          accent="brand"
        />
        <StatCard
          label="Open & Active"
          value={overview.open}
          subtitle={`${overview.submitted || 0} newly submitted`}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          label="Resolved"
          value={overview.resolved}
          subtitle={`${overview.resolutionRate}% resolution rate • Avg ${formatDurationHours(overview.avgResolutionHours)}`}
          icon={CheckCircle2}
          accent="civic"
        />
        <StatCard
          label="Rejected"
          value={overview.rejected}
          subtitle="Closed with mandatory reason"
          icon={XCircle}
          accent="rose"
        />
      </div>

      <AdminCharts
        byCategory={stats?.byCategory || []}
        byStatus={stats?.byStatus || []}
        monthlyTrend={stats?.monthlyTrend || []}
      />

      {stats?.byDepartment?.length > 0 && (
        <div className="card-surface p-5">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-4 h-4 text-forest-700" />
            <h3 className="text-base font-bold text-slate-900">Department Workload</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stats.byDepartment.map((dept) => (
              <div
                key={dept.department}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{dept.department}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {dept.active} active • {dept.resolved} resolved
                  </p>
                </div>
                <span className="text-lg font-extrabold text-forest-800 pl-3">{dept.total}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card-surface overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Recent Incoming Complaints</h3>
            <p className="text-xs text-slate-500">Quick-triage the latest citizen reports</p>
          </div>
          <Link
            to="/admin/complaints"
            className="text-xs font-semibold text-forest-700 hover:text-forest-900 inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Complaint</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {(stats?.recentComplaints || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    No complaints submitted yet.
                  </td>
                </tr>
              ) : (
                stats.recentComplaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 max-w-xs">
                      <p className="font-semibold text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500 truncate">{c.area}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <CategoryBadge category={c.category} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {c.department || <span className="text-slate-400">Unassigned</span>}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(c.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedComplaint(c)}
                        className="px-3 py-1.5 rounded-lg bg-forest-700 text-white text-xs font-semibold hover:bg-forest-800 cursor-pointer"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedComplaint && (
        <ManageComplaintModal
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  );
}
