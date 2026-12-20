export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const containerClass = fullScreen
    ? 'min-h-[60vh] flex flex-col items-center justify-center gap-3'
    : 'py-12 flex flex-col items-center justify-center gap-3';

  return (
    <div className={containerClass} role="status" aria-live="polite">
      <div className="w-9 h-9 rounded-full border-[3px] border-brand-100 border-t-brand-600 animate-spin" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
