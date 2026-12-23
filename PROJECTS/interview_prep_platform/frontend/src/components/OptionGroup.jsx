import React from 'react';

/** A labelled row of pill buttons (single choice). */
export default function OptionGroup({ step, label, options, value, onChange }) {
  return (
    <div>
      <p className="mb-2.5 flex items-center gap-2 text-sm font-bold">
        {step && (
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs text-brand">
            {step}
          </span>
        )}
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
              value === opt
                ? 'border-brand bg-brand text-on-brand shadow-card'
                : 'border-line bg-surface text-ink hover:bg-soft'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
