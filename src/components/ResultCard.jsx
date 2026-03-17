const TAG_STYLES = {
  best: 'border-lime-300/40 bg-lime-300/10 text-lime-200',
  value: 'border-sky-300/40 bg-sky-300/10 text-sky-200',
  alternative: 'border-white/15 bg-white/5 text-slate-200'
};

function ResultCard({ title, description, tag, index, onSelect, isSelected }) {
  const tagLabel = typeof tag === 'string' ? tag : 'alternative';
  const normalizedTag = tagLabel.toLowerCase();
  const tagClassName = TAG_STYLES[normalizedTag] || TAG_STYLES.alternative;

  return (
    <article
      className={`animate-fadeUp cursor-pointer rounded-xl border p-3 shadow-soft transition-all duration-300 ${
        isSelected
          ? 'border-lime-300/45 bg-slate-800/95 ring-1 ring-lime-300/35'
          : 'border-white/10 bg-slate-900/70 hover:border-white/20 hover:bg-slate-900/90'
      }`}
      style={{ animationDelay: `${index * 80}ms` }}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-sm font-semibold text-slate-100">{title}</h3>
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${tagClassName}`}>
          {tagLabel}
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-300/85">{description}</p>
    </article>
  );
}

export default ResultCard;
