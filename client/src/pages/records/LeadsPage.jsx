import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Download, UserCheck } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import { Card, CardContent } from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import ModalDialog from '../../components/ui/ModalDialog';
import { recordsService } from '../../services/records.service';
import { LEAD_STATUS_OPTIONS } from '../../features/analytics/chartOptions';
import { formatCurrency, formatNumber } from '../../utils/formatters';

const STATUS_BADGE = {
  new: 'info',
  open: 'warning',
  admitted: 'success',
  lost: 'danger',
};

const SOURCE_OPTIONS = [
  { value: 'Google Ads', label: 'Google Ads' },
  { value: 'Meta Ads', label: 'Meta Ads' },
  { value: 'Organic Search', label: 'Organic Search' },
  { value: 'Referral', label: 'Referral' },
  { value: 'Webinar', label: 'Webinar' },
  { value: 'Walk-in', label: 'Walk-in' },
];

const PROGRAM_OPTIONS = [
  { value: 'Full Stack Web', label: 'Full Stack Web' },
  { value: 'Data Science & AI', label: 'Data Science & AI' },
  { value: 'Cloud & DevOps', label: 'Cloud & DevOps' },
  { value: 'Product Management', label: 'Product Management' },
  { value: 'UI/UX Design', label: 'UI/UX Design' },
];

export default function LeadsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [exporting, setExporting] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState(null);

  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const source = searchParams.get('source') || '';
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
  const setSource = (v) => updateFilterParam('source', v);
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
    ...(source ? { source } : {}),
    ...(program ? { program } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {}),
  };

  const hasFilters = Boolean(
    search || status || source || program || startDate || endDate
  );

  const params = {
    page,
    limit: 20,
    ...filterParams,
  };

  const leadsQ = useQuery({
    queryKey: ['leads', params],
    queryFn: () => recordsService.getLeads(params),
    placeholderData: (prev) => prev,
  });

  const detailQ = useQuery({
    queryKey: ['leads', 'detail', selectedLeadId],
    queryFn: () => recordsService.getLeadById(selectedLeadId),
    enabled: Boolean(selectedLeadId),
  });

  const items = leadsQ.data?.data?.items || [];
  const pagination = leadsQ.data?.data?.pagination || {
    page: 1,
    totalPages: 1,
    total: 0,
  };

  return (
    <div>
      <PageHeader
        title="Leads"
        description="Canonical student leads scoped to your role and team. Click a row to view enquiry history."
        actions={
          pagination.total > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  await recordsService.exportLeadsCsv(filterParams);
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div className="lg:col-span-2">
              <Input
                id="leads-search"
                label="Search"
                placeholder="Phone, name, or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              id="leads-status"
              label="Status"
              placeholder="All statuses"
              options={LEAD_STATUS_OPTIONS}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            />
            <Select
              id="leads-source"
              label="Source"
              placeholder="All sources"
              options={SOURCE_OPTIONS}
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
            <Select
              id="leads-program"
              label="Program"
              placeholder="All programs"
              options={PROGRAM_OPTIONS}
              value={program}
              onChange={(e) => setProgram(e.target.value)}
            />
            <Input
              id="leads-start"
              label="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="w-full sm:w-48">
              <Input
                id="leads-end"
                label="End Date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Clear all filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {leadsQ.isLoading ? (
            <div className="flex justify-center py-16">
              <Spinner size="lg" />
            </div>
          ) : leadsQ.isError ? (
            <p className="p-6 text-sm text-rose-600">
              {leadsQ.error?.message || 'Failed to load leads'}
            </p>
          ) : items.length === 0 ? (
            <EmptyState
              icon={UserCheck}
              title="No leads found"
              description="Try clearing your search or status filter."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 font-medium">Phone</th>
                      <th className="px-4 py-3 font-medium">Student</th>
                      <th className="px-4 py-3 font-medium">Email</th>
                      <th className="px-4 py-3 font-medium">Counsellor</th>
                      <th className="px-4 py-3 font-medium">Source</th>
                      <th className="px-4 py-3 font-medium">Program</th>
                      <th className="px-4 py-3 font-medium">Expected Value</th>
                      <th className="px-4 py-3 font-medium">Last Enquiry</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((lead) => (
                      <tr
                        key={lead._id}
                        onClick={() => setSelectedLeadId(lead._id)}
                        className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3 font-mono text-slate-800">
                          {lead.normalizedPhone}
                        </td>
                        <td className="px-4 py-3 text-slate-900 font-medium">
                          {lead.studentName || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {lead.email || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {lead.ownerId?.name || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {lead.source || 'Unknown'}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {lead.program || 'Unknown'}
                        </td>
                        <td className="px-4 py-3 text-slate-900">
                          {formatCurrency(lead.expectedValue)}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {lead.lastEnquiryAt
                            ? new Date(lead.lastEnquiryAt).toLocaleDateString()
                            : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={STATUS_BADGE[lead.status] || 'default'}
                            className="capitalize"
                          >
                            {lead.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Page {pagination.page} of {pagination.totalPages} (
                  {formatNumber(pagination.total)} total leads)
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
        isOpen={Boolean(selectedLeadId)}
        onClose={() => setSelectedLeadId(null)}
        title="Lead & Enquiry History"
        maxWidthClass="max-w-2xl"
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
                  <span className="text-slate-500">Phone:</span>{' '}
                  <strong className="font-mono">
                    {detailQ.data.data.lead.normalizedPhone}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Student:</span>{' '}
                  <strong>{detailQ.data.data.lead.studentName || '—'}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Email:</span>{' '}
                  <strong>{detailQ.data.data.lead.email || '—'}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Owner:</span>{' '}
                  <strong>{detailQ.data.data.lead.ownerId?.name || '—'}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Board Team:</span>{' '}
                  <strong>
                    {detailQ.data.data.lead.boardTeamId?.name || '—'}
                  </strong>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2">
                  Enquiry Events ({detailQ.data.data.enquiryEvents.length})
                </h4>
                <div className="space-y-2">
                  {detailQ.data.data.enquiryEvents.map((ev) => (
                    <div
                      key={ev._id}
                      className="p-3 rounded-lg border border-slate-200 text-xs flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {ev.program || 'Unknown Program'} ·{' '}
                          {ev.source || 'Unknown Source'}
                        </p>
                        <p className="text-slate-500">
                          Counsellor: {ev.counsellorId?.name || '—'} ·{' '}
                          {ev.location || 'Unknown Location'}
                        </p>
                      </div>
                      <span className="text-slate-400 shrink-0">
                        {new Date(ev.occurredAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </ModalDialog>
    </div>
  );
}
