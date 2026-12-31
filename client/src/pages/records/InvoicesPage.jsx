import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  IndianRupee,
  Receipt,
  RotateCcw,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent } from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import ModalDialog from '../../components/ui/ModalDialog';
import KpiCard from '../../components/charts/KpiCard';
import { recordsService } from '../../services/records.service';
import { analyticsService } from '../../services/analytics.service';
import { INVOICE_STATUS_OPTIONS } from '../../features/analytics/chartOptions';
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from '../../utils/formatters';

const STATUS_BADGE = {
  paid: 'success',
  pending: 'warning',
  refunded: 'danger',
  cancelled: 'default',
};

const PROGRAM_OPTIONS = [
  { value: 'Full Stack Web', label: 'Full Stack Web' },
  { value: 'Data Science & AI', label: 'Data Science & AI' },
  { value: 'Cloud & DevOps', label: 'Cloud & DevOps' },
  { value: 'Product Management', label: 'Product Management' },
  { value: 'UI/UX Design', label: 'UI/UX Design' },
];

export default function InvoicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [exporting, setExporting] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null);

  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const program = searchParams.get('program') || '';
  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const updateFilterParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const setSearch = (v) => updateFilterParam('search', v);
  const setStatus = (v) => updateFilterParam('status', v);
  const setProgram = (v) => updateFilterParam('program', v);
  const setStartDate = (v) => updateFilterParam('startDate', v);
  const setEndDate = (v) => updateFilterParam('endDate', v);
  const setPage = (updater) => {
    const nextPage = typeof updater === 'function' ? updater(page) : updater;
    updateFilterParam('page', nextPage > 1 ? String(nextPage) : '');
  };
  const clearAllFilters = () => setSearchParams({}, { replace: true });

  const filterParams = {
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(status ? { status } : {}),
    ...(program ? { program } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  };

  const hasFilters = Boolean(search || status || program || startDate || endDate);

  const params = {
    page,
    limit: 20,
    ...filterParams,
  };

  const invoicesQ = useQuery({
    queryKey: ['invoices', params],
    queryFn: () => recordsService.getInvoices(params),
    placeholderData: (prev) => prev,
  });

  const detailQ = useQuery({
    queryKey: ['invoices', 'detail', selectedInvoiceId],
    queryFn: () => recordsService.getInvoiceById(selectedInvoiceId),
    enabled: Boolean(selectedInvoiceId),
  });

  const analyticsFilter = {
    ...(status ? { status } : {}),
    ...(program ? { program } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  };

  const netRevenueQ = useQuery({
    queryKey: ['analytics', 'invoices-page-net', analyticsFilter],
    queryFn: () =>
      analyticsService.query({
        dataSource: 'invoices',
        chartType: 'kpi',
        metric: 'total_revenue',
        filters: analyticsFilter,
      }),
    placeholderData: (prev) => prev,
  });

  const refundsQ = useQuery({
    queryKey: ['analytics', 'invoices-page-refunds', analyticsFilter],
    queryFn: () =>
      analyticsService.query({
        dataSource: 'invoices',
        chartType: 'kpi',
        metric: 'refund_totals',
        filters: analyticsFilter,
      }),
    placeholderData: (prev) => prev,
  });

  const items = invoicesQ.data?.data?.items || [];
  const pagination = invoicesQ.data?.data?.pagination || {
    page: 1,
    totalPages: 1,
    total: 0,
  };
  const netRevenue = netRevenueQ.data?.data?.total ?? 0;
  const totalRefunds = refundsQ.data?.data?.total ?? 0;

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Invoice records and payment/refund transactions. Click a row to view transaction history."
        actions={
          pagination.total > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  await recordsService.exportInvoicesCsv(filterParams);
                } finally {
                  setExporting(false);
                }
              }}
            >
              <Download className="w-3.5 h-3.5" />
              {exporting ? 'Exporting...' : 'Export Filtered CSV'}
            </Button>
          ) : null
        }
      />

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <Input
              id="invoices-search"
              label="Search"
              placeholder="Lead phone, name, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              id="invoices-status"
              label="Status"
              placeholder="All statuses"
              options={INVOICE_STATUS_OPTIONS}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
            <Select
              id="invoices-program"
              label="Program"
              placeholder="All programs"
              options={PROGRAM_OPTIONS}
              value={program}
              onChange={(e) => setProgram(e.target.value)}
            />
            <Input
              id="invoices-start"
              label="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              id="invoices-end"
              label="End Date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          {hasFilters && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Clear all filters
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <KpiCard
          title="Matching Invoices"
          value={formatNumber(pagination.total)}
          subtitle={status ? `Filtered by ${status}` : 'All permitted invoices'}
          icon={Receipt}
          accent="sky"
          isLoading={invoicesQ.isLoading}
          isError={invoicesQ.isError}
        />
        <KpiCard
          title="Net Revenue"
          value={formatCompactCurrency(netRevenue)}
          subtitle={`Exact: ${formatCurrency(netRevenue)}`}
          icon={IndianRupee}
          accent="teal"
          isLoading={netRevenueQ.isLoading}
          isError={netRevenueQ.isError}
        />
        <KpiCard
          title="Total Refunded"
          value={formatCompactCurrency(totalRefunds)}
          subtitle={`Exact: ${formatCurrency(totalRefunds)}`}
          icon={RotateCcw}
          accent="amber"
          isLoading={refundsQ.isLoading}
          isError={refundsQ.isError}
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {invoicesQ.isLoading ? (
            <div className="flex justify-center py-16">
              <Spinner size="lg" />
            </div>
          ) : invoicesQ.isError ? (
            <p className="p-6 text-sm text-rose-600">
              {invoicesQ.error?.message || 'Failed to load invoices'}
            </p>
          ) : items.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title="No invoices found"
              description="Try clearing your search or status filter."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-medium">Lead Name</th>
                      <th className="px-4 py-3 font-medium">Lead Phone</th>
                      <th className="px-4 py-3 font-medium">Email</th>
                      <th className="px-4 py-3 font-medium">Program</th>
                      <th className="px-4 py-3 font-medium">Counsellor</th>
                      <th className="px-4 py-3 font-medium">Amount</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Paid At</th>
                      <th className="px-4 py-3 font-medium">Refunded At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((inv) => (
                      <tr
                        key={inv._id}
                        onClick={() => setSelectedInvoiceId(inv._id)}
                        className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                          {inv.leadId?.studentName || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-800 whitespace-nowrap">
                          {inv.leadId?.normalizedPhone || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate" title={inv.leadId?.email || ''}>
                          {inv.leadId?.email || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {inv.leadId?.program || 'Unknown'}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {inv.counsellorId?.name || '—'}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {formatCurrency(inv.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={STATUS_BADGE[inv.status] || 'default'}
                            className="capitalize"
                          >
                            {inv.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {inv.paidAt
                            ? new Date(inv.paidAt).toLocaleDateString()
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {inv.refundedAt
                            ? new Date(inv.refundedAt).toLocaleDateString()
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Page {pagination.page} of {pagination.totalPages} (
                  {formatNumber(pagination.total)} total invoices)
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
            </>
          )}
        </CardContent>
      </Card>

      <ModalDialog
        isOpen={Boolean(selectedInvoiceId)}
        onClose={() => setSelectedInvoiceId(null)}
        title="Invoice & Transaction Ledger"
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          {detailQ.isLoading ? (
            <div className="flex justify-center py-8">
              <Spinner size="md" />
            </div>
          ) : detailQ.data?.data ? (
            <>
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-500">Amount:</span>{' '}
                  <strong>
                    {formatCurrency(detailQ.data.data.invoice.amount)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Status:</span>{' '}
                  <Badge
                    variant={
                      STATUS_BADGE[detailQ.data.data.invoice.status] || 'default'
                    }
                    className="capitalize"
                  >
                    {detailQ.data.data.invoice.status}
                  </Badge>
                </div>
                <div>
                  <span className="text-slate-500">Lead Name:</span>{' '}
                  <strong>
                    {detailQ.data.data.invoice.leadId?.studentName || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Email:</span>{' '}
                  <strong className="break-all">
                    {detailQ.data.data.invoice.leadId?.email || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Lead Phone:</span>{' '}
                  <strong className="font-mono">
                    {detailQ.data.data.invoice.leadId?.normalizedPhone || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Counsellor:</span>{' '}
                  <strong>
                    {detailQ.data.data.invoice.counsellorId?.name || '—'}
                  </strong>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2">
                  Transactions ({detailQ.data.data.transactions.length})
                </h4>
                {detailQ.data.data.transactions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No payment or refund transactions recorded.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detailQ.data.data.transactions.map((tx) => (
                      <div
                        key={tx._id}
                        className="p-3 rounded-lg border border-slate-200 text-xs flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={tx.type === 'refund' ? 'danger' : 'success'}
                            className="capitalize"
                          >
                            {tx.type}
                          </Badge>
                          <span className="font-semibold text-slate-900">
                            {tx.type === 'refund' ? '-' : '+'}
                            {formatCurrency(tx.amount)}
                          </span>
                        </div>
                        <span className="text-slate-400">
                          {new Date(tx.occurredAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </ModalDialog>
    </div>
  );
}
