import ResultCard from './ResultCard';

function ResponsePanel({ response, selectedProductTitle, onSelectProduct }) {
  const sources = Array.isArray(response?.sources) ? response.sources : [];

  if (!response) {
    return (
      <section className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-4 text-sm text-slate-400">
        Your final answer and ranked options will appear here.
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-soft">
      <div>
        <p className="font-display text-xs uppercase tracking-[0.15em] text-lime-300/80">Summary</p>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-200/95">{response.summary}</p>
      </div>

      <div className="space-y-2.5">
        {response.results.map((item, index) => (
          <ResultCard
            key={`${item.title}-${index}`}
            title={item.title}
            description={item.description}
            tag={item.tag}
            index={index}
            isSelected={item.title === selectedProductTitle}
            onSelect={() => onSelectProduct?.(item)}
          />
        ))}
      </div>

      {sources.length > 0 && (
        <div>
          <p className="font-display text-xs uppercase tracking-[0.15em] text-slate-400">Sources</p>
          <ul className="mt-1 flex flex-wrap gap-2">
            {sources.map((source, index) => (
              <li key={`${source}-${index}`} className="rounded-full border border-white/10 bg-slate-900/70 px-2.5 py-1 text-[11px] text-slate-300">
              {source}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default ResponsePanel;
