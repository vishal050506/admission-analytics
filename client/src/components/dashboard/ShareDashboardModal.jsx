import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Share2 } from 'lucide-react';
import { dashboardService } from '../../services/dashboard.service';
import { teamService } from '../../services/team.service';
import { useAuthStore } from '../../stores/useAuthStore';
import Button from '../ui/Button';
import Select from '../ui/Select';
import ModalDialog from '../ui/ModalDialog';

export default function ShareDashboardModal({ isOpen, onClose, dashboard }) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [visibility, setVisibility] = useState('private');
  const [selectedTeams, setSelectedTeams] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && dashboard) {
      setVisibility(dashboard.visibility || 'private');
      setSelectedTeams(
        (dashboard.sharedWithTeams || []).map((t) =>
          typeof t === 'string' ? t : t._id
        )
      );
      setError('');
    }
  }, [isOpen, dashboard]);

  const teamsQ = useQuery({
    queryKey: ['teams'],
    queryFn: teamService.getTeams,
    enabled: isOpen && user?.role !== 'counsellor',
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      dashboardService.update(dashboard._id, {
        visibility,
        sharedWithTeams:
          visibility === 'team'
            ? user?.role === 'admin'
              ? selectedTeams
              : user?.currentTeamId
                ? [user.currentTeamId]
                : []
            : [],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
      queryClient.invalidateQueries({ queryKey: ['dashboards', dashboard._id] });
      onClose();
    },
    onError: (err) => {
      setError(err.message || 'Failed to update sharing settings');
    },
  });

  const canShareWithTeams = user?.role === 'admin' || user?.role === 'manager';
  const teams = teamsQ.data?.data?.teams || [];

  const toggleTeam = (teamId) => {
    setSelectedTeams((prev) =>
      prev.includes(teamId)
        ? prev.filter((id) => id !== teamId)
        : [...prev, teamId]
    );
  };

  return (
    <ModalDialog
      isOpen={Boolean(isOpen && dashboard)}
      onClose={onClose}
      maxWidthClass="max-w-md"
      title="Dashboard Sharing"
      headerLeft={<Share2 className="w-4 h-4 text-indigo-600" />}
    >
      <div className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {!canShareWithTeams ? (
          <p className="text-xs text-slate-600">
            Counsellor dashboards are private. Only you and administrators can
            view this dashboard.
          </p>
        ) : (
          <>
            <Select
              id="share-visibility"
              label="Visibility"
              placeholder={null}
              options={[
                { value: 'private', label: 'Private (Only Owner)' },
                { value: 'team', label: 'Team Shared' },
              ]}
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
            />

            {visibility === 'team' && user?.role === 'admin' && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-700">
                  Select Teams
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-2.5">
                  {teams.map((t) => (
                    <label
                      key={t._id}
                      className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedTeams.includes(t._id)}
                        onChange={() => toggleTeam(t._id)}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <span>{t.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {visibility === 'team' && user?.role === 'manager' && (
              <p className="text-xs text-slate-500">
                This dashboard will be shared with your assigned team. Viewers
                will still only see records permitted by their own role.
              </p>
            )}
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          {canShareWithTeams && (
            <Button
              size="sm"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? 'Saving...' : 'Save Sharing'}
            </Button>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
