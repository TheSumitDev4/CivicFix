import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Building2,
  ThumbsUp,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  User,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintService } from '../services/complaintService.js';
import { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';
import { formatDateTime } from '../utils/formatters.js';
import StatusBadge from '../components/common/StatusBadge.jsx';
import CategoryBadge from '../components/common/CategoryBadge.jsx';
import StatusTimeline from '../components/complaints/StatusTimeline.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [upvoting, setUpvoting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      setLoading(true);
      try {
        const res = await complaintService.getComplaintById(id);
        if (active) setComplaint(res.complaint);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Complaint not found.'));
        if (active) navigate('/complaints', { replace: true });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const handleUpvoteToggle = async () => {
    if (!isAuthenticated) {
      toast.error('Sign in to upvote this issue.');
      navigate('/login');
      return;
    }
    setUpvoting(true);
    try {
      const res = complaint.hasUpvoted
        ? await complaintService.removeUpvote(complaint.id)
        : await complaintService.upvoteComplaint(complaint.id);
      setComplaint((prev) => ({
        ...prev,
        upvoteCount: res.upvoteCount,
        hasUpvoted: res.hasUpvoted,
      }));
      toast.success(res.hasUpvoted ? 'Upvoted complaint' : 'Upvote removed');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to update upvote.'));
    } finally {
      setUpvoting(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      'Withdraw and permanently delete this complaint? This action cannot be undone.'
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await complaintService.deleteComplaint(complaint.id);
      toast.success('Complaint withdrawn successfully.');
      navigate('/my-complaints');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not delete complaint.'));
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading complaint details..." fullScreen />;
  }

  if (!complaint) return null;

  const canEditOrDelete = complaint.isOwner && complaint.status === 'Submitted';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-forest-800"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Public Issues
        </Link>

        <div className="flex items-center gap-2">
          {canEditOrDelete && (
            <>
              <Link
                to={`/complaints/${complaint.id}/edit`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-forest-400 hover:text-forest-800"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Report
              </Link>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleting ? 'Deleting...' : 'Withdraw'}
              </button>
            </>
          )}
          {isAdmin && (
            <Link
              to="/admin/complaints"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-forest-800 text-white text-xs font-semibold hover:bg-forest-900"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Manage in Admin Console
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card-surface overflow-hidden">
            {complaint.imageUrl && (
              <div className="bg-slate-100 max-h-[400px] overflow-hidden border-b border-slate-200">
                <img
                  src={complaint.imageUrl}
                  alt={complaint.title}
                  className="w-full h-full max-h-[400px] object-cover"
                />
              </div>
            )}

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={complaint.status} size="md" />
                <CategoryBadge category={complaint.category} />
                {complaint.department && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-forest-50 text-forest-800 border border-forest-200">
                    <Building2 className="w-3.5 h-3.5" />
                    {complaint.department}
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-extrabold text-slate-900 leading-snug">
                {complaint.title}
              </h1>

              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {complaint.description}
              </p>

              {complaint.resolutionNotes && (
                <div className="p-4 rounded-xl bg-civic-50 border border-civic-200 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-civic-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-civic-800">
                      Official Resolution Notes
                    </h3>
                    <p className="text-sm text-slate-800 mt-1 leading-relaxed">
                      {complaint.resolutionNotes}
                    </p>
                  </div>
                </div>
              )}

              {complaint.status === 'Rejected' && complaint.rejectionReason && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800">
                      Rejection Reason
                    </h3>
                    <p className="text-sm text-rose-950 mt-1">{complaint.rejectionReason}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card-surface p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-5">Status History & Audit Trail</h2>
            <StatusTimeline history={complaint.statusHistory} />
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Community Priority</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {complaint.upvoteCount}{' '}
                  <span className="text-sm font-medium text-slate-500">
                    {complaint.upvoteCount === 1 ? 'upvote' : 'upvotes'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                disabled={upvoting}
                onClick={handleUpvoteToggle}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer disabled:opacity-60 ${
                  complaint.hasUpvoted
                    ? 'bg-forest-700 text-white border-forest-700 hover:bg-forest-800'
                    : 'bg-white text-forest-800 border-forest-300 hover:bg-forest-50'
                }`}
              >
                <ThumbsUp className="w-4 h-4" />
                {complaint.hasUpvoted ? 'Upvoted' : 'Upvote'}
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Upvotes help municipal administrators prioritize high-impact neighborhood issues. Each citizen can upvote once.
            </p>
          </div>

          <div className="card-surface p-5 space-y-4 text-sm">
            <h3 className="font-bold text-slate-900">Report Metadata</h3>

            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500">Area & Address</p>
                <p className="font-medium text-slate-800">{complaint.area}</p>
                <p className="text-xs text-slate-600">{complaint.address}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <User className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500">Reported By</p>
                <p className="font-medium text-slate-800">{complaint.reporterName}</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500">Submitted On</p>
                <p className="font-medium text-slate-800">{formatDateTime(complaint.createdAt)}</p>
              </div>
            </div>

            {complaint.resolvedAt && (
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Resolved On</p>
                  <p className="font-medium text-slate-800">{formatDateTime(complaint.resolvedAt)}</p>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
