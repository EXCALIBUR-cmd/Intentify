function InputBox({ value, onChange, onSubmit, disabled }) {
  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 shadow-soft backdrop-blur">
      <textarea
        className="h-28 w-full resize-none rounded-xl border border-white/10 bg-slate-950/70 p-3 font-body text-sm text-slate-100 outline-none transition placeholder:text-slate-400/80 focus:border-lime-300/55 focus:shadow-focus"
        placeholder="What do you want to do?"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
      />
      <button
        type="button"
        onClick={onSubmit}
        disabled={disabled}
        className="inline-flex w-full items-center justify-center rounded-xl bg-lime-300 px-4 py-2.5 font-display text-sm font-semibold text-slate-900 transition hover:bg-lime-200 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {disabled ? 'Analyzing your intent...' : 'Submit'}
      </button>
    </div>
  );
}

export default InputBox;
