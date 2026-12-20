import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PlusCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintService } from '../services/complaintService.js';
import { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';
import { useDebounce } from '../hooks/useDebounce.js';
import ComplaintFilters from '../components/complaints/ComplaintFilters.jsx';
import ComplaintCard from '../components/complaints/ComplaintCard.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

export default function ComplaintsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || '',
    status: searchParams.get('status') || '',
    area: searchParams.get('area') || '',
    sort: searchParams.get('sort') || 'newest',
  });
  const [page, setPage] = useState(1);
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [upvotingId, setUpvotingId] = useState(null);

  const debouncedSearch = useDebounce(filters.search, 350);
  const debouncedArea = useDebounce(filters.area, 350);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 9,
        sort: filters.sort,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (filters.category) params.category = filters.category;
      if (filters.status) params.status = filters.status;
      if (debouncedArea.trim()) params.area = debouncedArea.trim();

      const res = await complaintService.getPublicComplaints(params);
      setComplaints(res.complaints || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load public complaints.'));
    } finally {
      setLoading(false);
    }
  }, [page, filters.category, filters.status, filters.sort, debouncedSearch, debouncedArea]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleFilterChange = (field, value) => {
    setPage(1);
    const updated = { ...filters, [field]: value };
    setFilters(updated);

    const nextParams = new URLSearchParams();
    Object.entries(updated).forEach(([k, v]) => {
      if (v && !(k === 'sort' && v === 'newest')) {
        nextParams.set(k, v);
      }
    });
    setSearchParams(nextParams, { replace: true });
  };

  const handleReset = () => {
    setPage(1);
    setFilters({ search: '', category: '', status: '', area: '', sort: 'newest' });
    setSearchParams({}, { replace: true });
  };

  const handleUpvoteToggle = async (complaint) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to upvote complaints.');
      navigate('/login');
      return;
    }

    setUpvotingId(complaint.id);
    try {
      const res = complaint.hasUpvoted
        ? await complaintService.removeUpvote(complaint.id)
        : await complaintService.upvoteComplaint(complaint.id);

      setComplaints((prev) =>
        prev.map((item) =>
          item.id === complaint.id
            ? { ...item, upvoteCount: res.upvoteCount, hasUpvoted: res.hasUpvoted }
            : item
        )
      );
      toast.success(res.hasUpvoted ? 'Upvoted complaint' : 'Upvote removed');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update upvote.'));
    } finally {
      setUpvotingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Public Civic Issues
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Explore {pagination.total} community-reported infrastructure issues and upvote priorities.
          </p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800 transition-colors shadow-xs"
        >
          <PlusCircle className="w-4 h-4" />
          Report New Issue
        </Link>
      </div>

      <ComplaintFilters
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      {loading ? (
        <LoadingSpinner label="Fetching public complaints..." />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No matching complaints"
          description="No civic issues match your current filters. Try broadening your search or resetting filters."
          action={
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800 cursor-pointer"
            >
              Clear All Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {complaints.map((complaint) => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                onUpvoteToggle={handleUpvoteToggle}
                upvotingId={upvotingId}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
