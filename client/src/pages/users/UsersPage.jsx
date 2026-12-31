import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Pencil, Plus, Search, Users as UsersIcon } from 'lucide-react';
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

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

export default function UsersPage() {
  const { user: currentUser } = useAuthStore();
  const queryClient = useQueryClient();
  const isAdmin = currentUser?.role === 'admin';

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [teamFilter, setTeamFilter] = useState('');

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
  const teamNameById = useMemo(
    () => new Map(teams.map((t) => [t._id, t.name])),
    [teams]
  );
  const teamOptions = teams.map((t) => ({ value: t._id, label: t.name }));

  const memberCountByTeam = useMemo(() => {
    const counts = new Map();
    for (const u of users) {
      if (u.currentTeamId && u.isActive !== false) {
        counts.set(u.currentTeamId, (counts.get(u.currentTeamId) || 0) + 1);
      }
    }
    return counts;
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (teamFilter && u.currentTeamId !== teamFilter) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, search, roleFilter, teamFilter]);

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
          {teams.map((team) => {
            const isSelected = teamFilter === team._id;
            const memberCount = memberCountByTeam.get(team._id) || 0;
            return (
              <Card
                key={team._id}
                className={`cursor-pointer transition-all ${
                  isSelected
                    ? 'border-indigo-500 ring-2 ring-indigo-500/15'
                    : 'hover:border-slate-300'
                }`}
              >
                <div
                  onClick={() =>
                    setTeamFilter((prev) => (prev === team._id ? '' : team._id))
                  }
                >
                  <CardHeader className="flex flex-row items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span className="truncate">{team.name}</span>
                      </CardTitle>
                      <CardDescription>
                        Manager: {team.managerId?.name || 'Unassigned'}
                      </CardDescription>
                    </div>
                    <Badge variant={isSelected ? 'info' : 'default'}>
                      {memberCount} members
                    </Badge>
                  </CardHeader>
                  <CardContent className="pt-3 text-xs text-slate-500">
                    {team.description || 'Admissions team'}
                  </CardContent>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Search & Role Filter Bar */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="sm:col-span-2 relative">
              <Input
                id="users-search"
                label="Search Users"
                placeholder="Filter by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              id="users-role-filter"
              label="Filter by Role"
              placeholder="All roles"
              options={ROLE_OPTIONS}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            />
          </div>
          {(teamFilter || roleFilter || search) && (
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing {filteredUsers.length} of {users.length} users
                {teamFilter ? ` in ${teamNameById.get(teamFilter)}` : ''}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setRoleFilter('');
                  setTeamFilter('');
                }}
                className="text-indigo-600 hover:text-indigo-700 font-medium"
              >
                Clear filters
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {usersQ.isLoading ? (
            <div className="flex justify-center py-16">
              <Spinner size="lg" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <EmptyState
              icon={UsersIcon}
              title="No users found"
              description="Try clearing your search, role, or team filter."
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
                  {filteredUsers.map((u) => (
                    <tr key={u._id} className="hover:bg-slate-50/90 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center text-[11px] font-semibold shrink-0">
                            {getInitials(u.name)}
                          </span>
                          <span>{u.name}</span>
                        </div>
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
