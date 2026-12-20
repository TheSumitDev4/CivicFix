import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  PlusCircle,
  CheckCircle2,
  Clock,
  FileWarning,
  ShieldCheck,
  Construction,
  Trash2,
  Droplets,
  Lightbulb,
  Waves,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { complaintService } from '../services/complaintService.js';
import { extractErrorMessage } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';
import ComplaintCard from '../components/complaints/ComplaintCard.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';

const CATEGORY_CARDS = [
  { name: 'Roads', icon: Construction, desc: 'Potholes, damaged pavements, and signage' },
  { name: 'Garbage', icon: Trash2, desc: 'Overflowing bins and uncollected waste' },
  { name: 'Water Supply', icon: Droplets, desc: 'Leaking mains and low water pressure' },
  { name: 'Streetlights', icon: Lightbulb, desc: 'Dark streets and faulty public lighting' },
  { name: 'Drainage', icon: Waves, desc: 'Blocked storm drains and waterlogging' },
];

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [upvotingId, setUpvotingId] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        const [statsRes, listRes] = await Promise.all([
          complaintService.getPublicStats(),
          complaintService.getPublicComplaints({ limit: 6, sort: 'newest' }),
        ]);
        if (!active) return;
        setStats(statsRes.stats);
        setRecentComplaints(listRes.complaints || []);
      } catch (err) {
        if (active) {
          toast.error(extractErrorMessage(err, 'Could not load live community data.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const handleUpvoteToggle = async (complaint) => {
    if (!isAuthenticated) {
      toast.error('Sign in to upvote community issues.');
      navigate('/login');
      return;
    }

    setUpvotingId(complaint.id);
    try {
      const res = complaint.hasUpvoted
        ? await complaintService.removeUpvote(complaint.id)
        : await complaintService.upvoteComplaint(complaint.id);

      setRecentComplaints((prev) =>
        prev.map((item) =>
          item.id === complaint.id
            ? { ...item, upvoteCount: res.upvoteCount, hasUpvoted: res.hasUpvoted }
            : item
        )
      );
      toast.success(res.hasUpvoted ? 'Upvoted complaint' : 'Upvote removed');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to update upvote.'));
    } finally {
      setUpvotingId(null);
    }
  };

  const getCategoryCount = (name) =>
    stats?.byCategory?.find((b) => b.category === name)?.count ?? 0;

  return (
    <div>
      <section className="hero-surface text-white relative overflow-hidden">
        <div className="hero-grid absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 relative z-10">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-xs text-blue-50 text-xs font-semibold mb-6">
              <span className="w-2 h-2 rounded-full bg-civic-500" aria-hidden="true" />
              Transparent Municipal Issue Resolution
            </span>
            <h1 className="text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight leading-[1.1] text-white">
              Report local infrastructure issues and track every step to resolution.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              CivicFix connects residents with municipal departments. Submit photo-backed reports,
              upvote neighborhood priorities, and follow verified status updates in real time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to={isAuthenticated ? '/report' : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-brand-900 font-bold text-sm hover:bg-brand-50 transition-all shadow-lg shadow-brand-950/25"
              >
                <PlusCircle className="w-4 h-4 text-brand-700" />
                Report an Issue
              </Link>
              <Link
                to="/complaints"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 text-white border border-white/25 font-semibold text-sm hover:bg-white/15 backdrop-blur-xs transition-all"
              >
                Browse Public Issues
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-xs p-5">
              <div className="flex items-center gap-2 text-brand-200 text-xs font-semibold">
                <FileWarning className="w-4 h-4 text-blue-300" /> Total Reported
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold mt-2 tabular-nums text-white">
                {stats ? stats.total : '—'}
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-xs p-5">
              <div className="flex items-center gap-2 text-brand-200 text-xs font-semibold">
                <Clock className="w-4 h-4 text-amber-300" /> Active & In Progress
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold mt-2 tabular-nums text-white">
                {stats ? stats.open : '—'}
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-xs p-5">
              <div className="flex items-center gap-2 text-brand-200 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 text-civic-500" /> Resolved Issues
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold mt-2 tabular-nums text-white">
                {stats ? stats.resolved : '—'}
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-xs p-5">
              <div className="flex items-center gap-2 text-brand-200 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 text-civic-500" /> Resolution Rate
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold mt-2 tabular-nums text-white">
                {stats ? `${stats.resolutionRate}%` : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Browse by Category</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Select a civic service sector to view active neighborhood reports
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {CATEGORY_CARDS.map(({ name, icon: Icon, desc }) => (
            <Link
              key={name}
              to={`/complaints?category=${encodeURIComponent(name)}`}
              className="card-interactive p-5 group"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 flex items-center justify-center group-hover:bg-brand-700 group-hover:text-white group-hover:ring-brand-700 transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 tabular-nums">
                  {getCategoryCount(name)}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-3.5 group-hover:text-brand-800 transition-colors">
                {name}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">Recent Community Reports</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Latest civic issues reported by residents across all wards
            </p>
          </div>
          <Link
            to="/complaints"
            className="inline-flex items-center gap-1 text-sm font-semibold text-forest-700 hover:text-forest-900"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading recent reports..." />
        ) : recentComplaints.length === 0 ? (
          <EmptyState
            title="No civic issues reported yet"
            description="Be the first resident to report a public infrastructure issue in your neighborhood."
            action={
              <Link
                to="/report"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest-700 text-white text-sm font-semibold hover:bg-forest-800"
              >
                <PlusCircle className="w-4 h-4" />
                Report First Issue
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentComplaints.map((complaint) => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                onUpvoteToggle={handleUpvoteToggle}
                upvotingId={upvotingId}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
