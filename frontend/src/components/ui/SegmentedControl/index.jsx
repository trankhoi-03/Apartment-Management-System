import './SegmentedControl.css';

/** Single choice among a small set of labelled options. Native buttons keep Tab/Enter/Space. */
export function SegmentedControl({ options, value, onChange, label, className = '', disabled = false }) {
  return <div className={`gk-segmented ${className}`.trim()} role="group" aria-label={label}>
    {options.map(option => <button key={option.value} type="button"
      aria-pressed={option.value === value} disabled={disabled || option.disabled}
      onClick={() => { if (value !== option.value) onChange(option.value); }}>{option.label}</button>)}
  </div>;
}
