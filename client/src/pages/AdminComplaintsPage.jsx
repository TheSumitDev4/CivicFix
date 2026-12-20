import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ThumbsUp, Sliders } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminService } from '../services/adminService.js';
import { extractErrorMessage } from '../services/api.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { formatDate } from '../utils/formatters.js';
import ComplaintFilters from '../components/complaints/ComplaintFilters.jsx';
import ManageComplaintModal from '../components/admin/ManageComplaintModal.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import CategoryBadge from '../components/common/CategoryBadge.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function AdminComplaintsPage() {
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    status: '',
    department: '',
    area: '',
    sort: 'newest',
  });
  const [page, setPage] = useState(1);
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);

  const debouncedSearch = useDebounce(filters.search, 350);
  const debouncedArea = useDebounce(filters.area, 350);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 15,
        sort: filters.sort,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.category) params.category = filters.category;
      if (filters.status) params.status = filters.status;
      if (filters.department) params.department = filters.department;
      if (debouncedArea.trim()) params.area = debouncedArea.trim();

      const res = await adminService.getAllComplaints(params);
      setComplaints(res.complaints || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load complaints.'));
    } finally {
      setLoading(false);
    }
  }, [page, filters.category, filters.status, filters.department, filters.sort, debouncedSearch, debouncedArea]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleFilterChange = (field, value) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleReset = () => {
    setPage(1);
    setFilters({ search: '', category: '', status: '', department: '', area: '', sort: 'newest' });
  };

  const handleUpdated = (updatedComplaint) => {
    setSelectedComplaint(updatedComplaint);
    setComplaints((prev) =>
      prev.map((item) => (item.id === updatedComplaint.id ? updatedComplaint : item))
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Complaint Management
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Assign departments, update workflow statuses, record resolution notes, or reject invalid reports ({pagination.total} total)
        </p>
      </div>

      <ComplaintFilters
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
        showDepartment
      />

      {loading ? (
        <LoadingSpinner label="Loading complaints queue..." />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No complaints match your filters"
          description="Adjust your search or status filter to view other civic complaints."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800 cursor-pointer"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Issue & Location</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Upvotes</th>
                  <th className="px-4 py-3.5">Reported</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 max-w-xs">
                      <p className="font-semibold text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {c.area} • {c.reporterName}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <CategoryBadge category={c.category} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      {c.department || <span className="text-slate-400">Unassigned</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                        <ThumbsUp className="w-3.5 h-3.5 text-forest-700" />
                        {c.upvoteCount}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(c.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedComplaint(c)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest-700 text-white text-xs font-semibold hover:bg-forest-800 cursor-pointer"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-between bg-slate-50/50">
              <p className="text-xs font-medium text-slate-500">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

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
