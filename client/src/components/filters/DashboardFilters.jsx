import { Calendar, RotateCcw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../stores/useAuthStore';
import { userService } from '../../services/user.service';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import { Card, CardContent } from '../ui/Card';

const toIsoDate = (date) => date.toISOString().slice(0, 10);

const DATE_PRESETS = [
  { label: 'Last 7 Days', days: 7 },
  { label: 'Last 30 Days', days: 30 },
  { label: 'Last 90 Days', days: 90 },
  { label: 'Last 12 Months', days: 365 },
];

export default function DashboardFilters({ filters, onChange, onReset }) {
  const { user } = useAuthStore();
  const canFilterOwner = user?.role === 'admin' || user?.role === 'manager';

  const { data: usersRes } = useQuery({
    queryKey: ['users', 'scoped'],
    queryFn: userService.getUsers,
    enabled: canFilterOwner,
    staleTime: 5 * 60 * 1000,
  });

  const ownerOptions = (usersRes?.data?.users || [])
    .filter((u) => u.role === 'counsellor' || u.role === 'manager')
    .map((u) => ({
      value: u._id,
      label: `${u.name} (${u.role})`,
    }));

  const hasActiveFilters = Boolean(
    filters.startDate || filters.endDate || filters.ownerId
  );

  const todayStr = toIsoDate(new Date());

  const applyPreset = (days) => {
    const start = new Date();
    start.setDate(start.getDate() - days);
    onChange({
      ...filters,
      startDate: toIsoDate(start),
      endDate: todayStr,
    });
  };

  const isPresetActive = (days) => {
    if (!filters.startDate || filters.endDate !== todayStr) return false;
    const start = new Date();
    start.setDate(start.getDate() - days);
    return filters.startDate === toIsoDate(start);
  };

  return (
    <Card className="mb-6">
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 mr-1">
            <Calendar className="w-3.5 h-3.5 text-sky-600" />
            Quick Range:
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100/80 p-1 rounded-lg border border-slate-200/70">
            {DATE_PRESETS.map((preset) => {
              const active = isPresetActive(preset.days);
              return (
                <button
                  key={preset.days}
                  type="button"
                  onClick={() => applyPreset(preset.days)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    active
                      ? 'bg-white text-sky-700 shadow-2xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
          {(filters.startDate || filters.endDate) && (
            <button
              type="button"
              onClick={() =>
                onChange({ ...filters, startDate: '', endDate: '' })
              }
              className="px-2.5 py-1 rounded-md text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              All Time
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <Input
            id="filter-start-date"
            label="Start Date"
            type="date"
            value={filters.startDate}
            onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
          />

          <Input
            id="filter-end-date"
            label="End Date"
            type="date"
            value={filters.endDate}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
          />

          {canFilterOwner ? (
            <Select
              id="filter-owner"
              label="Counsellor"
              placeholder="All permitted counsellors"
              options={ownerOptions}
              value={filters.ownerId}
              onChange={(e) => onChange({ ...filters, ownerId: e.target.value })}
            />
          ) : (
            <div className="text-xs text-slate-500 py-2">
              Showing records assigned to{' '}
              <strong className="text-slate-700">{user?.name}</strong>
              {user?.teamName ? ` (${user.teamName})` : ''}
            </div>
          )}

          <div className="flex justify-start lg:justify-end">
            <Button
              variant="secondary"
              size="md"
              disabled={!hasActiveFilters}
              onClick={onReset}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
