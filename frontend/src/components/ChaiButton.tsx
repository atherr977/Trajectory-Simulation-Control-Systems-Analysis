import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';

// Replace with your own UPI ID or external payment link before deploying publicly.
const SUPPORT_CONFIG = {
  upiId: '', // e.g. 'yourname@okaxis'
  externalUrl: '', // e.g. 'https://buymeacoffee.com/yourhandle'
};

interface Tier {
  amount: number;
  label: string;
  note: string;
}

const TIERS: Tier[] = [
  { amount: 20, label: 'Noon Chai', note: 'A warm cup to keep simulations running' },
  { amount: 50, label: 'Noon Chai + Girdé', note: 'Classic Kashmiri chai with crisp girdé' },
  { amount: 100, label: 'Late-Night Lab Cup', note: 'For ODE debugging & project docs' },
];

export function ChaiButton() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number>(50);
  const [copied, setCopied] = useState(false);

  const activeTier = TIERS.find((t) => t.amount === selected) ?? TIERS[1];

  const handleCopyUpi = async () => {
    if (!SUPPORT_CONFIG.upiId) return;
    try {
      await navigator.clipboard.writeText(SUPPORT_CONFIG.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="chai-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] sm:text-xs"
        aria-label="Buy Me a Noon Chai Cup"
      >
        <span aria-hidden="true">☕</span>
        <span>Buy Me a Noon Chai Cup</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="chai-modal-title"
        >
          <div
            className="modal-enter panel w-full max-w-sm overflow-hidden p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="chai-modal-title"
                  className="text-base font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  ☕ Buy Me a Noon Chai Cup
                </h2>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  If this simulation lab helped you learn or explore trajectories, you can support
                  its author with a cup of Noon Chai.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 transition hover:bg-slate-200/60 dark:hover:bg-slate-700/50"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {TIERS.map((tier) => {
                const isSelected = selected === tier.amount;
                return (
                  <button
                    key={tier.amount}
                    type="button"
                    onClick={() => setSelected(tier.amount)}
                    className="flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition"
                    style={{
                      borderColor: isSelected ? '#d97706' : 'var(--border-color)',
                      backgroundColor: isSelected ? 'var(--amber-soft)' : 'var(--bg-inset)',
                    }}
                  >
                    <div>
                      <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {tier.label}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {tier.note}
                      </div>
                    </div>
                    <span
                      className="font-mono text-sm font-bold tabular-nums"
                      style={{ color: isSelected ? '#b45309' : 'var(--text-primary)' }}
                    >
                      ₹{tier.amount}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              {SUPPORT_CONFIG.externalUrl ? (
                <a
                  href={SUPPORT_CONFIG.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="chai-btn flex w-full items-center justify-center rounded-lg px-4 py-2 text-xs"
                >
                  Continue · ₹{activeTier.amount} ({activeTier.label})
                </a>
              ) : SUPPORT_CONFIG.upiId ? (
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="chai-btn flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied
                    ? 'UPI ID copied!'
                    : `Copy UPI (${SUPPORT_CONFIG.upiId}) · ₹${activeTier.amount}`}
                </button>
              ) : (
                <div
                  className="rounded-lg border px-3 py-2.5 text-[11px] leading-relaxed"
                  style={{
                    borderColor: 'var(--border-color)',
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Selected: <strong style={{ color: 'var(--text-primary)' }}>₹{activeTier.amount} — {activeTier.label}</strong>.
                  <br />
                  Payment details aren&apos;t linked yet. Add your UPI ID or link in{' '}
                  <code className="font-mono text-[10px]">frontend/src/components/ChaiButton.tsx</code>{' '}
                  to enable direct contributions.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
