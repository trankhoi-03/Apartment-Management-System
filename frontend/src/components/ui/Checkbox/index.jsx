import { useEffect, useRef } from 'react';
import { CheckIcon, MinusIcon } from '@phosphor-icons/react';
import './Checkbox.css';

/** Native checkbox with a visual indicator, optional indeterminate state and whole-label target. */
export function Checkbox({ children, checked = false, indeterminate = false, disabled = false, className = '', ...props }) {
  const input = useRef(null);
  useEffect(() => { if (input.current) input.current.indeterminate = indeterminate; }, [indeterminate]);
  return <label className={`gk-checkbox ${className}`.trim()} data-disabled={disabled || undefined}>
    <span className="gk-checkbox__control">
      <input {...props} ref={input} type="checkbox" checked={checked} disabled={disabled} />
      <span className="gk-checkbox__indicator" aria-hidden="true">{indeterminate ? <MinusIcon weight="bold" size={12} /> : <CheckIcon weight="bold" size={12} />}</span>
    </span>
    <span className="gk-checkbox__label">{children}</span>
  </label>;
}
