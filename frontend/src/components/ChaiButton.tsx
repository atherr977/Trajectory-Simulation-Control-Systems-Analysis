import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Heart, Loader2, Smartphone, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api';

const UPI_ID = 'atherr977-1@okicici';
const PAYEE_NAME = 'Athar Ashraf';
const CURRENCY = 'INR';

interface Tier {
  amount: number;
  label: string;
  popular?: boolean;
}

const TIERS: Tier[] = [
  { amount: 1, label: 'Token of Love' },
  { amount: 35, label: 'One Cup of Noon Chai', popular: true },
  { amount: 50, label: 'Noon Chai + Girdé' },
];

function buildUpiUri(amount: number): string {
  const amtStr = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  const note = `Noon Chai Cup Support (INR ${amtStr})`;
  return `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${amtStr}&cu=${CURRENCY}&tn=${encodeURIComponent(note)}`;
}

async function copyTextWithFallback(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // fall through to textarea fallback
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
  } finally {
    document.body.removeChild(textarea);
  }
}

export function ChaiButton() {
  const [open, setOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState<number>(35);
  const [amountInput, setAmountInput] = useState<string>('35');
  const [name, setName] = useState('');
  const [utr, setUtr] = useState('');
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedRecently, setCopiedRecently] = useState(false);

  const parsedAmount = useMemo(() => {
    const val = parseFloat(amountInput);
    return Number.isFinite(val) && val >= 1 ? Math.round(val * 100) / 100 : selectedTier;
  }, [amountInput, selectedTier]);

  const upiUri = useMemo(() => buildUpiUri(parsedAmount), [parsedAmount]);
  const displayAmount = Number.isInteger(parsedAmount) ? String(parsedAmount) : parsedAmount.toFixed(2);

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  // Lock body scroll & listen for Escape when open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, handleClose]);

  const handleSelectTier = (amount: number) => {
    setSelectedTier(amount);
    setAmountInput(String(amount));
    setFormError(null);
  };

  const handleCopyUpi = async () => {
    await copyTextWithFallback(UPI_ID);
    setCopiedRecently(true);
    setToast(`UPI ID copied: ${UPI_ID}`);
    window.setTimeout(() => setCopiedRecently(false), 1800);
    window.setTimeout(() => setToast(null), 2400);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Please enter your name.');
      return;
    }
    const amt = parseFloat(amountInput);
    if (!Number.isFinite(amt) || amt < 1) {
      setFormError('Please enter an amount of at least ₹1.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitSupporter({
        name: trimmedName,
        amount: Math.round(amt * 100) / 100,
        utr: utr.trim() || undefined,
        note: note.trim() || undefined,
      });
      setSuccessMsg(res.message);
      setName('');
      setUtr('');
      setNote('');
      setAmountInput(String(selectedTier));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buy Me a Noon Chai Cup"
        className="chai-btn inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs"
      >
        <span aria-hidden="true">☕</span>
        <span className="hidden lg:inline">Buy Me a Noon Chai Cup</span>
        <span className="lg:hidden">Noon Chai</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="noon-chai-modal-title"
            onClick={handleClose}
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-[3px]"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="modal-enter relative my-auto max-h-[calc(100vh-2rem)] w-full max-w-[768px] overflow-y-auto rounded-[12px] border p-5 sm:p-6"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-color)',
                boxShadow: 'var(--shadow-md)',
              }}
            >
            {/* Close X */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-lg p-1.5 transition hover:bg-slate-500/10"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-4 w-4" />
            </button>

            {/* Header Row */}
            <div className="flex flex-col gap-1 pr-9 sm:flex-row sm:items-baseline sm:justify-between">
              <div>
                <h2
                  id="noon-chai-modal-title"
                  className="text-lg font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Buy Me a Noon Chai Cup ☕
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  If this simulation lab helped you, fuel the next update via UPI.
                </p>
              </div>
              <span
                className="shrink-0 font-mono text-[11px] font-medium"
                style={{ color: 'var(--text-muted)' }}
              >
                {PAYEE_NAME} · {CURRENCY === 'INR' ? 'UPI' : CURRENCY}
              </span>
            </div>

            {/* Tier Selector Row */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {TIERS.map((tier) => {
                const isSelected = selectedTier === tier.amount && Number(amountInput) === tier.amount;
                return (
                  <button
                    key={tier.amount}
                    type="button"
                    onClick={() => handleSelectTier(tier.amount)}
                    className="relative flex flex-col items-start rounded-lg border px-3.5 py-3 text-left transition"
                    style={
                      isSelected
                        ? {
                            background: 'linear-gradient(135deg, #FFDD00 0%, #FFB800 100%)',
                            color: '#09090b',
                            borderColor: 'rgba(217, 119, 6, 0.45)',
                            boxShadow: '0 4px 14px rgba(255, 184, 0, 0.25)',
                          }
                        : {
                            backgroundColor: 'var(--bg-inset)',
                            color: 'var(--text-primary)',
                            borderColor: 'var(--border-color)',
                          }
                    }
                  >
                    {tier.popular && (
                      <span
                        className="absolute right-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide"
                        style={
                          isSelected
                            ? { backgroundColor: '#09090b', color: '#FFDD00' }
                            : { backgroundColor: 'var(--amber-soft)', color: 'var(--amber)', border: '1px solid var(--amber-border)' }
                        }
                      >
                        Most Popular
                      </span>
                    )}
                    <span className="font-mono text-lg font-bold leading-none tabular-nums">
                      ₹{tier.amount}
                    </span>
                    <span
                      className={`mt-1.5 text-xs ${isSelected ? 'font-bold text-[#09090b]' : 'font-medium'}`}
                      style={!isSelected ? { color: 'var(--text-secondary)' } : undefined}
                    >
                      {tier.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Two-Column Body */}
            <div
              className="mt-5 grid grid-cols-1 gap-6 border-t pt-5 md:grid-cols-2"
              style={{ borderColor: 'var(--border-color)' }}
            >
              {/* Left Column: Dynamic UPI Payment */}
              <div className="flex flex-col items-center text-center">
                <div
                  className="text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  SCAN WITH GPAY / PHONEPE / PAYTM / BHIM
                </div>
                <div
                  className="mt-1 text-xs font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Paying <strong className="font-mono">₹{displayAmount}</strong> to {PAYEE_NAME}
                </div>

                {/* Always crisp white padded box so scanners read cleanly in dark mode */}
                <div className="my-4 inline-flex items-center justify-center rounded-lg bg-white p-3 shadow-sm ring-1 ring-black/10">
                  <QRCodeSVG
                    value={upiUri}
                    size={168}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#09090b"
                  />
                </div>

                <div
                  className="flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2"
                  style={{
                    borderColor: 'var(--border-color)',
                    backgroundColor: 'var(--bg-inset)',
                  }}
                >
                  <code
                    className="truncate font-mono text-xs font-medium"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {UPI_ID}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="btn-secondary shrink-0 !px-2.5 !py-1 !text-[11px]"
                  >
                    {copiedRecently ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedRecently ? 'Copied' : 'Copy UPI ID'}
                  </button>
                </div>

                <a
                  href={upiUri}
                  className="chai-btn mt-3 inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 text-xs"
                >
                  <Smartphone className="h-4 w-4" />
                  Pay ₹{displayAmount} via UPI App
                </a>
              </div>

              {/* Right Column: Submission Form */}
              <form onSubmit={handleSubmit} className="flex flex-col space-y-3">
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    I&apos;ve Paid – Add Me to Supporters
                  </h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    Submissions are saved as <strong>pending</strong> and verified manually against
                    UPI records.
                  </p>
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Name <span style={{ color: 'var(--rose)' }}>*</span>
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="field-input !font-sans"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Amount Paid (₹) <span style={{ color: 'var(--rose)' }}>*</span>
                  </span>
                  <input
                    type="number"
                    required
                    min={1}
                    step="any"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="field-input"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    UPI Reference / UTR (optional)
                  </span>
                  <input
                    type="text"
                    maxLength={64}
                    value={utr}
                    onChange={(e) => setUtr(e.target.value)}
                    placeholder="e.g. 435612345678 (helps verify faster)"
                    className="field-input"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Short Note (optional)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Say hi or leave feedback…"
                    className="field-input resize-none !font-sans"
                  />
                </label>

                {formError && (
                  <div className="callout-rose px-3 py-2 text-[11px]">{formError}</div>
                )}

                {successMsg && (
                  <div className="callout-teal px-3 py-2 text-[11px]">{successMsg}</div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary mt-auto w-full !py-2.5"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Heart className="h-3.5 w-3.5" />
                  )}
                  {submitting ? 'Submitting…' : "I've Paid – Add Me to Supporters"}
                </button>
              </form>
            </div>
            </div>
          </div>,
          document.body
        )}

      {/* Fixed Bottom-Right Copy Toast */}
      {toast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-[110] flex items-center gap-2 rounded-lg border px-3.5 py-2.5 font-mono text-xs shadow-lg"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--amber-border)',
              color: 'var(--text-primary)',
            }}
          >
            <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--teal)' }} />
            <span>{toast}</span>
          </div>,
          document.body
        )}
    </>
  );
}
