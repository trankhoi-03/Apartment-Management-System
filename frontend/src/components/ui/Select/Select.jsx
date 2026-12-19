import { isValidElement, useId, useLayoutEffect, useRef } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { WarningCircleIcon } from '@phosphor-icons/react/dist/csr/WarningCircle';
import './Select.css';

const sizes = ['xs', 'sm', 'md', 'lg'];
const isText = value => typeof value === 'string' && value.trim().length > 0;

/** Single selection. Keep native form validation, focus, keyboard and mobile picker. */
export function Select({
  id, label, options = [], placeholder, size, fullWidth = true,
  helperText, error, leadingIcon, required, disabled, className = '',
  value, defaultValue, name, onChange, ...native
}) {
  const uid = useId();
  const control = useRef(null);
  const visibleValue = useRef(null);
  // Native select remains the source of truth; the decorative label only
  // supplies reliable ellipsis for customizable-select browser implementations.
  useLayoutEffect(() => {
    const select = control.current?.querySelector('select');
    if (!select) return;
    const sync = () => { if (visibleValue.current) visibleValue.current.textContent = select.selectedOptions[0]?.label ?? ''; };
    let frame;
    const settle = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(sync); };
    sync();
    select.addEventListener('change', settle);
    const form = select.form;
    form?.addEventListener('reset', settle);
    return () => { cancelAnimationFrame(frame); select.removeEventListener('change', settle); form?.removeEventListener('reset', settle); };
  });
  const fieldId = isText(id) ? id : uid;
  const invalid = isText(error);
  const hasOptions = options.length > 0;
  const hasPlaceholder = isText(placeholder) || !hasOptions;
  const describedBy = [native['aria-describedby'], isText(helperText) && uid + '-hint',
    invalid && uid + '-error'].filter(Boolean).join(' ');
  if (!isText(label)) {
    if (import.meta.env.DEV) console.warn('[Select] A visible label is required.');
    return null;
  }
  return (
    <div className="gk-select" data-size={sizes.includes(size) ? size : undefined}
      data-compact={!fullWidth || undefined} hidden={native.hidden}>
      <label className="gk-select__label" htmlFor={fieldId}>{label}{required && <span aria-hidden="true"> *</span>}</label>
      <div ref={control} className="gk-select__control" data-leading={isValidElement(leadingIcon) || undefined}>
        {isValidElement(leadingIcon) && <span className="gk-select__leading" aria-hidden="true">{leadingIcon}</span>}
        <select {...native} id={fieldId} name={name} className={`gk-select__value ${className}`.trim()}
          value={value} defaultValue={value === undefined ? defaultValue ?? (hasPlaceholder ? '' : undefined) : undefined}
          onChange={onChange} required={required} disabled={disabled || !hasOptions}
          multiple={false} aria-invalid={invalid || native['aria-invalid']} aria-describedby={describedBy || undefined}>
          {hasPlaceholder && <option value="" disabled={required || !hasOptions}>{hasOptions ? placeholder : 'Không có lựa chọn'}</option>}
          {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
        </select>
        <span className="gk-select__display" aria-hidden="true"><span ref={visibleValue} /></span>
        <span className="gk-select__caret" aria-hidden="true"><CaretDownIcon weight="regular" /></span>
      </div>
      {isText(helperText) && <div id={uid + '-hint'}>{helperText}</div>}
      {invalid && <div className="gk-select__error" id={uid + '-error'}><WarningCircleIcon weight="regular" aria-hidden="true" />{error}</div>}
    </div>
  );
}
