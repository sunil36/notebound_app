import { AlertCircle, Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Loading notes...' }: { label?: string }) {
  return (
    <div className="state-card" role="status" aria-live="polite">
      <Loader2 size={26} className="spin" />
      <p style={{ margin: 0, fontWeight: 700 }}>{label}</p>
      <style>{`
        .spin { animation: nb-spin 0.9s linear infinite; }
        @keyframes nb-spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state-card" role="alert">
      <AlertCircle size={28} color="var(--danger)" />
      <h3 style={{ fontSize: '1.15rem' }}>Something went wrong</h3>
      <p style={{ margin: 0, color: 'var(--ink-muted)', maxWidth: 420 }}>{message}</p>
      {onRetry && (
        <button type="button" className="pill-btn pill-btn-ink" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="state-card">
      <h3 style={{ fontSize: '1.2rem' }}>{title}</h3>
      <p style={{ margin: 0, color: 'var(--ink-muted)', maxWidth: 420 }}>{description}</p>
      {action}
    </div>
  );
}
