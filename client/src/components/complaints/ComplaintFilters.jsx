import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { CATEGORIES, STATUSES, DEPARTMENTS } from '../../utils/constants.js';

export default function ComplaintFilters({ filters, onChange, onReset, showDepartment = false }) {
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.category ||
      filters.status ||
      filters.area ||
      filters.department ||
      (filters.sort && filters.sort !== 'newest')
  );

  return (
    <div className="card-surface p-4 space-y-3">
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange('search', e.target.value)}
            placeholder="Search by title, description, area, or street address..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600/20 focus:border-forest-600 bg-slate-50/50"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:flex gap-2.5">
          <select
            value={filters.category}
            onChange={(e) => onChange('category', e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white text-slate-700 focus:outline-none focus:border-forest-600"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => onChange('status', e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white text-slate-700 focus:outline-none focus:border-forest-600"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={filters.area || ''}
            onChange={(e) => onChange('area', e.target.value)}
            placeholder="Filter area..."
            aria-label="Filter by area"
            className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white text-slate-700 focus:outline-none focus:border-forest-600 lg:w-36"
          />

          <select
            value={filters.sort || 'newest'}
            onChange={(e) => onChange('sort', e.target.value)}
            aria-label="Sort complaints"
            className="px-3 py-2.5 rounded-lg border border-slate-200 text-sm bg-white text-slate-700 focus:outline-none focus:border-forest-600"
          >
            <option value="newest">Newest First</option>
            <option value="upvotes">Most Upvoted</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {(showDepartment || hasActiveFilters) && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Refine results by location, category, or workflow stage</span>
            </div>
            {showDepartment && (
              <select
                value={filters.department || ''}
                onChange={(e) => onChange('department', e.target.value)}
                aria-label="Filter by department"
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-700 focus:outline-none focus:border-forest-600"
              >
                <option value="">All Departments</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            )}
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-700 hover:text-forest-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
