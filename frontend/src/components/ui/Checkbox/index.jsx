import { useEffect, useId, useRef } from 'react';
import { CheckIcon, MinusIcon } from '@phosphor-icons/react';
import './Checkbox.css';

/** Native checkbox with a visual indicator, optional indeterminate state and whole-label target. */
export function Checkbox({ children, description, checked = false, indeterminate = false, disabled = false, className = '', leading, trailing, size, ...props }) {
  const input = useRef(null);
  const descriptionId = useId();
  const labelId = descriptionId + "-label";
  const describedBy = [props['aria-describedby'], description && descriptionId].filter(Boolean).join(' ');
  useEffect(() => { if (input.current) input.current.indeterminate = indeterminate; }, [indeterminate]);
  return <label className={`gk-checkbox ${className}`.trim()} data-disabled={disabled || undefined} data-selected={checked || indeterminate || undefined} data-size={size}>
    {leading}
    <span className="gk-checkbox__control">
      <input {...props} ref={input} type="checkbox" checked={checked} disabled={disabled} aria-describedby={describedBy || undefined} aria-labelledby={props['aria-labelledby'] || (!props['aria-label'] && children != null ? labelId : undefined)} />
      <span className="gk-checkbox__indicator" aria-hidden="true">{indeterminate ? <MinusIcon weight="bold" size={12} /> : <CheckIcon weight="bold" size={12} />}</span>
    </span>
    {(children != null || description) && <span className="gk-checkbox__label"><span id={labelId}>{children}</span>{description && <span id={descriptionId} className="gk-checkbox__description">{description}</span>}</span>}
    {trailing && <span className="gk-checkbox__trailing">{trailing}</span>}
  </label>;
}

