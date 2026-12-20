import { Inbox } from 'lucide-react';

export default function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your search or filter criteria.',
  action = null,
  icon: Icon = Inbox,
}) {
  return (
    <div className="card-surface p-10 sm:p-12 text-center flex flex-col items-center justify-center">
      <div className="w-13 h-13 rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-500 mt-1.5 max-w-md leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
