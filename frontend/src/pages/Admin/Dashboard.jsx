import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Activity,
  Banknote,
  CheckCircle2,
  Clock3,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Printer,
  RefreshCw,
  ShieldCheck,
  TrendingDown,
  Users,
  Wallet,
  X,
  Moon,
  Sun,
  Zap,
} from 'lucide-react';
import { secureFetch, BACKEND_URL } from '../../Auth/authApi';
import NotificationBell from '../../Auth/NotificationBell';
import WithdrawModal from '../../payment/WithdrawModal';

const MANAGEABLE_ROLES = ['admin', 'buyer', 'seller'];
const ONLINE_WINDOW = 45_000;

const roleName = (role) => ({
  admin: 'Administrator',
  seller: 'Seller',
  buyer: 'Buyer',
}[role] || role);

const dateText = (v) => (v ? new Date(v).toLocaleString() : 'Never');
const shortDate = (v) => (v ? new Date(v).toLocaleString() : '—');

const durationText = (seconds) => {
  const t = Math.max(0, Math.floor(Number(seconds || 0)));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  if (h) return `${h}h${m}m`;
  if (m) return `${m}m${s}s`;
  return `${s}s`;
};

const money = (v) =>
  'KES ' +
  Number(v || 0).toLocaleString('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const isOnline = (u, now) => {
  if (!u.lastSeenAt) return false;
  const l = new Date(u.lastSeenAt).getTime();
  return Number.isFinite(l) && now - l <= ONLINE_WINDOW;
};

const liveSeconds = (u, now) => {
  const base = Number(u.totalTimeSeconds || 0);
  if (!isOnline(u, now)) return base;
  const l = new Date(u.lastSeenAt).getTime();
  return base + Math.min(30_000, Math.max(0, now - l)) / 1000;
};

