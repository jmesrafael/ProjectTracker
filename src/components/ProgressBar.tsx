export function ProgressBar({ value, className = "" }: { value: number; className?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 ${className}`}>
      <div
        className="h-full rounded-full bg-neutral-900 transition-all"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
