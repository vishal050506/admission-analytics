import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Users as UsersIcon } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import ModalDialog from '../../components/ui/ModalDialog';
import { userService } from '../../services/user.service';
import { teamService } from '../../services/team.service';
import { useAuthStore } from '../../stores/useAuthStore';

const ROLE_OPTIONS = [
  { value: 'counsellor', label: 'Counsellor' },
  { value: 'manager', label: 'Manager' },
  { value: 'admin', label: 'Admin' },
];

export default function UsersPage() {
  const { user: currentUser } = useAuthStore();
  const queryClient = useQueryClient();
  const isAdmin = currentUser?.role === 'admin';

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'counsellor',
    currentTeamId: '',
  });
  const [createError, setCreateError] = useState('');

  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    role: 'counsellor',
    currentTeamId: '',
    isActive: true,
  });
  const [editError, setEditError] = useState('');

  const usersQ = useQuery({
    queryKey: ['users', 'scoped'],
    queryFn: userService.getUsers,
  });

  const teamsQ = useQuery({
    queryKey: ['teams'],
    queryFn: teamService.getTeams,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      userService.createUser({
        ...createForm,
        currentTeamId: createForm.currentTeamId || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setCreateOpen(false);
      setCreateForm({
        name: '',
        email: '',
        password: '',
        role: 'counsellor',
        currentTeamId: '',
      });
      setCreateError('');
    },
    onError: (err) => setCreateError(err.message || 'Failed to create user'),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      userService.updateUser(editingUser._id, {
        role: editForm.role,
        currentTeamId: editForm.currentTeamId || null,
        isActive: editForm.isActive,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setEditingUser(null);
      setEditError('');
    },
    onError: (err) => setEditError(err.message || 'Failed to update user'),
  });

  const users = usersQ.data?.data?.users || [];
  const teams = teamsQ.data?.data?.teams || [];
  const teamNameById = new Map(teams.map((t) => [t._id, t.name]));
  const teamOptions = teams.map((t) => ({ value: t._id, label: t.name }));

  const openEdit = (u) => {
    setEditingUser(u);
    setEditForm({
      role: u.role,
      currentTeamId: u.currentTeamId || '',
      isActive: u.isActive !== false,
    });
    setEditError('');
  };

  return (
    <div>
      <PageHeader
        title="Users & Teams"
        description="Active team structure, role assignments, and historical team transfers."
        actions={
          isAdmin ? (
            <Button
              size="sm"
              onClick={() => {
                setCreateError('');
                setCreateOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              Add User
            </Button>
          ) : null
        }
      />

      {teams.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {teams.map((team) => (
            <Card key={team._id}>
              <CardHeader>
                <CardTitle>{team.name}</CardTitle>
                <CardDescription>
                  Manager: {team.managerId?.name || 'Unassigned'}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-3 text-xs text-slate-500">
                {team.description || 'Admissions team'}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          {usersQ.isLoading ? (
            <div className="flex justify-center py-16">
              <Spinner size="lg" />
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={UsersIcon}
              title="No users found"
              description="No users within your permission scope."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Current Team</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    {isAdmin && (
                      <th className="px-4 py-3 font-medium text-right">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {u.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            u.role === 'admin'
                              ? 'danger'
                              : u.role === 'manager'
                                ? 'info'
                                : 'default'
                          }
                          className="capitalize"
                        >
                          {u.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {u.currentTeamId
                          ? teamNameById.get(u.currentTeamId) || u.currentTeamId
                          : 'All Teams'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.isActive !== false ? 'success' : 'default'}>
                          {u.isActive !== false ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(u)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Manage
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create User Modal */}
      <ModalDialog
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add New User"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setCreateError('');
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          {createError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {createError}
            </div>
          )}

          <Input
            id="create-user-name"
            label="Full Name"
            value={createForm.name}
            onChange={(e) =>
              setCreateForm({ ...createForm, name: e.target.value })
            }
            required
          />
          <Input
            id="create-user-email"
            label="Email"
            type="email"
            value={createForm.email}
            onChange={(e) =>
              setCreateForm({ ...createForm, email: e.target.value })
            }
            required
          />
          <Input
            id="create-user-password"
            label="Temporary Password (min 8 chars)"
            type="password"
            minLength={8}
            value={createForm.password}
            onChange={(e) =>
              setCreateForm({ ...createForm, password: e.target.value })
            }
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              id="create-user-role"
              label="Role"
              placeholder={null}
              options={ROLE_OPTIONS}
              value={createForm.role}
              onChange={(e) =>
                setCreateForm({ ...createForm, role: e.target.value })
              }
            />
            <Select
              id="create-user-team"
              label="Assign Team"
              placeholder="No team (Admin)"
              options={teamOptions}
              value={createForm.currentTeamId}
              onChange={(e) =>
                setCreateForm({ ...createForm, currentTeamId: e.target.value })
              }
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Edit User Modal */}
      <ModalDialog
        isOpen={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={`Manage ${editingUser?.name || 'User'}`}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setEditError('');
            updateMutation.mutate();
          }}
          className="space-y-4"
        >
          {editError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {editError}
            </div>
          )}

          <Select
            id="edit-user-role"
            label="Role"
            placeholder={null}
            options={ROLE_OPTIONS}
            value={editForm.role}
            onChange={(e) =>
              setEditForm({ ...editForm, role: e.target.value })
            }
          />

          <Select
            id="edit-user-team"
            label="Current Team"
            placeholder="No team (All Teams)"
            options={teamOptions}
            value={editForm.currentTeamId}
            onChange={(e) =>
              setEditForm({ ...editForm, currentTeamId: e.target.value })
            }
          />

          <p className="text-xs text-slate-500">
            Changing a counsellor&apos;s team records a historical{' '}
            <code>TeamMembership</code>, moves open leads to the new team&apos;s
            board, and keeps admitted/lost leads on the previous team&apos;s
            board.
          </p>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={editForm.isActive}
              onChange={(e) =>
                setEditForm({ ...editForm, isActive: e.target.checked })
              }
              className="rounded border-slate-300 text-indigo-600"
            />
            Account is active (uncheck to deactivate login)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditingUser(null)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
