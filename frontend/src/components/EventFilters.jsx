import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];

export default function EventFilters({
  filters,
  onChange,
  onSearch,
  onReset,
  loading,
}) {
  const handleField = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    onChange({ ...filters, [field]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-slate-900/80 backdrop-blur border border-slate-800 p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-200">
          <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
          <span>Search & Filter Events</span>
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={Boolean(filters.include_past)}
            onChange={handleField('include_past')}
            className="rounded border-slate-700 bg-slate-950 text-indigo-500 focus:ring-indigo-500"
          />
          Include past events
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Event Name
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.name}
              onChange={handleField('name')}
              placeholder="e.g. Summit, Tour..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Venue
          </label>
          <input
            type="text"
            value={filters.venue}
            onChange={handleField('venue')}
            placeholder="e.g. Stadium, Hall..."
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Category
          </label>
          <select
            value={filters.category}
            onChange={handleField('category')}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 capitalize"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat || 'all'} value={cat}>
                {cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : 'All Categories'}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Min Price ($)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={filters.min_price}
              onChange={handleField('min_price')}
              placeholder="0"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Max Price ($)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={filters.max_price}
              onChange={handleField('max_price')}
              placeholder="500"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            From Date
          </label>
          <input
            type="date"
            value={filters.start_date}
            onChange={handleField('start_date')}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            To Date
          </label>
          <input
            type="date"
            value={filters.end_date}
            onChange={handleField('end_date')}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="lg:col-span-2 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-sm font-medium transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold shadow-lg shadow-indigo-600/20 transition"
          >
            <Search className="w-3.5 h-3.5" />
            {loading ? 'Searching...' : 'Apply Filters'}
          </button>
        </div>
      </div>
    </form>
  );
}
