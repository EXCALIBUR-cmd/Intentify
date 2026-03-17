function Loader() {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-soft">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-2.5 w-2.5 animate-pulseSoft rounded-full bg-lime-300" />
        <p className="text-sm text-slate-200">Thinking... Analyzing your intent...</p>
      </div>
    </section>
  );
}

export default Loader;
