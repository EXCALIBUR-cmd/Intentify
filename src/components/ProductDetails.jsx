import { useEffect, useState } from 'react';

const LINK_LABELS = [
  { key: 'amazon', label: 'Amazon' },
  { key: 'flipkart', label: 'Flipkart' },
  { key: 'official', label: 'Official Website' }
];

const DEBUG_MODE = true;

function toSafeHref(link) {
  if (typeof link !== 'string' || !link.trim()) {
    return '';
  }

  if (/^https?:\/\//i.test(link)) {
    return link;
  }

  return `https://${link}`;
}

function ProductDetails({ product, fallbackSources = [] }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
    if (product?.image) {
      console.log(`[ProductDetails] Selected product "${product.title}" with image:`, product.image.substring(0, 100));
    } else {
      console.log(`[ProductDetails] Selected product "${product?.title}" with NO image`);
    }
  }, [product?.image, product?.title]);

  if (!product) {
    return (
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-slate-300 shadow-soft backdrop-blur">
        <p className="font-display text-sm uppercase tracking-[0.2em] text-slate-400">Product details</p>
        <p className="mt-4 text-sm text-slate-300/80">Select a result card to view detailed product information.</p>
      </section>
    );
  }

  const links = product.links || {};
  const specs = Array.isArray(product.specs) ? product.specs.filter(Boolean) : [];
  const sources = Array.isArray(product.sources) && product.sources.length ? product.sources : fallbackSources;
  const canShowImage = Boolean(product.image) && !imageFailed;

  return (
    <section key={product.title} className="animate-fadeUp rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/80 via-slate-900/65 to-slate-800/70 p-6 shadow-soft backdrop-blur transition-all duration-300">
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 shadow-soft">
          {canShowImage ? (
            <img
              src={product.image}
              alt={product.title}
              className="h-60 w-full object-cover"
              loading="eager"
              fetchpriority="high"
              referrerPolicy="no-referrer"
              onError={() => {
                console.warn(`[ProductDetails] Image failed to load: ${product.image.substring(0, 100)}`);
                setImageFailed(true);
              }}
            />
          ) : (
            <div className="flex h-60 items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 text-center text-xs uppercase tracking-[0.2em] text-slate-400">
              No image available
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div>
            <p className="font-display text-xs uppercase tracking-[0.2em] text-lime-300/80">Selected product</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink">{product.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300/85">{product.description}</p>
          </div>

          <div>
            <p className="font-display text-xs uppercase tracking-[0.18em] text-slate-400">Key specs</p>
            {specs.length ? (
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {specs.map((spec, index) => (
                  <li key={`${spec}-${index}`} className="rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-sm text-slate-200">
                    {spec}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-400">No detailed specs available from the snippet.</p>
            )}
          </div>

          <div>
            <p className="font-display text-xs uppercase tracking-[0.18em] text-slate-400">Buying links</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {LINK_LABELS.map(({ key, label }) => {
                const href = toSafeHref(links[key]);
                const disabled = !href;

                return (
                  <a
                    key={key}
                    href={href || '#'}
                    target="_blank"
                    rel="noreferrer noopener"
                    onClick={(event) => {
                      if (disabled) {
                        event.preventDefault();
                      }
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                      disabled
                        ? 'cursor-not-allowed border border-white/10 bg-slate-900/40 text-slate-500'
                        : 'border border-lime-300/40 bg-lime-300/15 text-lime-200 hover:bg-lime-300/25'
                    }`}
                  >
                    {label}
                  </a>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-3">
              <p className="font-display text-[11px] uppercase tracking-[0.16em] text-slate-400">Rating</p>
              <p className="mt-1 text-sm text-slate-200">{product.rating || 'Rating unavailable'}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-3">
              <p className="font-display text-[11px] uppercase tracking-[0.16em] text-slate-400">Source</p>
              <p className="mt-1 text-sm text-slate-200">{sources[0] || 'Source unavailable'}</p>
            </div>
          </div>

          <div>
            <p className="font-display text-xs uppercase tracking-[0.18em] text-slate-400">Sources</p>
            {sources.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {sources.map((source, index) => (
                  <a
                    key={`${source}-${index}`}
                    href={toSafeHref(source)}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="rounded-full border border-white/10 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 hover:border-white/25"
                  >
                    {source}
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-400">No sources available.</p>
            )}
          </div>
        </div>
      </div>

      {DEBUG_MODE && product.image && (
        <div className="mt-4 rounded-xl border border-white/15 bg-slate-900/60 p-3 text-xs font-mono text-slate-400">
          <p className="mb-1 font-display text-[10px] uppercase tracking-[0.16em] text-slate-500">Debug: Image URL</p>
          <p className="break-all">{product.image}</p>
        </div>
      )}
    </section>
  );
}

export default ProductDetails;
