'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Search, RefreshCw, Users, ShieldCheck, Mail, CalendarDays,
  Pencil, Ban, CheckCircle, KeyRound, Trash2, X, Save, ShieldAlert
} from 'lucide-react';
import toast from 'react-hot-toast';

type AdminUser = {
  id: string;
  name: string | null;
  email: string;
  email_verified: boolean;
  image: string | null;
  created_at: string;
  is_admin: boolean;
  is_suspended: boolean;
  suspended_at: string | null;
  suspension_reason: string | null;
};

type ActionType = 'edit' | 'suspend' | 'reset' | 'delete' | null;

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [action, setAction] = useState<ActionType>(null);
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/users', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Users load failed');
      }
      setUsers(data.users || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Users load failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = users.filter((user) =>
    `${user.name || ''} ${user.email}`.toLowerCase().includes(search.toLowerCase())
  );

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  }

  function openAction(type: ActionType, user: AdminUser) {
    setSelected(user);
    setAction(type);
    setName(user.name || '');
    setReason('');
    setConfirmEmail('');
  }

  function closeAction() {
    if (busy) return;
    setAction(null);
    setSelected(null);
  }

  async function submitAction() {
    if (!selected || !action || busy) return;

    if (action === 'edit' && !name.trim()) {
      toast.error('Name cannot be empty.');
      return;
    }

    if (action === 'delete' && confirmEmail.trim().toLowerCase() !== selected.email.toLowerCase()) {
      toast.error('Email address does not match.');
      return;
    }

    setBusy(true);
    try {
      let response: Response;

      if (action === 'edit') {
        response = await fetch(`/api/admin/users/${encodeURIComponent(selected.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim() }),
        });
      } else if (action === 'suspend') {
        response = await fetch(`/api/admin/users/${encodeURIComponent(selected.id)}/suspend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: reason.trim() }),
        });
      } else if (action === 'reset') {
        response = await fetch(`/api/admin/users/${encodeURIComponent(selected.id)}/reset-password`, {
          method: 'POST',
        });
      } else {
        response = await fetch(`/api/admin/users/${encodeURIComponent(selected.id)}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirmEmail: confirmEmail.trim() }),
        });
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Action failed.');
      }

      toast.success(data.message || 'Action completed successfully.');
      setAction(null);
      setSelected(null);
      await loadUsers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  async function activateUser(user: AdminUser) {
    if (user.is_admin || !user.is_suspended || busy) return;
    if (!window.confirm(`Activate ${user.email}?`)) return;

    setBusy(true);
    try {
      const response = await fetch(
        `/api/admin/users/${encodeURIComponent(user.id)}/activate`,
        { method: 'POST' }
      );
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Activation failed.');
      }
      toast.success(data.message || 'User activated.');
      await loadUsers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Activation failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-products-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-section-eyebrow">USER MANAGEMENT</span>
          <h2>Registered Users</h2>
          <p>View and manage registered user information.</p>
        </div>
        <div className="admin-users-total">
          <Users size={18} />
          <strong>{users.length}</strong>
          <span>Users</span>
        </div>
      </div>

      <div className="admin-product-toolbar">
        <label className="admin-product-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email..."
          />
        </label>
        <button className="admin-refresh-button" onClick={loadUsers} disabled={loading || busy}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="admin-products-count">
        Showing {filtered.length} of {users.length} users
        {users.length === 200 ? ' (maximum 200 loaded)' : ''}
      </div>

      <div className="admin-products-table-wrap">
        <table className="admin-products-table admin-users-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email Verification</th>
              <th>Registration Date</th>
              <th>Role</th>
              <th>Account Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="admin-table-empty">Loading users...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="admin-table-empty">No users found.</td></tr>
            ) : filtered.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className="admin-user-info">
                    {user.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.image} alt="" className="admin-user-avatar" />
                    ) : (
                      <span className="admin-user-avatar admin-user-initial">
                        {(user.name || user.email).charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span>
                      <strong>{user.name || 'Unnamed User'}</strong>
                      <small><Mail size={12} />{user.email}</small>
                    </span>
                  </div>
                </td>
                <td>
                  <span className={`admin-status ${user.email_verified ? 'active' : 'inactive'}`}>
                    {user.email_verified ? 'Verified' : 'Not Verified'}
                  </span>
                </td>
                <td>
                  <span className="admin-user-date">
                    <CalendarDays size={14} />{formatDate(user.created_at)}
                  </span>
                </td>
                <td>
                  {user.is_admin ? (
                    <span className="admin-user-role admin-user-role-admin">
                      <ShieldCheck size={14} />Administrator
                    </span>
                  ) : <span className="admin-user-role">User</span>}
                </td>
                <td>
                  {user.is_admin ? (
                    <span className="admin-status active">Protected</span>
                  ) : user.is_suspended ? (
                    <span className="admin-status inactive">Suspended</span>
                  ) : (
                    <span className="admin-status active">Active</span>
                  )}
                </td>
                <td>
                  {user.is_admin ? (
                    <span className="admin-user-protected"><ShieldAlert size={15} />Protected</span>
                  ) : (
                    <div className="admin-product-actions admin-user-actions">
                      <button title="Edit name" onClick={() => openAction('edit', user)} disabled={busy}>
                        <Pencil size={14} />
                      </button>
                      {user.is_suspended ? (
                        <button title="Activate user" onClick={() => void activateUser(user)} disabled={busy}>
                          <CheckCircle size={15} />
                        </button>
                      ) : (
                        <button title="Suspend user" onClick={() => openAction('suspend', user)} disabled={busy}>
                          <Ban size={14} />
                        </button>
                      )}
                      <button title="Send password reset email" onClick={() => openAction('reset', user)} disabled={busy}>
                        <KeyRound size={14} />
                      </button>
                      <button className="danger" title="Delete user" onClick={() => openAction('delete', user)} disabled={busy}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && users.length === 0 && (
        <div className="admin-products-empty">
          <Users size={30} />
          <p>No registered users available.</p>
        </div>
      )}

      {action && selected && (
        <div className="admin-modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeAction();
        }}>
          <div className="admin-product-modal admin-user-modal" role="dialog" aria-modal="true">
            <div className="admin-modal-heading">
              <div>
                <h3>
                  {action === 'edit' && 'Edit User Name'}
                  {action === 'suspend' && 'Suspend User'}
                  {action === 'reset' && 'Send Password Reset'}
                  {action === 'delete' && 'Delete User'}
                </h3>
                <p>{selected.email}</p>
              </div>
              <button type="button" onClick={closeAction} disabled={busy} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {action === 'edit' && (
              <div className="admin-form-grid">
                <label className="admin-form-full">
                  User name
                  <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} autoFocus />
                </label>
              </div>
            )}

            {action === 'suspend' && (
              <div className="admin-form-grid">
                <p className="admin-user-warning admin-form-full">
                  This will suspend the account and revoke its existing login sessions.
                </p>
                <label className="admin-form-full">
                  Suspension reason (optional)
                  <textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} rows={3} placeholder="Enter a reason..." />
                </label>
              </div>
            )}

            {action === 'reset' && (
              <p className="admin-user-warning">
                A password reset link will be sent to this user&apos;s registered email address. You will not see or change their password.
              </p>
            )}

            {action === 'delete' && (
              <div className="admin-form-grid">
                <p className="admin-user-danger-note admin-form-full">
                  This permanently deletes the user account and related sessions and account records. This action cannot be undone.
                </p>
                <label className="admin-form-full">
                  Type the user&apos;s email to confirm: <strong>{selected.email}</strong>
                  <input
                    type="email"
                    value={confirmEmail}
                    onChange={(event) => setConfirmEmail(event.target.value)}
                    placeholder="Enter exact email address"
                    autoComplete="off"
                  />
                </label>
              </div>
            )}

            <div className="admin-modal-actions">
              <button type="button" className="admin-secondary-button" onClick={closeAction} disabled={busy}>
                Cancel
              </button>
              <button
                type="button"
                className={action === 'delete' ? 'admin-user-delete-button' : 'admin-primary-button'}
                onClick={() => void submitAction()}
                disabled={busy || (action === 'delete' && confirmEmail.trim().toLowerCase() !== selected.email.toLowerCase())}
              >
                {busy ? 'Please wait...' : (
                  <>
                    {action === 'edit' && <><Save size={14} />Save Changes</>}
                    {action === 'suspend' && <><Ban size={14} />Suspend User</>}
                    {action === 'reset' && <><KeyRound size={14} />Send Reset Email</>}
                    {action === 'delete' && <><Trash2 size={14} />Delete Permanently</>}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
