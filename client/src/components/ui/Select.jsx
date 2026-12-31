import { ChevronDown } from 'lucide-react';

export default function Select({
  label,
  id,
  options = [],
  placeholder = 'All',
  className = '',
  ...props
}) {
  return (
    <div className="space-y-1.5 min-w-0">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-slate-700"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          className={`w-full min-w-0 appearance-none px-3.5 py-2.5 pr-9 text-sm bg-slate-50/60 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-slate-900 shadow-2xs transition-all duration-150 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
          {...props}
        >
          {placeholder !== null && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
      </div>
    </div>
  );
}
