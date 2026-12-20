import { CheckCircle2, Clock, Shield, User } from 'lucide-react';
import StatusBadge from '../common/StatusBadge.jsx';
import { formatDateTime } from '../../utils/formatters.js';

export default function StatusTimeline({ history = [] }) {
  if (!history.length) {
    return (
      <p className="text-sm text-slate-500">No status history recorded yet.</p>
    );
  }

  return (
    <ol className="relative border-l-2 border-brand-100 ml-3 space-y-5">
      {history.map((item, idx) => {
        const isLatest = idx === history.length - 1;
        const isResolved = item.status === 'Resolved';
        const dotClass = isLatest
          ? isResolved
            ? 'bg-civic-600 text-white'
            : 'bg-brand-700 text-white'
          : 'bg-brand-50 text-brand-700 border border-brand-200';
        return (
          <li key={item.id || `${item.status}-${idx}`} className="pl-6 relative">
            <span
              className={`absolute -left-[11px] top-1.5 w-5 h-5 rounded-full flex items-center justify-center ring-4 ring-white ${dotClass}`}
            >
              {isLatest ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
            </span>

            <div className="bg-slate-50/75 border border-slate-200/80 rounded-xl p-4 hover:border-brand-200 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StatusBadge status={item.status} />
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {formatDateTime(item.updatedAt)}
                </span>
              </div>

              {item.note && (
                <p className="text-sm text-slate-700 mt-2.5 leading-relaxed">{item.note}</p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  {item.updatedByRole === 'admin' ? (
                    <Shield className="w-3.5 h-3.5 text-brand-700" />
                  ) : (
                    <User className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span className="font-semibold text-slate-700">
                    {item.updatedByName || 'System'}
                  </span>
                  <span className="capitalize text-slate-400">({item.updatedByRole})</span>
                </span>
                {item.department && (
                  <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-800 border border-brand-100 font-medium">
                    Dept: {item.department}
                  </span>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
