import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  XCircle,
} from 'lucide-react';
import { api, type AdminSupportersResponse, type SupporterRecord } from '../api';
import { useTheme } from '../theme';

const SESSION_KEY_STORAGE = 'supporters-admin-key';

const STATUS_STYLE: Record<SupporterRecord['status'], { bg: string; color: string; border: string; label: string }> = {
  pending: { bg: 'var(--amber-soft)', color: 'var(--amber)', border: 'var(--amber-border)', label: 'Pending' },
  verified: { bg: 'var(--teal-soft)', color: 'var(--teal)', border: 'var(--teal-border)', label: 'Verified' },
  rejected: { bg: 'var(--rose-soft)', color: 'var(--rose)', border: 'var(--rose-border)', label: 'Rejected' },
};

export function AdminSupportersView() {
  const { theme, toggleTheme } = useTheme();
  const [keyInput, setKeyInput] = useState('');
  const [activeKey, setActiveKey] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [data, setData] = useState<AdminSupportersResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (key: string) => {
    if (!key) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.adminListSupporters(key);
      setData(res);
      setActiveKey(key);
      try {
        sessionStorage.setItem(SESSION_KEY_STORAGE, key);
      } catch {
        // ignore storage errors
      }
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'Failed to load supporter submissions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeKey) {
      loadData(activeKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    loadData(keyInput.trim());
  };

  const handleLock = () => {
    setActiveKey('');
    setKeyInput('');
    setData(null);
    setError(null);
    try {
      sessionStorage.removeItem(SESSION_KEY_STORAGE);
    } catch {
      // ignore
    }
  };

  const handleAction = async (id: string, action: 'verify' | 'reject' | 'delete') => {
    if (!activeKey) return;
    setBusyId(id);
    setError(null);
    try {
      if (action === 'verify') await api.adminVerifySupporter(id, activeKey);
      if (action === 'reject') await api.adminRejectSupporter(id, activeKey);
      if (action === 'delete') await api.adminDeleteSupporter(id, activeKey);
      await loadData(activeKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${action} record.`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      <header
        className="sticky top-0 z-20 flex h-14 items-center justify-between border-b px-4 backdrop-blur-md lg:px-6"
        style={{ backgroundColor: 'var(--bg-header)', borderColor: 'var(--border-color)' }}
      >
        <div className="flex items-center gap-3">
          <a href="/" className="btn-secondary !px-2.5 !py-1 !text-xs">
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard
          </a>
          <h1 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Supporters Admin Review
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {data && (
            <>
              <button
                type="button"
                onClick={() => loadData(activeKey)}
                disabled={loading}
                className="btn-secondary !px-2.5 !py-1 !text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={handleLock}
                className="btn-secondary !px-2.5 !py-1 !text-xs"
              >
                <Lock className="h-3.5 w-3.5" />
                Lock
              </button>
            </>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-secondary !p-1.5"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 p-4 lg:p-6">
        {!data ? (
          <form onSubmit={handleUnlock} className="panel mx-auto mt-10 max-w-md space-y-4 p-6">
            <div className="flex items-center gap-2.5">
              <span
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border"
                style={{
                  borderColor: 'var(--accent-border)',
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                <KeyRound className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Private Admin Access
                </h2>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Enter <code className="font-mono">SUPPORTERS_ADMIN_KEY</code> to review submissions.
                </p>
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                Admin Key
              </span>
              <input
                type="password"
                required
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Enter SUPPORTERS_ADMIN_KEY"
                className="field-input"
                autoComplete="off"
              />
            </label>

            {error && <div className="callout-rose px-3 py-2 text-xs">{error}</div>}

            <button type="submit" disabled={loading} className="btn-primary w-full !py-2">
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Unlock Submissions
            </button>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Stored only in <code className="font-mono">sessionStorage</code> for this browser tab
              and never hardcoded in frontend source code.
            </p>
          </form>
        ) : (
          <>
            {error && <div className="callout-rose px-4 py-2.5 text-xs">{error}</div>}

            {/* Summary cards */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="panel p-4" style={{ borderTop: '2px solid var(--border-strong)' }}>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Total Submissions</div>
                <div className="mt-1 font-mono text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {data.summary.totalCount}
                </div>
              </div>
              <div className="panel p-4" style={{ borderTop: '2px solid var(--amber)' }}>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Pending</div>
                <div className="mt-1 font-mono text-xl font-bold" style={{ color: 'var(--amber)' }}>
                  {data.summary.pendingCount}{' '}
                  <span className="text-xs font-medium">· ₹{data.summary.pendingAmount.toFixed(0)}</span>
                </div>
              </div>
              <div className="panel p-4" style={{ borderTop: '2px solid var(--teal)' }}>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Verified</div>
                <div className="mt-1 font-mono text-xl font-bold" style={{ color: 'var(--teal)' }}>
                  {data.summary.verifiedCount}{' '}
                  <span className="text-xs font-medium">· ₹{data.summary.verifiedAmount.toFixed(0)}</span>
                </div>
              </div>
              <div className="panel p-4" style={{ borderTop: '2px solid var(--rose)' }}>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Rejected</div>
                <div className="mt-1 font-mono text-xl font-bold" style={{ color: 'var(--rose)' }}>
                  {data.summary.rejectedCount}{' '}
                  <span className="text-xs font-medium">· ₹{data.summary.rejectedAmount.toFixed(0)}</span>
                </div>
              </div>
            </div>

            {/* Submissions Table */}
            <div className="panel overflow-hidden">
              <div className="border-b px-4 py-3" style={{ borderColor: 'var(--border-color)' }}>
                <h2 className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                  All Submissions (Newest First)
                </h2>
              </div>

              {data.supporters.length === 0 ? (
                <div className="p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  No supporter submissions yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead
                      className="border-b text-[11px]"
                      style={{
                        borderColor: 'var(--border-color)',
                        backgroundColor: 'var(--bg-inset)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Name</th>
                        <th className="px-4 py-2.5 font-medium">Amount</th>
                        <th className="px-4 py-2.5 font-medium">UTR / Ref</th>
                        <th className="px-4 py-2.5 font-medium">Short Note</th>
                        <th className="px-4 py-2.5 font-medium">Status</th>
                        <th className="px-4 py-2.5 font-medium">Created</th>
                        <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.supporters.map((rec) => {
                        const badge = STATUS_STYLE[rec.status] ?? STATUS_STYLE.pending;
                        const isBusy = busyId === rec.id;
                        return (
                          <tr
                            key={rec.id}
                            className="border-b last:border-b-0 transition hover:bg-slate-500/5"
                            style={{ borderColor: 'var(--border-color)' }}
                          >
                            <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                              {rec.name}
                            </td>
                            <td className="px-4 py-3 font-mono font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                              ₹{Number.isInteger(rec.amount) ? rec.amount : rec.amount.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                              {rec.utr || '—'}
                            </td>
                            <td className="max-w-[220px] truncate px-4 py-3 text-[11px]" style={{ color: 'var(--text-secondary)' }} title={rec.note || ''}>
                              {rec.note || '—'}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className="inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold"
                                style={{
                                  backgroundColor: badge.bg,
                                  color: badge.color,
                                  borderColor: badge.border,
                                }}
                              >
                                {badge.label}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {new Date(rec.createdAt).toLocaleString()}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy || rec.status === 'verified'}
                                  onClick={() => handleAction(rec.id, 'verify')}
                                  className="btn-secondary !px-2 !py-1 !text-[11px]"
                                  style={{ color: 'var(--teal)' }}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Verify
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy || rec.status === 'rejected'}
                                  onClick={() => handleAction(rec.id, 'reject')}
                                  className="btn-secondary !px-2 !py-1 !text-[11px]"
                                  style={{ color: 'var(--amber)' }}
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Reject
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleAction(rec.id, 'delete')}
                                  className="btn-secondary !px-2 !py-1 !text-[11px]"
                                  style={{ color: 'var(--rose)' }}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
