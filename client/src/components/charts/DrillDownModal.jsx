import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ChevronLeft, ChevronRight, Download, Table2 } from 'lucide-react';
import { analyticsService } from '../../services/analytics.service';
import { getMetricValueType } from '../../features/analytics/chartOptions';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { exportToCsv } from '../../utils/exportCsv';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Spinner from '../ui/Spinner';
import ModalDialog from '../ui/ModalDialog';
import ChartRenderer from './ChartRenderer';

const DEFAULT_SECONDARY_DIM = {
  counsellor: 'source',
  source: 'program',
  program: 'status',
  status: 'source',
  location: 'program',
  businessMonth: 'source',
  businessDate: 'source',
};

const runScopedTransition = (scopeEl, updateFn) => {
  const supportsScopedTransition =
    scopeEl && 'startViewTransition' in Element.prototype;
  if (!supportsScopedTransition) {
    updateFn();
    return;
  }
  const transition = scopeEl.startViewTransition(() => {
    flushSync(() => {
      updateFn();
    });
  });
  transition.ready.catch(() => {});
};

export default function DrillDownModal({ isOpen, onClose, config }) {
  const [selections, setSelections] = useState([]);
  const [mode, setMode] = useState('breakdown');
  const [page, setPage] = useState(1);
  const scopeRef = useRef(null);

  useEffect(() => {
    if (isOpen && config) {
      setSelections([
        {
          dimension: config.dimension,
          value: String(config.clickedKey),
          label: config.clickedLabel,
        },
      ]);
      const hasSecondary = Boolean(
        config.secondaryDimension !== undefined
          ? config.secondaryDimension
          : DEFAULT_SECONDARY_DIM[config.dimension]
      );
      setMode(hasSecondary ? 'breakdown' : 'records');
      setPage(1);
    }
  }, [isOpen, config]);

  const targetDimension =
    config?.secondaryDimension !== undefined
      ? config.secondaryDimension
      : DEFAULT_SECONDARY_DIM[config?.dimension] || 'source';

  const payload =
    isOpen && config && selections.length > 0
      ? {
          dataSource: config.dataSource,
          metric: config.metric,
          filters: config.filters || {},
          selections: selections.map(({ dimension, value }) => ({
            dimension,
            value,
          })),
          mode,
          targetDimension: mode === 'breakdown' ? targetDimension : null,
          page,
          limit: 15,
        }
      : null;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['analytics', 'drilldown', payload],
    queryFn: () => analyticsService.drilldown(payload),
    enabled: Boolean(payload),
  });

  const valueType = config
    ? getMetricValueType(config.dataSource, config.metric)
    : 'number';

  const handleBreakdownClick = (item) => {
    runScopedTransition(scopeRef.current, () => {
      setSelections((prev) => [
        ...prev,
        {
          dimension: targetDimension,
          value: String(item.key ?? item.label),
          label: item.label,
        },
      ]);
      setMode('records');
      setPage(1);
    });
  };

  const handleBack = () => {
    if (mode === 'records' && selections.length > 1) {
      runScopedTransition(scopeRef.current, () => {
        setSelections((prev) => prev.slice(0, -1));
        setMode('breakdown');
        setPage(1);
      });
      return;
    }
    if (mode === 'records' && selections.length === 1 && targetDimension) {
      runScopedTransition(scopeRef.current, () => {
        setMode('breakdown');
        setPage(1);
      });
      return;
    }
    onClose();
  };

  const result = data?.data;
  const items = result?.items || [];
  const pagination = result?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <ModalDialog
      isOpen={Boolean(isOpen && config)}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      title={config?.title || 'Drill-Down'}
      headerLeft={
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="ghost" size="sm" onClick={handleBack}>
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          {selections.map((s, idx) => (
            <span
              key={`${s.dimension}-${idx}`}
              className="text-xs text-slate-500 flex items-center gap-1"
            >
              <span>/</span>
              <Badge variant="info">{s.label}</Badge>
            </span>
          ))}
        </div>
      }
    >
      <div ref={scopeRef}>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-64 gap-2">
            <Spinner size="md" />
            <span className="text-xs text-slate-400">
              Loading drill-down data...
            </span>
          </div>
        ) : isError ? (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {error?.message || 'Failed to load drill-down data.'}
          </div>
        ) : mode === 'breakdown' ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Breakdown by {targetDimension}
                </p>
                <p className="text-xs text-slate-500">
                  Click any bar to inspect underlying {config?.dataSource} records.
                  Total:{' '}
                  {valueType === 'currency'
                    ? formatCurrency(result?.total ?? 0)
                    : formatNumber(result?.total ?? 0)}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  runScopedTransition(scopeRef.current, () => {
                    setMode('records');
                    setPage(1);
                  });
                }}
              >
                <Table2 className="w-3.5 h-3.5" />
                View All Records
              </Button>
            </div>

            <div className="h-72">
              <ChartRenderer
                chartType="bar"
                series={result?.series || []}
                total={result?.total ?? 0}
                valueType={valueType}
                onItemClick={handleBreakdownClick}
              />
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-medium text-slate-500">
                Showing {items.length} of {formatNumber(pagination.total)}{' '}
                matching {config?.dataSource}
              </p>
              {items.length > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const cols =
                      config?.dataSource === 'leads'
                        ? [
                            { label: 'Phone', accessor: (r) => r.normalizedPhone },
                            { label: 'Student', accessor: (r) => r.studentName || '' },
                            { label: 'Email', accessor: (r) => r.email || '' },
                            { label: 'Counsellor', accessor: (r) => r.ownerId?.name || '' },
                            { label: 'Source', accessor: (r) => r.source || 'Unknown' },
                            { label: 'Program', accessor: (r) => r.program || 'Unknown' },
                            { label: 'Status', accessor: (r) => r.status },
                          ]
                        : [
                            { label: 'Lead Phone', accessor: (r) => r.leadId?.normalizedPhone || '' },
                            { label: 'Counsellor', accessor: (r) => r.counsellorId?.name || '' },
                            { label: 'Program', accessor: (r) => r.leadId?.program || 'Unknown' },
                            { label: 'Amount', accessor: (r) => r.amount },
                            { label: 'Status', accessor: (r) => r.status },
                          ];
                    exportToCsv(
                      `drilldown-${config?.dataSource}-page-${pagination.page}.csv`,
                      cols,
                      items
                    );
                  }}
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </Button>
              )}
            </div>

            {items.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">
                No matching records found for your permission scope.
              </p>
            ) : config?.dataSource === 'leads' ? (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Phone</th>
                      <th className="px-3 py-2.5 font-medium">Student</th>
                      <th className="px-3 py-2.5 font-medium">Email</th>
                      <th className="px-3 py-2.5 font-medium">Counsellor</th>
                      <th className="px-3 py-2.5 font-medium">Source</th>
                      <th className="px-3 py-2.5 font-medium">Program</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((row) => (
                      <tr key={row._id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 font-mono text-slate-700">
                          {row.normalizedPhone}
                        </td>
                        <td className="px-3 py-2 text-slate-900">
                          {row.studentName || '—'}
                        </td>
                        <td className="px-3 py-2 text-slate-600">
                          {row.email || '—'}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {row.ownerId?.name || '—'}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {row.source || 'Unknown'}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {row.program || 'Unknown'}
                        </td>
                        <td className="px-3 py-2">
                          <Badge className="capitalize">{row.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Lead Phone</th>
                      <th className="px-3 py-2.5 font-medium">Counsellor</th>
                      <th className="px-3 py-2.5 font-medium">Program</th>
                      <th className="px-3 py-2.5 font-medium">Amount</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((row) => (
                      <tr key={row._id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2 font-mono text-slate-700">
                          {row.leadId?.normalizedPhone || '—'}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {row.counsellorId?.name || '—'}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {row.leadId?.program || 'Unknown'}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {formatCurrency(row.amount)}
                        </td>
                        <td className="px-3 py-2">
                          <Badge className="capitalize">{row.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between mt-4">
                <span className="text-xs text-slate-500">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
