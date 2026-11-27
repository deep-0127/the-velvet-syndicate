'use client';

import { Flag, X, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { getSupabaseClient } from '@/lib/supabase';

interface IssueReporterModalProps {
  open: boolean;
  onClose: () => void;
  phase: string;
  consoleErrors: string[];
}

const CATEGORIES = [
  { id: 'rules_bug', label: 'Rules / Edge-Case Bug' },
  { id: 'sync_connection', label: 'Sync / Connection' },
  { id: 'balance_feedback', label: 'Balance Feedback' },
  { id: 'ui_mobile_glitch', label: 'UI / Mobile Glitch' },
  { id: 'abuse', label: 'Abuse' },
  { id: 'feature_request', label: 'Feature Request' },
] as const;

export function IssueReporterModal({
  open,
  onClose,
  phase,
  consoleErrors,
}: IssueReporterModalProps) {
  const [category, setCategory] = useState<string>('rules_bug');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim().length < 5) {
      setErrorMsg('Please describe the issue in at least a few words.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);

    // Spoiler-safe client payload: NEVER includes hidden roles
    const uiMetadata = {
      viewport:
        typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'unknown',
      app_version: '1.0.0-phase1',
      phase,
      console_error_tail: consoleErrors.slice(-5),
      submitted_at: new Date().toISOString(),
    };

    try {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data, error } = await supabase.functions.invoke('report-issue', {
          body: { category, description: description.trim(), ui_metadata: uiMetadata },
        });
        if (error) throw error;
        setSubmittedId(data?.report_id ?? `vs-${Date.now()}`);
      } else {
        // Offline / local Tabletop mode fallback: store locally for later sync
        const localId = `local-${Date.now().toString(36)}`;
        const existing = JSON.parse(localStorage.getItem('velvet_issue_queue') || '[]');
        existing.push({ id: localId, category, description: description.trim(), uiMetadata });
        localStorage.setItem('velvet_issue_queue', JSON.stringify(existing));
        setSubmittedId(localId);
      }
      setDescription('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit report right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Universal Issue Reporter"
    >
      <div className="velvet-card w-full max-w-lg rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b velvet-hairline bg-[#141210]">
          <div className="flex items-center gap-2.5">
            <Flag className="w-4 h-4 text-[#E0C097]" />
            <div>
              <p className="text-[10px] tracking-[0.26em] uppercase text-[#A88B64]">
                SPOILER-SAFE DIAGNOSTICS
              </p>
              <h2 className="font-display text-base tracking-wider text-[#E0C097]">
                REPORT AN ISSUE
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmittedId(null);
              onClose();
            }}
            className="p-1.5 rounded-lg border velvet-hairline text-[#A88B64] hover:text-[#E0C097]"
            aria-label="Close Issue Reporter"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          {submittedId ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#6FCF97] mx-auto" />
              <h3 className="font-display text-lg text-[#E0C097]">DISPATCH LOGGED</h3>
              <p className="text-xs text-[#A88B64] max-w-sm mx-auto">
                Reference <span className="text-[#E0C097] tabular-nums">{submittedId}</span> saved
                without exposing any player roles.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  onClose();
                }}
                className="mt-2 px-4 py-2 rounded-md border border-[#E0C097]/40 text-xs uppercase tracking-widest text-[#E0C097] hover:bg-[#E0C097]/10"
              >
                Return to Table
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-[#A88B64] mb-2">
                  Category
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={`px-3 py-2 rounded-md border text-xs text-left transition ${
                        category === c.id
                          ? 'border-[#E0C097] bg-[#E0C097]/15 text-[#E0C097]'
                          : 'velvet-hairline bg-[#0E0D0B] text-[#A88B64] hover:text-[#E0C097]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-[#A88B64] mb-1.5">
                  What happened?
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the rule interaction, UI glitch, or suggestion..."
                  className="w-full rounded-md bg-[#0E0D0B] border velvet-hairline p-3 text-sm text-[#E0C097] placeholder:text-[#A88B64]/50 focus:outline-none focus:border-[#E0C097]"
                />
              </div>

              <div className="flex items-start gap-2 p-3 rounded-md bg-[#2D6A4F]/15 border border-[#2D6A4F]/40 text-[11px] text-[#A8D5BE]">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Spoiler-safe: Only viewport, phase (<strong className="uppercase">{phase}</strong>
                  ), and console tail leave your device. Game snapshots attach server-side only.
                </span>
              </div>

              {errorMsg && <p className="text-xs text-[#F09A9B]">{errorMsg}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-md border velvet-hairline text-xs uppercase tracking-widest text-[#A88B64] hover:text-[#E0C097]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-md bg-[#E0C097] text-[#0E0D0B] text-xs font-semibold uppercase tracking-widest hover:bg-[#ebd1ad] disabled:opacity-50"
                >
                  {submitting ? 'Sending...' : 'Submit Report'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
