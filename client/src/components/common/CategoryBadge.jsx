import { Construction, Trash2, Droplets, Lightbulb, Waves } from 'lucide-react';

const CATEGORY_META = {
  Roads: { icon: Construction, className: 'bg-stone-100 text-stone-700 border-stone-200' },
  Garbage: { icon: Trash2, className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  'Water Supply': { icon: Droplets, className: 'bg-sky-50 text-sky-800 border-sky-200' },
  Streetlights: { icon: Lightbulb, className: 'bg-amber-50 text-amber-800 border-amber-200' },
  Drainage: { icon: Waves, className: 'bg-teal-50 text-teal-800 border-teal-200' },
};

export default function CategoryBadge({ category }) {
  const meta = CATEGORY_META[category] || {
    icon: Construction,
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.className}`}
    >
      <Icon className="w-3 h-3" />
      {category}
    </span>
  );
}
