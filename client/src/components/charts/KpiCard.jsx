import { AlertCircle } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';

export default function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  isLoading = false,
  isError = false,
  onClick,
}) {
  return (
    <Card
      className={
        onClick
          ? 'cursor-pointer transition-all hover:border-indigo-300 hover:shadow-sm'
          : ''
      }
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
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              {title}
            </p>
            {isLoading ? (
              <div className="h-8 w-24 bg-slate-100 rounded-md animate-pulse mt-2" />
            ) : isError ? (
              <div className="flex items-center gap-1.5 text-rose-600 text-xs mt-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Failed to load</span>
              </div>
            ) : (
              <p className="text-2xl font-semibold text-slate-900 mt-1.5 truncate">
                {value}
              </p>
            )}
            {subtitle && !isLoading && !isError && (
              <p className="text-xs text-slate-500 mt-1 truncate">{subtitle}</p>
            )}
          </div>
          {Icon && (
            <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-700 border border-sky-100 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
