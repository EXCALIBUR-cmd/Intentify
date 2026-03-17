function ErrorMessage({ message }) {
  return (
    <section className="rounded-2xl border border-red-500/40 bg-red-950/50 p-3.5">
      <div className="flex gap-2">
        <span className="flex-shrink-0 text-lg">⚠️</span>
        <div>
          <p className="font-display text-sm font-semibold text-red-200">Something went wrong</p>
          <p className="mt-1 text-xs text-red-100/75">{message}</p>
        </div>
      </div>
    </section>
  );
}

export default ErrorMessage;
