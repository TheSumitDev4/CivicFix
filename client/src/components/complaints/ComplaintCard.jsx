import { Link } from 'react-router-dom';
import { MapPin, ThumbsUp, Clock, Building2, ArrowRight, ImageOff } from 'lucide-react';
import StatusBadge from '../common/StatusBadge.jsx';
import CategoryBadge from '../common/CategoryBadge.jsx';
import { formatRelativeTime } from '../../utils/formatters.js';

export default function ComplaintCard({ complaint, onUpvoteToggle, upvotingId }) {
  const isUpvoting = upvotingId === complaint.id;

  return (
    <article className="card-interactive overflow-hidden flex flex-col">
      <Link to={`/complaints/${complaint.id}`} className="block relative h-44 bg-slate-100 overflow-hidden">
        {complaint.imageUrl ? (
          <img
            src={complaint.imageUrl}
            alt={complaint.title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-gradient-to-br from-slate-50 via-brand-50/40 to-slate-100/70">
            <ImageOff className="w-7 h-7 mb-1.5 opacity-55" />
            <span className="text-xs font-medium text-slate-500">No photo attached</span>
          </div>
        )}
        <div className="absolute top-3 left-3">
          <StatusBadge status={complaint.status} />
        </div>
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <CategoryBadge category={complaint.category} />
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
            <Clock className="w-3 h-3" />
            {formatRelativeTime(complaint.createdAt)}
          </span>
        </div>

        <Link to={`/complaints/${complaint.id}`} className="group">
          <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-700 transition-colors line-clamp-2 leading-snug">
            {complaint.title}
          </h3>
        </Link>

        <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 flex-1 leading-relaxed">
          {complaint.description}
        </p>

        <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-brand-600 shrink-0" />
            <span className="truncate font-semibold text-slate-700">{complaint.area}</span>
            <span className="text-slate-300">•</span>
            <span className="truncate">{complaint.address}</span>
          </div>
          {complaint.department && (
            <div className="flex items-center gap-1.5 text-brand-700 font-medium">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{complaint.department}</span>
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isUpvoting}
            onClick={() => onUpvoteToggle && onUpvoteToggle(complaint)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-60 tabular-nums ${
              complaint.hasUpvoted
                ? 'bg-brand-700 text-white border-brand-700 hover:bg-brand-800 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:border-brand-400 hover:text-brand-800 hover:bg-brand-50/50'
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            <span>{complaint.upvoteCount}</span>
            <span className="hidden sm:inline">
              {complaint.hasUpvoted ? 'Upvoted' : 'Upvote'}
            </span>
          </button>

          <Link
            to={`/complaints/${complaint.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-900"
          >
            Details
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
