export default function StatCard({ label, value, subtitle, icon: Icon, accent = 'brand' }) {
  const accentMap = {
    brand: 'bg-brand-50 text-brand-700 ring-1 ring-brand-100',
    forest: 'bg-brand-50 text-brand-700 ring-1 ring-brand-100',
    civic: 'bg-civic-50 text-civic-700 ring-1 ring-civic-100',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
    blue: 'bg-sky-50 text-sky-700 ring-1 ring-sky-100',
    rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-100',
  };

  return (
    <div className="card-surface p-5 flex items-start justify-between gap-4 hover:shadow-md transition-shadow">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5 tabular-nums tracking-tight">
          {value}
        </p>
        {subtitle && <p className="text-xs text-slate-500 mt-1.5 leading-snug">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
            accentMap[accent] || accentMap.brand
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
