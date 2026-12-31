import { AlertCircle } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';

const LEFT_ACCENTS = {
  sky: 'border-l-sky-600',
  teal: 'border-l-teal-600',
  emerald: 'border-l-emerald-600',
  amber: 'border-l-amber-500',
};

export default function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'sky',
  isLoading = false,
  isError = false,
  onClick,
}) {
  const leftBorder = LEFT_ACCENTS[accent] || LEFT_ACCENTS.sky;

  return (
    <Card
      className={`border-l-4 ${leftBorder} shadow-xs ${
        onClick
          ? 'cursor-pointer transition-all duration-150 hover:shadow-md hover:border-slate-300'
          : ''
      }`}
    >
      <CardContent
        className="p-5"
        onClick={onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick ? 0 : undefined}
        onKeyDown={
          onClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide truncate">
            {title}
          </p>
          {Icon && (
            <span className="w-7 h-7 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              <Icon className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="h-8 w-24 bg-slate-100 rounded animate-pulse mt-2" />
        ) : isError ? (
          <div className="flex items-center gap-1.5 text-rose-600 text-xs mt-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Failed to load</span>
          </div>
        ) : (
          <p className="text-[28px] leading-tight font-bold tracking-tight text-slate-900 tabular-nums mt-2 truncate">
            {value}
          </p>
        )}

        {subtitle && !isLoading && !isError && (
          <p className="text-xs text-slate-500 mt-1.5 truncate">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}
