import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Search, ShieldBan, ShieldCheck, Trash2, Eye, X } from 'lucide-react';
import api from '../../api/axios';
import { formatDateTime } from '../../utils/helpers';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);

  const loadUsers = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const params = { page, limit: 10 };
        if (search.trim()) params.search = search.trim();
        if (roleFilter) params.role = roleFilter;
        if (statusFilter) params.isActive = statusFilter;

        const { data } = await api.get('/admin/users', { params });
        if (data.success) {
          setUsers(data.data.users || []);
          setPagination(data.data.pagination);
        }
      } catch {
        toast.error('Failed to fetch users');
      } finally {
        setLoading(false);
      }
    },
    [search, roleFilter, statusFilter]
  );

  useEffect(() => {
    loadUsers(1);
  }, [loadUsers]);

  const handleToggleBlock = async (u) => {
    try {
      const { data } = await api.put(`/admin/users/${u._id}/block`, {
        isActive: !u.isActive,
      });
      toast.success(data.message);
      loadUsers(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`Delete user ${u.name}? This cannot be undone.`)) return;
    try {
      const { data } = await api.delete(`/admin/users/${u._id}`);
      toast.success(data.message);
      loadUsers(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Users Management</h1>

        <p className="text-sm text-slate-500 mt-1">
          Search, inspect, block/unblock, or remove registered accounts.
        </p>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
        >
          <option value="">All Roles</option>

          <option value="user">Customer</option>

          <option value="technician">Technician</option>

          <option value="admin">Admin</option>

        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
        >
          <option value="">All Status</option>

          <option value="true">Active</option>

          <option value="false">Blocked</option>

        </select>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-400">Loading users...</p>

          ) : users.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-400">No users match your filters.</p>

          ) : (
            users.map((u) => (
              <div key={u._id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{u.name}</p>

                    <p className="text-xs text-slate-500">{u.email}</p>

                    <p className="text-xs text-slate-500">{u.phone}</p>

                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span className="uppercase text-[11px] font-bold text-slate-600">
                      {u.role}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        u.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Blocked'}
                    </span>

                  </div>

                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">
                    {formatDateTime(u.createdAt)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedUser(u)}
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {u.role !== 'admin' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleBlock(u)}
                          className={`p-2 rounded-lg ${
                            u.isActive
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          {u.isActive ? (
                            <ShieldBan className="w-4 h-4" />
                          ) : (
                            <ShieldCheck className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
                          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                      </>

                    )}
                  </div>

                </div>

              </div>

            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>

                <th className="px-4 py-3">Phone</th>

                <th className="px-4 py-3">Role</th>

                <th className="px-4 py-3">Status</th>

                <th className="px-4 py-3">Joined</th>

                <th className="px-4 py-3 text-right">Actions</th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                    Loading users...
                  </td>

                </tr>

              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                    No users match your filters.
                  </td>

                </tr>

              ) : (
                users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>

                      <p className="text-xs text-slate-500">{u.email}</p>

                    </td>

                    <td className="px-4 py-3 text-slate-700">{u.phone}</td>

                    <td className="px-4 py-3 uppercase text-xs font-bold text-slate-700">
                      {u.role}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          u.isActive
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Blocked'}
                      </span>

                    </td>

                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(u.createdAt)}
                    </td>

                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => setSelectedUser(u)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {u.role !== 'admin' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleBlock(u)}
                            className={`p-1.5 rounded-lg ${
                              u.isActive
                                ? 'text-amber-600 hover:bg-amber-50'
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={u.isActive ? 'Block user' : 'Unblock user'}
                          >
                            {u.isActive ? (
                              <ShieldBan className="w-4 h-4" />
                            ) : (
                              <ShieldCheck className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(u)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                        </>

                      )}
                    </td>

                  </tr>

                ))
              )}
            </tbody>

          </table>

        </div>

        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {pagination.page} of {pagination.pages} ({pagination.total} total)
          </span>

          <div className="space-x-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadUsers(pagination.page - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
            >
              Prev
            </button>

            <button
              type="button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => loadUsers(pagination.page + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
            >
              Next
            </button>

          </div>

        </div>

      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900">User Details</h3>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>

            </div>

            <div className="text-sm space-y-2">
              <p><span className="font-semibold">Name:</span> {selectedUser.name}</p>
              <p><span className="font-semibold">Email:</span> {selectedUser.email}</p>
              <p><span className="font-semibold">Phone:</span> {selectedUser.phone}</p>
              {selectedUser.alternatePhone && (
                <p><span className="font-semibold">Alternate Phone:</span> {selectedUser.alternatePhone}</p>
              )}
              <p><span className="font-semibold">Role:</span> {selectedUser.role}</p>
              <p><span className="font-semibold">Address:</span> {selectedUser.address}</p>
              {selectedUser.landmark && (
                <p><span className="font-semibold">Landmark:</span> {selectedUser.landmark}</p>
              )}
              {(selectedUser.city || selectedUser.pincode) && (
                <p>
                  <span className="font-semibold">City / PIN:</span>{' '}
                  {[selectedUser.city, selectedUser.pincode].filter(Boolean).join(' - ')}
                </p>
              )}
              {selectedUser.role === 'user' && (
                <p className="capitalize">
                  <span className="font-semibold">Preferences:</span>{' '}
                  {selectedUser.propertyType || 'home'} • {selectedUser.preferredTimeSlot || 'anytime'}
                </p>
              )}
              <p>
                <span className="font-semibold">Coordinates:</span>{' '}

                {selectedUser.location?.coordinates?.join(', ') || 'N/A'}
              </p>

            </div>

          </div>

        </div>

      )}
    </div>

  );
};

export default AdminUsers;
