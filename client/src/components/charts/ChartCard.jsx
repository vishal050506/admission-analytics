import { AlertCircle, BarChart3, RefreshCw } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../ui/Card';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import Spinner from '../ui/Spinner';

export default function ChartCard({
  title,
  subtitle,
  isLoading = false,
  isError = false,
  errorMessage,
  isEmpty = false,
  onRetry,
  headerAction,
  children,
  className = '',
}) {
  const isFullHeight = className.includes('h-full');

  return (
    <Card className={`flex flex-col ${className}`}>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div className="min-w-0">
          <CardTitle className="truncate">{title}</CardTitle>
          {subtitle && (
            <CardDescription className="truncate">{subtitle}</CardDescription>
          )}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </CardHeader>

      <CardContent className="flex-1 min-h-0 flex flex-col justify-center overflow-hidden p-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[160px] gap-2">
            <Spinner size="md" />
            <span className="text-xs text-slate-400">Loading chart...</span>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[160px] text-center px-4">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-2">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-slate-900">
              Unable to load chart
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              {errorMessage || 'An error occurred while fetching analytics.'}
            </p>
            {onRetry && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onRetry}
                className="mt-3"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry
              </Button>
            )}
          </div>
        ) : isEmpty ? (
          <EmptyState
            icon={BarChart3}
            title="No data for selected filters"
            description="Try adjusting the date range or owner filter."
          />
        ) : (
          <div className={`w-full ${isFullHeight ? 'h-full' : 'h-[260px]'}`}>
            {children}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
