import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, FileText, Clock, CheckCircle2, XCircle, Eye, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintService } from '../services/complaintService.js';
import { extractErrorMessage } from '../services/api.js';
import { STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/formatters.js';
import StatusBadge from '../components/common/StatusBadge.jsx';
import CategoryBadge from '../components/common/CategoryBadge.jsx';
import StatCard from '../components/admin/StatCard.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function MyComplaintsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [complaints, setComplaints] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    submitted: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadMyComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 30 };
      if (statusFilter) params.status = statusFilter;
      const res = await complaintService.getMyComplaints(params);
      setComplaints(res.complaints || []);
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load your complaints.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadMyComplaints();
  }, [loadMyComplaints]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">My Reports</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track the real-time status and municipal audit history of your submitted civic complaints.
          </p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800 shadow-xs"
        >
          <PlusCircle className="w-4 h-4" />
          Report New Issue
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Submitted" value={summary.total} icon={FileText} accent="brand" />
        <StatCard label="In Review / Active" value={summary.submitted + summary.inProgress} icon={Clock} accent="amber" />
        <StatCard label="Resolved" value={summary.resolved} icon={CheckCircle2} accent="civic" />
        <StatCard label="Rejected" value={summary.rejected} icon={XCircle} accent="rose" />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
            statusFilter === ''
              ? 'bg-forest-700 text-white border-forest-700'
              : 'bg-white text-slate-600 border-slate-200 hover:border-forest-400'
          }`}
        >
          All ({summary.total})
        </button>
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              statusFilter === st
                ? 'bg-forest-700 text-white border-forest-700'
                : 'bg-white text-slate-600 border-slate-200 hover:border-forest-400'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your submitted complaints..." />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No reports found"
          description={
            statusFilter
              ? `You have no complaints currently in "${statusFilter}" status.`
              : 'You haven’t submitted any civic issue reports yet.'
          }
          action={
            <Link
              to="/report"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800"
            >
              <PlusCircle className="w-4 h-4" />
              Submit Your First Report
            </Link>
          }
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Issue</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Reported</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {complaints.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4 max-w-xs">
                      <Link
                        to={`/complaints/${item.id}`}
                        className="font-semibold text-slate-900 hover:text-forest-700 block truncate"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {item.area} • {item.address}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <CategoryBadge category={item.category} />
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      {item.department || <span className="text-slate-400">Unassigned</span>}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/complaints/${item.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-forest-50 text-forest-800 text-xs font-semibold hover:bg-forest-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Track
                        </Link>
                        {item.status === 'Submitted' && (
                          <Link
                            to={`/complaints/${item.id}/edit`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