async function json(r) {
  return r.json().catch(() => ({}));
}

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [logs, setLogs] = useState([]);

  const [payments, setPayments] = useState([]);
  const [paymentTotal, setPaymentTotal] = useState(0);
  const [paymentStats, setPaymentStats] = useState(null);
  const [paymentFilters, setPaymentFilters] = useState({
    status: 'all',
    from: '',
    to: '',
    search: '',
    userId: '',
  });
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState('');

  const [withdrawals, setWithdrawals] = useState([]);
  const [withdrawalTotal, setWithdrawalTotal] = useState(0);
  const [withdrawalStats, setWithdrawalStats] = useState(null);
  const [withdrawalFilters, setWithdrawalFilters] = useState({
    status: 'all',
    from: '',
    to: '',
    search: '',
  });
  const [withdrawalsLoading, setWithdrawalsLoading] = useState(false);
  const [withdrawalsError, setWithdrawalsError] = useState('');

  const [balance, setBalance] = useState(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const [tab, setTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Theme state for futuristic dark/light mode toggle
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('admin_theme') || 'dark';
  });

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('admin_theme', nextTheme);
  };

  const load = async (manual = false) => {
    if (manual) setRefreshing(true);
    setError('');
    try {
      const [meRes, usersRes, statsRes, logsRes, balRes] =
        await Promise.all([
          secureFetch('/api/auth/me'),
          secureFetch('/api/auth/admin/users'),
          secureFetch('/api/auth/admin/stats'),
          secureFetch('/api/auth/admin/audit-logs?limit=100'),
          secureFetch('/api/auth/admin/balance'),
        ]);
      const [me, usersData, statsData, logsData, balData] =
        await Promise.all([
          json(meRes),
          json(usersRes),
          json(statsRes),
          json(logsRes),
          json(balRes),
        ]);
      if (!usersRes.ok)
        throw new Error(usersData.message || 'Unable to load users.');
      if (!statsRes.ok)
        throw new Error(
          statsData.message || 'Unable to load statistics.'
        );
      setUser(me.user || null);
      setUsers(Array.isArray(usersData.users) ? usersData.users : []);
      setStats(statsData || null);
      setLogs(Array.isArray(logsData.logs) ? logsData.logs : []);
      if (balRes.ok) setBalance(balData);
    } catch (err) {
      setError(err.message || 'Unable to load administration data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadPayments = useCallback(async () => {
    setPaymentsLoading(true);
    setPaymentsError('');
    try {
      const p = new URLSearchParams();
      if (paymentFilters.status && paymentFilters.status !== 'all')
        p.set('status', paymentFilters.status);
      if (paymentFilters.from) p.set('from', paymentFilters.from);
      if (paymentFilters.to) p.set('to', paymentFilters.to);
      if (paymentFilters.search) p.set('search', paymentFilters.search);
      if (paymentFilters.userId) p.set('userId', paymentFilters.userId);
      p.set('limit', '200');

      const [listRes, statsRes] = await Promise.all([
        secureFetch(`/api/auth/admin/payments?${p.toString()}`),
        secureFetch('/api/auth/admin/payments/stats'),
      ]);
      const [listData, statsData] = await Promise.all([
        json(listRes),
        json(statsRes),
      ]);
      if (!listRes.ok)
        throw new Error(
          listData.message || 'Unable to load payments.'
        );
      setPayments(Array.isArray(listData.payments) ? listData.payments : []);
      setPaymentTotal(Number(listData.total || 0));
      setPaymentStats(statsRes.ok ? statsData : null);
    } catch (err) {
      setPaymentsError(err.message || 'Unable to load payments.');
    } finally {
      setPaymentsLoading(false);
    }
  }, [paymentFilters]);

  const loadWithdrawals = useCallback(async () => {
    setWithdrawalsLoading(true);
    setWithdrawalsError('');
    try {
      const p = new URLSearchParams();
      if (withdrawalFilters.status && withdrawalFilters.status !== 'all')
        p.set('status', withdrawalFilters.status);
      if (withdrawalFilters.from) p.set('from', withdrawalFilters.from);
      if (withdrawalFilters.to) p.set('to', withdrawalFilters.to);
      if (withdrawalFilters.search) p.set('search', withdrawalFilters.search);
      p.set('limit', '200');

      const [listRes, statsRes] = await Promise.all([
        secureFetch(`/api/auth/admin/withdrawals?${p.toString()}`),
        secureFetch('/api/auth/admin/withdrawals/stats'),
      ]);
      const [listData, statsData] = await Promise.all([
        json(listRes),
        json(statsRes),
      ]);
      if (!listRes.ok)
        throw new Error(
          listData.message || 'Unable to load withdrawals.'
        );
      setWithdrawals(
        Array.isArray(listData.withdrawals) ? listData.withdrawals : []
      );
      setWithdrawalTotal(Number(listData.total || 0));
      setWithdrawalStats(statsRes.ok ? statsData : null);
    } catch (err) {
      setWithdrawalsError(err.message || 'Unable to load withdrawals.');
    } finally {
      setWithdrawalsLoading(false);
    }
  }, [withdrawalFilters]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void load();
    }, 0);
    const r = setInterval(() => {
      void load();
    }, 5000);
    const c = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(t);
      clearInterval(r);
      clearInterval(c);
    };
  }, []);

  useEffect(() => {
    if (tab !== 'payments') return undefined;
    const timer = window.setTimeout(() => void loadPayments(), 0);
    return () => window.clearTimeout(timer);
  }, [tab, loadPayments]);

  useEffect(() => {
    if (tab !== 'withdrawals') return undefined;
    const timer = window.setTimeout(() => void loadWithdrawals(), 0);
    return () => window.clearTimeout(timer);
  }, [tab, loadWithdrawals]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((item) => {
      const h = [
        item.name,
        item.email,
        item.department,
        item.role,
        ...(item.authMethods || []),
      ]
        .join(' ')
        .toLowerCase();
      const online = isOnline(item, now);
      const m1 = !q || h.includes(q);
      const m2 = roleFilter === 'all' || item.role === roleFilter;
      const m3 =
        statusFilter === 'all' ||
        (statusFilter === 'online' && online) ||
        (statusFilter === 'offline' && !online) ||
        (statusFilter === 'active' && item.isActive) ||
        (statusFilter === 'inactive' && !item.isActive);
      return m1 && m2 && m3;
    });
  }, [users, search, roleFilter, statusFilter, now]);

  const adminStats = stats || {
    total: users.length,
    active: users.filter((x) => x.isActive).length,
    verified: users.filter((x) => x.isVerified).length,
    online: users.filter((x) => isOnline(x, now)).length,
    totalTimeSeconds: users.reduce(
      (s, x) => s + Number(x.totalTimeSeconds || 0),
      0
    ),
    roles: {},
  };

  const action = async (userId, url, options, ok = '') => {
    setBusy(userId);
    setError('');
    try {
      const r = await secureFetch(url, options);
      const d = await json(r);
      if (!r.ok) throw new Error(d.message || 'Action failed.');
      if (ok) window.alert(ok);
      await load(true);
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setBusy('');
    }
  };

  const logout = async () => {
    try {
      await secureFetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
    } finally {
      localStorage.removeItem('user_data');
      localStorage.removeItem('carebox_user');
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = passwords;
    if (
      !currentPassword ||
      newPassword.length < 8 ||
      newPassword !== confirmPassword
    ) {
      setError(
        'Enter a valid current password and matching new password.'
      );
      return;
    }
    try {
      const r = await secureFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const d = await json(r);
      if (!r.ok) throw new Error(d.message || 'Password change failed.');
      localStorage.removeItem('user_data');
      localStorage.removeItem('carebox_user');
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('token');
      window.location.href = '/login';
    } catch (err) {
      setError(err.message || 'Password change failed.');
    }
  };

  const focusUserFromNotification = (u) => {
    if (!u) return;
    setTab('users');
    setSearch(u.email || '');
    setRoleFilter('all');
    setStatusFilter('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showUserPayments = (u) => {
    setTab('payments');
    setPaymentFilters({
      status: 'all',
      from: '',
      to: '',
      search: u.email || u.name || '',
      userId: u.id || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openReceipt = (id) => {
    window.open(
      `${BACKEND_URL}/api/auth/admin/payments/${id}/receipt`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const openWithdrawalReceipt = (id) => {
    window.open(
      `${BACKEND_URL}/api/auth/admin/withdrawals/${id}/receipt`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const clearPaymentFilters = () =>
    setPaymentFilters({
      status: 'all',
      from: '',
      to: '',
      search: '',
      userId: '',
    });

  const clearWithdrawalFilters = () =>
    setWithdrawalFilters({
      status: 'all',
      from: '',
      to: '',
      search: '',
    });

  if (loading) return <Loading theme={theme} />;

  return (
    <div className={`admin-page ${theme === 'dark' ? 'theme-dark' : 'theme-light'}`}>
      <style>{styles}</style>
      <aside className="admin-sidebar">
        <div>
          <div className="brand">
            <div className="brand-mark">
              <Zap size={20} />
            </div>
            <div>
              <b>Huduma Quantum Market</b>
              <span>Futuristic Nexus</span>
            </div>
          </div>
          <nav>
            <button
              className={tab === 'overview' ? 'nav active' : 'nav'}
              onClick={() => setTab('overview')}
            >
              <LayoutDashboard size={17} />
              Overview
            </button>
            <button
              className={tab === 'users' ? 'nav active' : 'nav'}
              onClick={() => setTab('users')}
            >
              <Users size={17} />
              User management
            </button>
            <button
              className={tab === 'payments' ? 'nav active' : 'nav'}
              onClick={() => setTab('payments')}
            >
              <Wallet size={17} />
              Payments
            </button>
            <button
              className={tab === 'withdrawals' ? 'nav active' : 'nav'}
              onClick={() => setTab('withdrawals')}
            >
              <Banknote size={17} />
              Withdrawals
            </button>
            <button
              className={tab === 'security' ? 'nav active' : 'nav'}
              onClick={() => setTab('security')}
            >
              <ShieldCheck size={17} />
              Security audit
            </button>
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="mini-user">
            <Avatar user={user} />
            <div>
              <b>{user?.name || 'Administrator'}</b>
              <span>{user?.email}</span>
            </div>
          </div>
          <button className="logout" onClick={logout}>
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="topbar">
          <div>
            <div className="eyebrow">SYSTEM ADMINISTRATION & E-COMMERCE HUB</div>
            <h1>
              {tab === 'users'
                ? 'User management'
                : tab === 'security'
                ? 'Security audit'
                : tab === 'payments'
                ? 'Payments'
                : tab === 'withdrawals'
                ? 'Withdrawals'
                : 'Command Center'}
            </h1>
            <p>
              {tab === 'payments'
                ? 'Track real-time M-Pesa store transactions, view details and print receipts.'
                : tab === 'withdrawals'
                ? 'Execute secure fund payouts from store balances to Safaricom merchant lines.'
                : 'Monitor quantum-secure identity, access, sessions and store activity.'}
            </p>
          </div>
          <div className="top-actions">
            <button
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            {balance && (
              <span className="balance-badge">
                <Wallet size={14} /> Available:{' '}
                <b>{money(balance.stored?.available || 0)}</b>
              </span>
            )}
            <span className="online-badge">
              <i /> {adminStats.online || 0} online
            </span>
            <NotificationBell onSelectUser={focusUserFromNotification} />
            <button
              className="secondary"
              onClick={() => load(true)}
              disabled={refreshing}
            >
              <RefreshCw size={15} />
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </button>
            <button
              className="secondary"
              onClick={() => setPasswordOpen(true)}
            >
              <KeyRound size={15} />
              Password
            </button>
          </div>
        </header>

        {error && <div className="alert">{error}</div>}

        {tab === 'overview' && (
          <>
            <section className="stat-grid">
              <Stat
                title="Accounts"
                value={adminStats.total}
                note="All registered identities"
                icon={<Users size={18} />}
              />
              <Stat
                title="Online now"
                value={adminStats.online || 0}
                note="45-second presence window"
                icon={<Activity size={18} />}
              />
              <Stat
                title="Active"
                value={adminStats.active}
                note="Allowed to sign in"
                icon={<CheckCircle2 size={18} />}
              />
              <Stat
                title="Verified"
                value={adminStats.verified}
                note="Verified identities"
                icon={<ShieldCheck size={18} />}
              />
              <Stat
                title="Platform time"
                value={durationText(
                  users.reduce(
                    (s, x) => s + liveSeconds(x, now),
                    0
                  )
                )}
                note="Live tracked activity"
                icon={<Clock3 size={18} />}
              />
            </section>

            <div className="two-col">
              <section className="panel">
                <PanelHead
                  title="Role distribution"
                  subtitle="Authoritative roles stored in MongoDB."
                />
                <div className="roles">
                  {['admin', 'seller', 'buyer'].map(
                    (role) => {
                      const count = adminStats.roles?.[role] || 0;
                      const total = Math.max(
                        adminStats.total || 1,
                        1
                      );
                      return (
                        <div key={role} className="role-row">
                          <div>
                            <span>{roleName(role)}</span>
                            <b>{count}</b>
                          </div>
                          <div className="bar">
                            <i
                              style={{
                                width: `${(count / total) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              </section>
              <section className="panel">
                <PanelHead
                  title="Security posture"
                  subtitle="Controls active in this authentication layer."
                />
                <div className="checks">
                  {[
                    'HttpOnly access and refresh cookies',
                    'CSRF token + Origin validation',
                    'Refresh-token rotation and reuse detection',
                    'Server-side MongoDB RBAC',
                    'Hashed OTP and reset tokens',
                    'Session revocation + audit logging',
                  ].map((x) => (
                    <div key={x}>
                      <CheckCircle2 size={16} />
                      {x}
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="panel">
              <PanelHead
                title="Live user presence"
                subtitle="Heartbeat-backed online status and time spent."
              />
              <div className="presence">
                {users.slice(0, 12).map((x) => (
                  <div className="presence-row" key={x.id}>
                    <Avatar user={x} />
                    <div className="grow">
                      <b>{x.name || 'User'}</b>
                      <span>{x.email}</span>
                    </div>
                    <strong
                      className={
                        isOnline(x, now) ? 'green' : 'muted'
                      }
                    >
                      {isOnline(x, now) ? 'Online' : 'Offline'}
                    </strong>
                    <span>{dateText(x.lastVisitAt)}</span>
                    <b>{durationText(liveSeconds(x, now))}</b>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === 'users' && (
          <section className="panel">
            <PanelHead
              title="All user accounts"
              subtitle="Assign roles, change status and revoke active sessions."
            />
            <div className="filters">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, department or provider…"
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="all">All roles</option>
                <option value="admin">Administrator</option>
                <option value="seller">Seller</option>
                <option value="buyer">Buyer</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All status</option>
                <option value="online">Online</option>
                <option value="offline">Offline</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Last visit</th>
                    <th>Last login</th>
                    <th>Time spent</th>
                    <th>Auth</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((x) => (
                    <tr key={x.id}>
                      <td>
                        <div className="user-cell">
                          <Avatar user={x} />
                          <div>
                            <b>{x.name || 'User'}</b>
                            <span>{x.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        {x.role === 'admin' ? (
                          <span className="protected-role">
                            Administrator
                          </span>
                        ) : (
                          <select
                            className="role-select"
                            value={
                              MANAGEABLE_ROLES.includes(x.role)
                                ? x.role
                                : 'buyer'
                            }
                            disabled={busy === x.id}
                            onChange={(e) =>
                              action(
                                x.id,
                                `/api/auth/admin/users/${x.id}/role`,
                                {
                                  method: 'PATCH',
                                  headers: {
                                    'Content-Type':
                                      'application/json',
                                  },
                                  body: JSON.stringify({
                                    role: e.target.value,
                                  }),
                                }
                              )
                            }
                          >
                            <option value="admin">Administrator</option>
                            <option value="buyer">Buyer</option>
                            <option value="seller">Seller</option>
                          </select>
                        )}
                      </td>
                      <td>
                        <span
                          className={
                            x.isActive ? 'pill good' : 'pill bad'
                          }
                        >
                          {x.isActive ? 'Active' : 'Disabled'}
                        </span>
                        <small
                          className={
                            isOnline(x, now)
                              ? 'green block'
                              : 'muted block'
                          }
                        >
                          {isOnline(x, now)
                            ? 'Online now'
                            : 'Offline'}
                        </small>
                      </td>
                      <td>{dateText(x.lastVisitAt)}</td>
                      <td>{dateText(x.lastLoginAt)}</td>
                      <td>{durationText(liveSeconds(x, now))}</td>
                      <td>
                        <div className="auth-list">
                          {(x.authMethods || []).map((m) => (
                            <span key={m}>{m}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="action-list">
                          {x.role !== 'admin' && (
                            <button
                              disabled={busy === x.id}
                              onClick={() =>
                                action(
                                  x.id,
                                  `/api/auth/admin/users/${x.id}/status`,
                                  {
                                    method: 'PATCH',
                                    headers: {
                                      'Content-Type':
                                        'application/json',
                                    },
                                    body: JSON.stringify({
                                      isActive: !x.isActive,
                                    }),
                                  }
                                )
                              }
                            >
                              {x.isActive ? 'Disable' : 'Activate'}
                            </button>
                          )}
                          {x.role !== 'admin' && (
                            <button
                              disabled={busy === x.id}
                              onClick={() =>
                                action(
                                  x.id,
                                  `/api/auth/admin/users/${x.id}/revoke-sessions`,
                                  {
                                    method: 'POST',
                                    headers: {
                                      'Content-Type':
                                        'application/json',
                                    },
                                    body: '{}',
                                  },
                                  'All sessions revoked.'
                                )
                              }
                            >
                              Force logout
                            </button>
                          )}
                          <button
                            disabled={busy === x.id}
                            onClick={() => showUserPayments(x)}
                          >
                            Payments
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!filtered.length && (
              <div className="empty">
                No accounts match your filters.
              </div>
            )}
            <div className="note">
              <b>Administrator protection:</b> the configured sole
              administrator cannot be reassigned or deactivated from
              this dashboard. Role changes invalidate that account’s
              existing sessions immediately.
            </div>
          </section>
        )}

        {tab === 'payments' && (
          <>
            <section className="stat-grid">
              <Stat
                title="Total collected"
                value={money(paymentStats?.allTimeAmount || 0)}
                note={`${paymentStats?.allTimeCount || 0} completed`}
                icon={<Wallet size={18} />}
              />
              <Stat
                title="This month"
                value={money(paymentStats?.monthAmount || 0)}
                note={`${paymentStats?.monthCount || 0} completed`}
                icon={<CreditCard size={18} />}
              />
              <Stat
                title="Today"
                value={money(paymentStats?.todayAmount || 0)}
                note={`${paymentStats?.todayCount || 0} completed`}
                icon={<Clock3 size={18} />}
              />
              <Stat
                title="Pending"
                value={paymentStats?.pendingCount || 0}
                note="Awaiting customer"
                icon={<Activity size={18} />}
              />
              <Stat
                title="Failed"
                value={paymentStats?.failedCount || 0}
                note="Did not complete"
                icon={<X size={18} />}
              />
            </section>

            <div className="withdraw-callout">
              <div>
                <b>
                  Available balance:{' '}
                  {money(balance?.stored?.available || 0)}
                </b>
                <span>
                  Reserved for pending withdrawals:{' '}
                  {money(balance?.stored?.reserved || 0)} · Verified
                  total in: {money(balance?.recomputed?.totalIn || 0)}{' '}
                  · Total withdrawn:{' '}
                  {money(balance?.recomputed?.totalOut || 0)}
                </span>
              </div>
              <button
                className="withdraw-btn"
                onClick={() => setWithdrawOpen(true)}
              >
                <Banknote size={16} /> Withdraw funds
              </button>
            </div>

            <section className="panel">
              <PanelHead
                title="Payment transactions"
                subtitle="Every M-Pesa payment with the account name and Safaricom reference code."
              />

              <div className="filters filters-payments">
                <input
                  value={paymentFilters.search}
                  onChange={(e) =>
                    setPaymentFilters((p) => ({
                      ...p,
                      search: e.target.value,
                    }))
                  }
                  placeholder="Search account name, phone, reference code, checkout ID, purpose…"
                />
                <select
                  value={paymentFilters.status}
                  onChange={(e) =>
                    setPaymentFilters((p) => ({
                      ...p,
                      status: e.target.value,
                    }))
                  }
                >
                  <option value="all">All status</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <input
                  type="date"
                  value={paymentFilters.from}
                  onChange={(e) =>
                    setPaymentFilters((p) => ({
                      ...p,
                      from: e.target.value,
                    }))
                  }
                  aria-label="From date"
                />
                <input
                  type="date"
                  value={paymentFilters.to}
                  onChange={(e) =>
                    setPaymentFilters((p) => ({
                      ...p,
                      to: e.target.value,
                    }))
                  }
                  aria-label="To date"
                />
                <div className="filters-actions">
                  {paymentFilters.userId && (
                    <span className="filter-chip">
                      User:{' '}
                      {paymentFilters.search ||
                        paymentFilters.userId}
                      <button
                        type="button"
                        onClick={clearPaymentFilters}
                        aria-label="Clear user filter"
                      >
                        ×
                      </button>
                    </span>
                  )}
                  <button
                    className="secondary"
                    onClick={() => loadPayments()}
                    disabled={paymentsLoading}
                  >
                    <RefreshCw size={14} />
                    {paymentsLoading ? 'Loading…' : 'Apply filters'}
                  </button>
                </div>
              </div>

              {paymentsError && (
                <div
                  className="alert"
                  style={{ margin: '0 18px 14px' }}
                >
                  {paymentsError}
                </div>
              )}

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Account name</th>
                      <th>Phone used</th>
                      <th>Purpose</th>
                      <th>Amount</th>
                      <th>Reference code</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="cell-strong">
                          {shortDate(p.completedAt || p.initiatedAt)}
                        </td>
                        <td>
                          <div className="account-cell">
                            <b>{p.user?.name || 'Unknown account'}</b>
                            <span>{p.user?.email || '—'}</span>
                          </div>
                        </td>
                        <td className="cell-mono">
                          {p.phoneNumber || '—'}
                        </td>
                        <td>{p.purpose || 'Fees'}</td>
                        <td className="cell-strong">
                          {money(p.amount)}
                        </td>
                        <td className="cell-mono">
                          {p.mpesaReceiptNumber || '—'}
                        </td>
                        <td>
                          <span
                            className={
                              'pill ' +
                              (p.status === 'completed'
                                ? 'good'
                                : p.status === 'pending'
                                ? 'warn'
                                : 'bad')
                            }
                          >
                            {p.status}
                          </span>
                        </td>
                        <td>
                          <div className="action-list">
                            <button
                              type="button"
                              className="btn-receipt"
                              disabled={p.status !== 'completed'}
                              onClick={() => openReceipt(p.id)}
                              title={
                                p.status === 'completed'
                                  ? 'Print receipt'
                                  : 'Receipt available only for completed payments'
                              }
                            >
                              <Printer size={14} aria-hidden="true" />
                              <span>Receipt</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!payments.length && !paymentsLoading && (
                <div className="empty">
                  No payments match your filters.
                </div>
              )}

              {paymentTotal > payments.length && (
                <div className="note">
                  Showing {payments.length} of {paymentTotal}{' '}
                  transactions. Narrow the filters or reduce the date
                  range to see fewer.
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'withdrawals' && (
          <>
            <section className="stat-grid">
              <Stat
                title="Total withdrawn"
                value={money(withdrawalStats?.allTimeAmount || 0)}
                note={`${withdrawalStats?.allTimeCount || 0} completed`}
                icon={<Banknote size={18} />}
              />
              <Stat
                title="This month"
                value={money(withdrawalStats?.monthAmount || 0)}
                note={`${withdrawalStats?.monthCount || 0} completed`}
                icon={<TrendingDown size={18} />}
              />
              <Stat
                title="Today"
                value={money(withdrawalStats?.todayAmount || 0)}
                note={`${withdrawalStats?.todayCount || 0} completed`}
                icon={<Clock3 size={18} />}
              />
              <Stat
                title="Pending"
                value={withdrawalStats?.pendingCount || 0}
                note="Awaiting Safaricom"
                icon={<Activity size={18} />}
              />
              <Stat
                title="Failed"
                value={withdrawalStats?.failedCount || 0}
                note="Not delivered"
                icon={<X size={18} />}
              />
            </section>

            <div className="withdraw-callout">
              <div>
                <b>
                  Available balance:{' '}
                  {money(balance?.stored?.available || 0)}
                </b>
                <span>
                  Reserved:{' '}
                  {money(balance?.stored?.reserved || 0)} · Total
                  withdrawn: {money(balance?.recomputed?.totalOut || 0)}
                </span>
              </div>
              <button
                className="withdraw-btn"
                onClick={() => setWithdrawOpen(true)}
              >
                <Banknote size={16} /> Withdraw funds
              </button>
            </div>

            <section className="panel">
              <PanelHead
                title="Withdrawal history"
                subtitle="Payouts made from the platform balance."
              />
              <div className="filters filters-payments">
                <input
                  value={withdrawalFilters.search}
                  onChange={(e) =>
                    setWithdrawalFilters((p) => ({
                      ...p,
                      search: e.target.value,
                    }))
                  }
                  placeholder="Search phone, reference, purpose…"
                />
                <select
                  value={withdrawalFilters.status}
                  onChange={(e) =>
                    setWithdrawalFilters((p) => ({
                      ...p,
                      status: e.target.value,
                    }))
                  }
                >
                  <option value="all">All status</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                </select>
                <input
                  type="date"
                  value={withdrawalFilters.from}
                  onChange={(e) =>
                    setWithdrawalFilters((p) => ({
                      ...p,
                      from: e.target.value,
                    }))
                  }
                  aria-label="From date"
                />
                <input
                  type="date"
                  value={withdrawalFilters.to}
                  onChange={(e) =>
                    setWithdrawalFilters((p) => ({
                      ...p,
                      to: e.target.value,
                    }))
                  }
                  aria-label="To date"
                />
                <div className="filters-actions">
                  <button
                    className="secondary"
                    onClick={() => loadWithdrawals()}
                    disabled={withdrawalsLoading}
                  >
                    <RefreshCw size={14} />
                    {withdrawalsLoading ? 'Loading…' : 'Apply filters'}
                  </button>
                  <button
                    className="secondary"
                    onClick={clearWithdrawalFilters}
                    disabled={withdrawalsLoading}
                  >
                    Clear filters
                  </button>
                </div>
              </div>

              {withdrawalsError && (
                <div
                  className="alert"
                  style={{ margin: '0 18px 14px' }}
                >
                  {withdrawalsError}
                </div>
              )}

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Paid to</th>
                      <th>Initiated by</th>
                      <th>Purpose</th>
                      <th>Amount</th>
                      <th>Reference code</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {withdrawals.map((w) => (
                      <tr key={w.id}>
                        <td className="cell-strong">
                          {shortDate(w.completedAt || w.initiatedAt)}
                        </td>
                        <td className="cell-mono">
                          {w.phoneNumber || '—'}
                        </td>
                        <td>
                          <div className="account-cell">
                            <b>{w.initiatedBy?.name || 'Admin'}</b>
                            <span>{w.initiatedBy?.email || '—'}</span>
                          </div>
                        </td>
                        <td>{w.purpose || 'Payout'}</td>
                        <td className="cell-strong">
                          {money(w.amount)}
                        </td>
                        <td className="cell-mono">
                          {w.mpesaReceiptNumber || '—'}
                        </td>
                        <td>
                          <span
                            className={
                              'pill ' +
                              (w.status === 'completed'
                                ? 'good'
                                : w.status === 'pending'
                                ? 'warn'
                                : 'bad')
                            }
                          >
                            {w.status}
                          </span>
                        </td>
                        <td>
                          <div className="action-list">
                            <button
                              type="button"
                              className="btn-receipt"
                              disabled={w.status !== 'completed'}
                              onClick={() => openWithdrawalReceipt(w.id)}
                              title={
                                w.status === 'completed'
                                  ? 'Print receipt'
                                  : 'Receipt available only for completed withdrawals'
                              }
                            >
                              <Printer size={14} aria-hidden="true" />
                              <span>Receipt</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!withdrawals.length && !withdrawalsLoading && (
                <div className="empty">
                  No withdrawals match your filters.
                </div>
              )}

              {withdrawalTotal > withdrawals.length && (
                <div className="note">
                  Showing {withdrawals.length} of {withdrawalTotal}{' '}
                  transactions.
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'security' && (
          <section className="panel">
            <PanelHead
              title="Security audit activity"
              subtitle="Recent authentication and administrative events."
            />
            <div className="audit-list">
              {logs.length ? (
                logs.map((log) => (
                  <div className="audit-row" key={log.id}>
                    <div
                      className={
                        log.success
                          ? 'audit-icon good-bg'
                          : 'audit-icon bad-bg'
                      }
                    >
                      {log.success ? '✓' : '!'}
                    </div>
                    <div>
                      <b>
                        {String(log.event || 'EVENT').replaceAll(
                          '_',
                          ' '
                        )}
                      </b>
                      <span>
                        {log.user?.name ||
                          log.user?.email ||
                          'System'}
                        {log.user?.role
                          ? ` · ${roleName(log.user.role)}`
                          : ''}
                      </span>
                    </div>
                    <time>{dateText(log.createdAt)}</time>
                  </div>
                ))
              ) : (
                <div className="empty">
                  No audit events are available.
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {passwordOpen && (
        <div className="modal-back">
          <form className="modal" onSubmit={changePassword}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">SECURITY</div>
                <h2>Change admin password</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPasswordOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <input
              type="password"
              placeholder="Current password"
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords({
                  ...passwords,
                  currentPassword: e.target.value,
                })
              }
            />
            <input
              type="password"
              placeholder="New password"
              value={passwords.newPassword}
              onChange={(e) =>
                setPasswords({
                  ...passwords,
                  newPassword: e.target.value,
                })
              }
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={passwords.confirmPassword}
              onChange={(e) =>
                setPasswords({
                  ...passwords,
                  confirmPassword: e.target.value,
                })
              }
            />
            <p>Changing the password revokes all current sessions.</p>
            <button className="primary" type="submit">
              Change password
            </button>
          </form>
        </div>
      )}

      {withdrawOpen && (
        <WithdrawModal
          onClose={() => setWithdrawOpen(false)}
          onSuccess={() => {
            load(true);
            loadWithdrawals();
          }}
          availableBalance={balance?.stored?.available || 0}
        />
      )}
    </div>
  );
}

function Stat({ title, value, note, icon }) {
  return (
    <div className="stat">
      <div className="stat-icon">{icon}</div>
      <small>{title}</small>
      <strong>{value}</strong>
      <span>{note}</span>
    </div>
  );
}

function PanelHead({ title, subtitle }) {
  return (
    <div className="panel-head">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function Avatar({ user }) {
  return user?.avatar ? (
    <img className="avatar" src={user.avatar} alt="" />
  ) : (
    <div className="avatar avatar-fallback">
      {(user?.name || user?.email || 'U').slice(0, 1).toUpperCase()}
    </div>
  );
}

function Loading({ theme }) {
  return (
    <div className={`loading ${theme === 'dark' ? 'theme-dark' : 'theme-light'}`}>
      <div className="spinner" />
      <span>Loading futuristic administration nexus…</span>
      <style>{styles}</style>
    </div>
  );
}

const styles = `
*{box-sizing:border-box}

/* Futuristic E-Commerce Theme Variables & Base */
.admin-page.theme-dark {
  --bg-main: #030712;
  --bg-sidebar: #0b0f19;
  --bg-panel: #0f172a;
  --bg-stat: #0f172a;
  --border-color: rgba(99, 102, 241, 0.18);
  --border-hover: rgba(99, 102, 241, 0.4);
  --text-main: #f8fafc;
  --text-muted: #94a3b8;
  --text-dim: #64748b;
  --accent-glow: 0 0 25px rgba(99, 102, 241, 0.15);
  --table-head: #1e293b;
  --row-hover: rgba(30, 41, 59, 0.6);
  --input-bg: #111827;
  --input-border: #334155;
  --modal-bg: #0b0f19;
}

.admin-page.theme-light, .loading.theme-light {
  --bg-main: #f0f4f8;
  --bg-sidebar: #0f172a;
  --bg-panel: #ffffff;
  --bg-stat: #ffffff;
  --border-color: #cbd5e1;
  --border-hover: #94a3b8;
  --text-main: #0f172a;
  --text-muted: #475569;
  --text-dim: #64748b;
  --accent-glow: 0 10px 30px rgba(15, 23, 42, 0.06);
  --table-head: #f1f5f9;
  --row-hover: #f8fafc;
  --input-bg: #ffffff;
  --input-border: #cbd5e1;
  --modal-bg: #ffffff;
}

.admin-page {
  min-height: 100vh;
  display: flex;
  background: var(--bg-main);
  color: var(--text-main);
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  transition: background 0.3s ease, color 0.3s ease;
}

.admin-sidebar {
  width: 260px;
  flex: 0 0 260px;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border-color);
  padding: 24px 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 8px 28px;
}

.brand-mark {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: linear-gradient(135deg, #2563eb, #6366f1);
  color: #fff;
  display: grid;
  place-items: center;
  box-shadow: 0 0 15px rgba(37, 99, 235, 0.4);
}

.brand b { display: block; font-size: 14px; font-weight: 800; color: #fff; }
.brand span { display: block; font-size: 11px; color: #94a3b8; }

nav { display: flex; flex-direction: column; gap: 6px; }

.nav {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  background: transparent;
  border: 1px solid transparent;
  color: #94a3b8;
  padding: 12px 14px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.nav:hover { background: rgba(255, 255, 255, 0.05); color: #fff; }

.nav.active {
  background: linear-gradient(135deg, #2563eb, #4f46e5);
  color: #fff;
  box-shadow: 0 4px 14px rgba(37, 99, 235, 0.35);
}

.sidebar-bottom { display: flex; flex-direction: column; gap: 12px; }

.mini-user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-color);
  border-radius: 12px;
}

.mini-user b { display: block; font-size: 12px; color: #fff; }
.mini-user span { display: block; font-size: 10px; color: #94a3b8; }

.logout {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
  color: #f87171;
  padding: 10px;
  border-radius: 10px;
  font-weight: 600;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.logout:hover { background: rgba(239, 68, 68, 0.2); }

.admin-main { flex: 1; min-width: 0; padding: 32px; overflow-y: auto; }

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 28px;
}

.eyebrow { font-size: 11px; font-weight: 800; letter-spacing: 0.12em; color: #3b82f6; }
.topbar h1 { margin: 6px 0; font-size: 28px; font-weight: 800; }
.topbar p { margin: 0; color: var(--text-muted); font-size: 13px; }

.top-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

.theme-toggle-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  color: var(--text-main);
  padding: 8px 12px;
  border-radius: 10px;
  font-weight: 600;
  font-size: 12px;
  cursor: pointer;
}

.balance-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.3);
  color: #10b981;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 12px;
}

.online-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.3);
  color: #60a5fa;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
}

.online-badge i { width: 6px; height: 6px; background: #60a5fa; border-radius: 50%; box-shadow: 0 0 8px #60a5fa; }

.secondary {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  color: var(--text-main);
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.stat-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin-bottom: 24px; }

.stat {
  background: var(--bg-stat);
  border: 1px solid var(--border-color);
  border-radius: 16px;
  padding: 20px;
  box-shadow: var(--accent-glow);
}

.stat-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: rgba(59, 130, 246, 0.1);
  color: #3b82f6;
  display: grid;
  place-items: center;
  margin-bottom: 12px;
}

.stat small { display: block; color: var(--text-muted); font-size: 11px; }
.stat strong { display: block; font-size: 22px; font-weight: 800; margin-top: 4px; }
.stat span { display: block; color: var(--text-dim); font-size: 10px; margin-top: 4px; }

.withdraw-callout {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(135deg, rgba(37, 99, 235, 0.15), rgba(99, 102, 241, 0.05));
  border: 1px solid var(--border-color);
  border-radius: 16px;
  padding: 20px 24px;
  margin-bottom: 24px;
}

.withdraw-callout b { display: block; font-size: 16px; color: var(--text-main); }
.withdraw-callout span { display: block; font-size: 12px; color: var(--text-muted); margin-top: 2px; }

.withdraw-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  background: linear-gradient(135deg, #10b981, #059669);
  color: #fff;
  border: 0;
  padding: 12px 20px;
  border-radius: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3);
}

.panel {
  background: var(--bg-panel);
  border: 1px solid var(--border-color);
  border-radius: 18px;
  margin-bottom: 24px;
  overflow: hidden;
  box-shadow: var(--accent-glow);
}

.panel-head { padding: 20px 24px; border-bottom: 1px solid var(--border-color); }
.panel-head h2 { margin: 0; font-size: 16px; font-weight: 700; }
.panel-head p { margin: 4px 0 0; font-size: 12px; color: var(--text-muted); }

.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }

.roles { padding: 20px 24px; display: flex; flex-direction: column; gap: 14px; }
.role-row span { font-size: 12px; color: var(--text-muted); }
.role-row b { font-size: 14px; margin-left: 8px; }
.role-row .bar { height: 6px; background: rgba(255, 255, 255, 0.05); border-radius: 3px; margin-top: 6px; overflow: hidden; }
.role-row .bar i { display: block; height: 100%; background: #3b82f6; border-radius: 3px; }

.checks { padding: 20px 24px; display: grid; gap: 12px; }
.checks div { display: flex; align-items: center; gap: 10px; font-size: 12px; color: var(--text-muted); }
.checks svg { color: #10b981; }

.presence { padding: 12px 24px; }
.presence-row { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid var(--border-color); font-size: 12px; }
.presence-row .grow { flex: 1; }
.presence-row b { display: block; font-size: 13px; }
.presence-row span { color: var(--text-dim); }
.green { color: #10b981; }
.muted { color: var(--text-dim); }

.filters { display: flex; gap: 12px; padding: 18px 24px; border-bottom: 1px solid var(--border-color); flex-wrap: wrap; }
.filters input, .filters select {
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  color: var(--text-main);
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 12px;
}
.filters input { flex: 1; min-width: 200px; }

.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: left; font-size: 12px; }
th { background: var(--table-head); padding: 14px 20px; font-weight: 700; color: var(--text-muted); border-bottom: 1px solid var(--border-color); }
td { padding: 16px 20px; border-bottom: 1px solid var(--border-color); }
tr:hover { background: var(--row-hover); }

.pill { padding: 4px 10px; border-radius: 20px; font-size: 10px; font-weight: 700; text-transform: uppercase; }
.pill.good { background: rgba(16, 185, 129, 0.15); color: #34d399; }
.pill.warn { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
.pill.bad { background: rgba(239, 68, 68, 0.15); color: #f87171; }

.action-list { display: flex; gap: 8px; }
.action-list button {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border-color);
  color: var(--text-main);
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 11px;
  cursor: pointer;
}

.empty { padding: 40px; text-align: center; color: var(--text-dim); font-size: 13px; }
.note { padding: 16px 24px; background: rgba(255, 255, 255, 0.02); font-size: 11px; color: var(--text-muted); border-top: 1px solid var(--border-color); }

.avatar { width: 32px; height: 32px; border-radius: 10px; object-fit: cover; }
.avatar-fallback { background: #3b82f6; color: #fff; display: grid; place-items: center; font-weight: 800; font-size: 12px; }

.modal-back { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.7); backdrop-filter: blur(4px); display: grid; place-items: center; z-index: 1000; }
.modal { width: 100%; max-width: 420px; background: var(--modal-bg); border: 1px solid var(--border-color); border-radius: 20px; padding: 28px; display: flex; flex-direction: column; gap: 16px; }
.modal-head { display: flex; justify-content: space-between; align-items: flex-start; }
.modal h2 { margin: 4px 0 0; font-size: 20px; font-weight: 800; }
.modal input { background: var(--input-bg); border: 1px solid var(--input-border); color: var(--text-main); padding: 12px 14px; border-radius: 10px; font-size: 13px; }
.modal p { margin: 0; font-size: 11px; color: var(--text-muted); }

.primary { background: linear-gradient(135deg, #2563eb, #4f46e5); color: #fff; border: 0; padding: 12px; border-radius: 10px; font-weight: 700; cursor: pointer; }
.primary:hover { transform: translateY(-1px); }
.icon-btn { width: 36px; height: 36px; border: 1px solid var(--border-color); background: var(--bg-panel); color: var(--text-main); border-radius: 10px; display: grid; place-items: center; cursor: pointer; }

.loading { min-height: 100vh; display: grid; place-items: center; align-content: center; gap: 14px; background: var(--bg-main); color: var(--text-muted); font-family: sans-serif; }
.spinner { width: 38px; height: 38px; border: 3px solid rgba(99, 102, 241, 0.2); border-top-color: #2563eb; border-radius: 50%; animation: spin 0.8s linear infinite; }

@keyframes spin { to { transform: rotate(360deg); } }
@media(max-width:1100px) { .stat-grid { grid-template-columns: repeat(3, 1fr); } .two-col { grid-template-columns: 1fr; } }
@media(max-width:850px) { .admin-sidebar { display: none; } .admin-main { padding: 20px; } }
@media(max-width:560px) { .stat-grid { grid-template-columns: 1fr; } .top-actions { width: 100%; } }

.admin-page {
  --accent-blue: #58a6ff;
  --accent-cyan: #3de5d1;
  --accent-purple: #a78bfa;
  --accent-pink: #f472b6;
  --accent-green: #4ade80;
  position: relative;
  isolation: isolate;
  background:
    radial-gradient(ellipse at 82% 0%, rgba(116, 72, 255, 0.12), transparent 32rem),
    radial-gradient(ellipse at 42% 100%, rgba(27, 204, 207, 0.07), transparent 34rem),
    var(--bg-main);
  font-size: 14px;
  line-height: 1.5;
}

.admin-page.theme-dark {
  --bg-main: #080b17;
  --bg-sidebar: rgba(11, 15, 31, 0.94);
  --bg-panel: rgba(17, 22, 43, 0.88);
  --bg-stat: rgba(18, 24, 47, 0.94);
  --border-color: rgba(154, 168, 255, 0.14);
  --border-hover: rgba(116, 151, 255, 0.42);
  --text-main: #f4f5ff;
  --text-muted: #a1a8c2;
  --text-dim: #78819f;
  --accent-glow: 0 16px 45px rgba(0, 0, 0, 0.18);
  --table-head: rgba(98, 111, 190, 0.12);
  --row-hover: rgba(119, 133, 255, 0.075);
  --input-bg: rgba(7, 11, 25, 0.72);
  --input-border: rgba(154, 168, 255, 0.2);
  --modal-bg: #11162b;
}

.admin-page.theme-light {
  --bg-main: #f4f5fb;
  --bg-sidebar: rgba(255, 255, 255, 0.9);
  --bg-panel: rgba(255, 255, 255, 0.9);
  --bg-stat: rgba(255, 255, 255, 0.94);
  --border-color: rgba(96, 91, 150, 0.14);
  --border-hover: rgba(105, 89, 226, 0.38);
  --text-main: #1b1b38;
  --text-muted: #5e607c;
  --text-dim: #85869c;
  --accent-glow: 0 16px 42px rgba(70, 62, 130, 0.075);
  --table-head: rgba(111, 104, 194, 0.075);
  --row-hover: rgba(105, 89, 226, 0.055);
  --input-bg: rgba(255, 255, 255, 0.9);
  --input-border: rgba(96, 91, 150, 0.19);
  --modal-bg: #fff;
  background:
    radial-gradient(ellipse at 82% 0%, rgba(170, 125, 255, 0.14), transparent 32rem),
    radial-gradient(ellipse at 42% 100%, rgba(55, 210, 204, 0.1), transparent 34rem),
    var(--bg-main);
}

.admin-sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  background: var(--bg-sidebar);
  border-right-color: var(--border-color);
  box-shadow: 12px 0 40px rgba(0, 0, 0, 0.08);
  backdrop-filter: blur(20px);
}

.theme-light .admin-sidebar {
  box-shadow: 12px 0 40px rgba(50, 45, 100, 0.035);
}

.brand {
  padding: 2px 6px 34px;
}

.brand-mark {
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: linear-gradient(140deg, #5b7cfa 4%, #9a5df5 54%, #f06ac8);
  box-shadow: 0 8px 26px rgba(126, 91, 250, 0.35);
}

.brand b,
.mini-user b {
  color: var(--text-main);
}

.brand span,
.mini-user span {
  color: var(--text-muted);
}

.admin-page nav {
  gap: 7px;
}

.admin-page .nav {
  color: var(--text-muted);
  border-radius: 12px;
  padding: 12px;
  transition: color 180ms ease, background 180ms ease, border-color 180ms ease, transform 180ms ease;
}

.admin-page .nav svg {
  flex: 0 0 auto;
  color: #8d96bd;
  transition: color 180ms ease;
}

.admin-page .nav:hover {
  color: var(--text-main);
  border-color: var(--border-color);
  background: rgba(123, 137, 255, 0.08);
  transform: translateX(2px);
}

.admin-page .nav:hover svg,
.admin-page .nav.active svg {
  color: #fff;
}

.admin-page .nav.active {
  border-color: rgba(163, 153, 255, 0.28);
  background: linear-gradient(110deg, rgba(91, 124, 250, 0.28), rgba(160, 92, 245, 0.19));
  box-shadow: inset 3px 0 #9e8cff, 0 8px 24px rgba(67, 69, 160, 0.12);
}

.mini-user {
  background: rgba(130, 142, 255, 0.06);
  border-color: var(--border-color);
}

.logout {
  border-radius: 12px;
  transition: background 180ms ease, border-color 180ms ease, transform 180ms ease;
}

.logout:hover {
  border-color: rgba(248, 113, 113, 0.42);
  transform: translateY(-1px);
}

.admin-main {
  width: 0;
  padding: clamp(22px, 3.2vw, 46px);
}

.topbar {
  position: relative;
  align-items: center;
  padding: clamp(22px, 3vw, 34px);
  margin-bottom: 26px;
  border: 1px solid var(--border-color);
  border-radius: 24px;
  background:
    radial-gradient(ellipse at 90% 0%, rgba(157, 105, 255, 0.16), transparent 40%),
    linear-gradient(120deg, var(--bg-panel), rgba(31, 37, 76, 0.28));
  box-shadow: var(--accent-glow);
  overflow: hidden;
}

.topbar::after {
  content: "";
  position: absolute;
  width: 190px;
  height: 190px;
  top: -118px;
  right: 24%;
  border: 1px solid rgba(149, 139, 255, 0.15);
  border-radius: 50%;
  box-shadow: 0 0 0 24px rgba(149, 139, 255, 0.025), 0 0 0 48px rgba(149, 139, 255, 0.02);
  pointer-events: none;
}

.topbar > div,
.top-actions {
  position: relative;
  z-index: 1;
}

.eyebrow {
  color: var(--accent-cyan);
  font-size: 10px;
  letter-spacing: 0.16em;
}

.topbar h1 {
  color: var(--text-main);
  font-size: clamp(25px, 2.5vw, 34px);
  letter-spacing: -0.035em;
}

.topbar p {
  max-width: 650px;
  color: var(--text-muted);
  line-height: 1.65;
}

.top-actions {
  justify-content: flex-end;
}

.theme-toggle-btn,
.secondary {
  min-height: 38px;
  border-color: var(--border-color);
  border-radius: 11px;
  background: rgba(124, 136, 255, 0.07);
  color: var(--text-main);
  transition: border-color 180ms ease, background 180ms ease, transform 180ms ease;
}

.theme-toggle-btn:hover,
.secondary:hover:not(:disabled) {
  border-color: var(--border-hover);
  background: rgba(124, 136, 255, 0.14);
  transform: translateY(-1px);
}

.theme-toggle-btn svg {
  color: #ffd166;
}

.balance-badge {
  border-radius: 11px;
  background: rgba(61, 229, 209, 0.09);
  border-color: rgba(61, 229, 209, 0.23);
  color: var(--accent-cyan);
}

.online-badge {
  border-radius: 11px;
  background: rgba(88, 166, 255, 0.09);
  border-color: rgba(88, 166, 255, 0.22);
  color: var(--accent-blue);
}

.online-badge i {
  background: var(--accent-green);
  box-shadow: 0 0 10px rgba(74, 222, 128, 0.8);
}

.stat-grid {
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 15px;
  margin-bottom: 22px;
}

.stat {
  position: relative;
  min-width: 0;
  border-radius: 18px;
  border-color: var(--border-color);
  background:
    radial-gradient(ellipse at 100% 0%, var(--stat-tint, rgba(99, 102, 241, 0.12)), transparent 62%),
    var(--bg-stat);
  box-shadow: var(--accent-glow);
  overflow: hidden;
  transition: transform 200ms ease, border-color 200ms ease, box-shadow 200ms ease;
}

.stat::after {
  content: "";
  position: absolute;
  inset: auto 18px 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--stat-accent, #8b82ff), transparent);
  opacity: 0.7;
}

.stat:hover {
  transform: translateY(-3px);
  border-color: var(--border-hover);
  box-shadow: 0 18px 38px rgba(0, 0, 0, 0.14);
}

.stat:nth-child(5n + 1) { --stat-accent: #65a5ff; --stat-tint: rgba(73, 132, 255, 0.16); }
.stat:nth-child(5n + 2) { --stat-accent: #3de5d1; --stat-tint: rgba(36, 206, 190, 0.13); }
.stat:nth-child(5n + 3) { --stat-accent: #a78bfa; --stat-tint: rgba(153, 110, 255, 0.15); }
.stat:nth-child(5n + 4) { --stat-accent: #f472b6; --stat-tint: rgba(240, 91, 176, 0.12); }
.stat:nth-child(5n) { --stat-accent: #fbbf24; --stat-tint: rgba(245, 177, 42, 0.12); }

.stat-icon {
  width: 39px;
  height: 39px;
  border: 1px solid color-mix(in srgb, var(--stat-accent, #65a5ff) 28%, transparent);
  border-radius: 12px;
  background: color-mix(in srgb, var(--stat-accent, #65a5ff) 12%, transparent);
  color: var(--stat-accent, #65a5ff);
}

.stat small {
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.025em;
}

.stat strong {
  overflow-wrap: anywhere;
  color: var(--text-main);
  font-size: clamp(19px, 1.7vw, 25px);
  letter-spacing: -0.035em;
}

.stat span {
  color: var(--text-dim);
  font-size: 10px;
}

.two-col {
  gap: 18px;
}

.panel {
  border-color: var(--border-color);
  border-radius: 19px;
  background:
    linear-gradient(145deg, rgba(125, 134, 255, 0.035), transparent 36%),
    var(--bg-panel);
  box-shadow: var(--accent-glow);
  backdrop-filter: blur(14px);
  transition: border-color 180ms ease, box-shadow 180ms ease;
}

.panel:hover {
  border-color: var(--border-hover);
}

.panel-head {
  padding: 21px 24px;
  border-bottom-color: var(--border-color);
}

.panel-head h2 {
  color: var(--text-main);
  font-size: 15px;
  letter-spacing: -0.015em;
}

.panel-head p {
  color: var(--text-muted);
  line-height: 1.55;
}

.role-row .bar {
  height: 8px;
  background: rgba(143, 151, 199, 0.12);
  border-radius: 10px;
}

.role-row .bar i {
  background: linear-gradient(90deg, #53b6ff, #9877ff, #e879d4);
  box-shadow: 0 0 12px rgba(133, 117, 255, 0.3);
}

.checks svg {
  flex: 0 0 auto;
  color: var(--accent-cyan);
}

.presence-row {
  border-bottom-color: var(--border-color);
}

.presence-row:last-child {
  border-bottom: 0;
}

.green {
  color: var(--accent-green);
}

.filters {
  align-items: center;
  border-bottom-color: var(--border-color);
}

.filters input,
.filters select,
.modal input {
  min-height: 40px;
  border-color: var(--input-border);
  border-radius: 11px;
  background: var(--input-bg);
  color: var(--text-main);
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.filters input::placeholder,
.modal input::placeholder {
  color: var(--text-dim);
}

.filters input:focus,
.filters select:focus,
.modal input:focus {
  outline: none;
  border-color: #8d82ff;
  box-shadow: 0 0 0 3px rgba(141, 130, 255, 0.15);
}

.filters select option,
.role-select option {
  background: var(--modal-bg);
  color: var(--text-main);
}

.table-wrap {
  scrollbar-color: rgba(136, 126, 240, 0.5) transparent;
}

.table-wrap table {
  min-width: 680px;
  color: var(--text-main);
}

.table-wrap th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--table-head);
  color: var(--text-muted);
  font-size: 10px;
  letter-spacing: 0.075em;
  text-transform: uppercase;
}

.table-wrap td {
  border-bottom-color: var(--border-color);
  color: var(--text-muted);
  vertical-align: middle;
}

.table-wrap tbody tr {
  transition: background 140ms ease;
}

.table-wrap tbody tr:hover {
  background: var(--row-hover);
}

.table-wrap td b,
.table-wrap .cell-strong {
  color: var(--text-main);
}

.pill {
  display: inline-flex;
  align-items: center;
  border: 1px solid transparent;
  letter-spacing: 0.04em;
}

.pill.good { border-color: rgba(74, 222, 128, 0.2); background: rgba(74, 222, 128, 0.1); color: #4ade80; }
.pill.warn { border-color: rgba(251, 191, 36, 0.2); background: rgba(251, 191, 36, 0.1); color: #fbbf24; }
.pill.bad { border-color: rgba(248, 113, 113, 0.2); background: rgba(248, 113, 113, 0.1); color: #fb8585; }

.action-list {
  flex-wrap: wrap;
}

.action-list button,
.btn-receipt {
  min-height: 31px;
  border-color: var(--border-color);
  border-radius: 9px;
  background: rgba(125, 134, 255, 0.08);
  color: var(--text-main);
  transition: border-color 160ms ease, background 160ms ease, transform 160ms ease;
}

.action-list button:hover:not(:disabled),
.btn-receipt:hover:not(:disabled) {
  border-color: rgba(139, 130, 255, 0.48);
  background: rgba(125, 134, 255, 0.17);
  transform: translateY(-1px);
}

.btn-receipt {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  font-size: 11px;
  cursor: pointer;
}

.action-list button:disabled,
.btn-receipt:disabled,
.secondary:disabled {
  cursor: not-allowed;
  opacity: 0.52;
}

.empty {
  color: var(--text-muted);
}

.note {
  border-top-color: var(--border-color);
  background: rgba(125, 134, 255, 0.035);
  color: var(--text-muted);
  line-height: 1.6;
}

.avatar {
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.16);
}

.avatar-fallback {
  background: linear-gradient(145deg, #5689ff, #a05bf2 65%, #e66dbd);
}

.withdraw-callout {
  gap: 20px;
  border-color: rgba(88, 166, 255, 0.22);
  background:
    radial-gradient(ellipse at 85% 50%, rgba(162, 97, 255, 0.2), transparent 42%),
    linear-gradient(115deg, rgba(50, 124, 224, 0.15), rgba(30, 207, 192, 0.07));
  box-shadow: var(--accent-glow);
}

.withdraw-callout span {
  line-height: 1.7;
}

.withdraw-btn,
.primary {
  border-radius: 11px;
  background: linear-gradient(110deg, #468bff, #7a68f4 57%, #bc62d8);
  box-shadow: 0 8px 22px rgba(108, 91, 238, 0.24);
  transition: transform 180ms ease, box-shadow 180ms ease, filter 180ms ease;
}

.withdraw-btn:hover,
.primary:hover {
  filter: brightness(1.08);
  transform: translateY(-2px);
  box-shadow: 0 12px 28px rgba(108, 91, 238, 0.32);
}

.alert {
  border: 1px solid rgba(248, 113, 113, 0.24);
  border-radius: 12px;
  background: rgba(248, 113, 113, 0.09);
  color: #fb8585;
}

.modal-back {
  padding: 20px;
  background: rgba(5, 7, 18, 0.72);
  backdrop-filter: blur(12px);
}

.modal {
  border-color: var(--border-hover);
  box-shadow: 0 28px 90px rgba(0, 0, 0, 0.38);
}

.audit-row {
  border-bottom-color: var(--border-color);
}

.audit-row > div:nth-child(2) b {
  color: var(--text-main);
}

.audit-row > div:nth-child(2) span,
.audit-row time {
  color: var(--text-muted);
}

.admin-page :is(button, input, select):focus-visible {
  outline: 2px solid #9b8cff;
  outline-offset: 3px;
}

@media (max-width: 1250px) {
  .topbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .top-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 1100px) {
  .stat-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 850px) {
  .admin-page {
    display: block;
    padding-bottom: 12px;
  }

  .admin-sidebar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    width: 100%;
    height: auto;
    padding: 10px 14px;
    border-right: 0;
    border-bottom: 1px solid var(--border-color);
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.12);
  }

  .admin-sidebar > div:first-child {
    min-width: 0;
  }

  .brand {
    display: none;
  }

  .admin-page nav {
    flex-direction: row;
    gap: 7px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .admin-page nav::-webkit-scrollbar {
    display: none;
  }

  .admin-page .nav {
    width: auto;
    min-height: 40px;
    flex: 0 0 auto;
    padding: 9px 11px;
    font-size: 11px;
    white-space: nowrap;
  }

  .admin-page .nav:hover {
    transform: translateY(-1px);
  }

  .admin-sidebar .sidebar-bottom {
    flex: 0 0 auto;
    margin-top: 9px;
  }

  .admin-sidebar .mini-user {
    display: none;
  }

  .admin-sidebar .logout {
    width: auto;
    min-height: 38px;
    padding: 8px 10px;
    white-space: nowrap;
  }

  .admin-main {
    width: 100%;
    padding: 22px;
  }
}

@media (max-width: 560px) {
  .admin-main {
    padding: 14px;
  }

  .topbar {
    gap: 17px;
    padding: 20px;
    margin-bottom: 18px;
    border-radius: 19px;
  }

  .topbar p {
    font-size: 12px;
  }

  .top-actions {
    width: 100%;
    gap: 8px;
  }

  .top-actions > * {
    max-width: 100%;
  }

  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 18px;
  }

  .stat {
    padding: 15px;
    border-radius: 15px;
  }

  .stat strong {
    font-size: 19px;
  }

  .two-col {
    gap: 0;
  }

  .panel {
    margin-bottom: 16px;
    border-radius: 16px;
  }

  .panel-head {
    padding: 17px 18px;
  }

  .filters {
    padding: 14px 16px;
  }

  .filters input,
  .filters select {
    min-width: 100%;
  }

  .withdraw-callout {
    align-items: flex-start;
    flex-direction: column;
    padding: 18px;
  }

  .withdraw-btn {
    justify-content: center;
    width: 100%;
  }

  .presence {
    padding: 10px 16px;
  }

  .presence-row {
    flex-wrap: wrap;
    gap: 8px 12px;
  }

  .presence-row .grow {
    min-width: calc(100% - 60px);
  }
}

@media (max-width: 390px) {
  .admin-sidebar {
    padding-inline: 8px;
  }

  .admin-page .nav {
    gap: 6px;
    padding-inline: 9px;
    font-size: 10px;
  }

  .admin-sidebar .logout {
    gap: 5px;
    padding-inline: 7px;
    font-size: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .admin-page *,
  .admin-page *::before,
  .admin-page *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
`;