import { isValidElement, useId } from 'react';
import { WarningCircleIcon } from '@phosphor-icons/react/dist/csr/WarningCircle';
import './Input.css';

const types = ['text', 'email', 'tel', 'password', 'search', 'number', 'url'];
const sizes = ['xs', 'sm', 'md', 'lg'];
const isText = value => typeof value === 'string' && value.trim().length > 0;

const isIcon = node => isValidElement(node) && (node.type === 'svg' || typeof node.type !== 'string');

/** Trường nhập một dòng. Ref và thuộc tính HTML chuyển đến input gốc. */
export function Input({
  id, label, type = 'text', size, fullWidth = true, helperText, error,
  prefix, suffix, leadingIcon, trailingIcon, trailingAction,
  required, disabled, readOnly, className = '', ...native
}) {
  const uid = useId();
  const fieldId = isText(id) ? id : uid;
  const action = isText(trailingAction?.label) && isIcon(trailingAction.icon)
    && typeof trailingAction.onClick === 'function' ? trailingAction : null;
  if (!isText(label) || !types.includes(type) || native.children != null || native.dangerouslySetInnerHTML) {
    if (import.meta.env.DEV) console.warn('[Input] Provide a visible label and a supported single-line type without children.');
    return null;
  }
  if (import.meta.env.DEV && trailingAction && !action) {
    console.warn('[Input] trailingAction requires a label, icon and onClick.');
  }
  const invalid = isText(error);
  const describedBy = [
    native['aria-describedby'], isText(prefix) && uid + '-prefix', isText(suffix) && uid + '-suffix',
    invalid && uid + '-error', isText(helperText) && uid + '-hint',
  ].filter(Boolean).join(' ');

  return (
    <div className="gk-input" data-size={sizes.includes(size) ? size : undefined}
      data-compact={!fullWidth || undefined} hidden={native.hidden}>
      <label className="gk-input__label" htmlFor={fieldId}>
        {label}{required && <span aria-hidden="true"> *</span>}
      </label>
      <div className="gk-input__control">
        {isIcon(leadingIcon) && <span aria-hidden="true">{leadingIcon}</span>}
        {isText(prefix) && <span id={uid + '-prefix'}>{prefix}</span>}
        <input {...native} id={fieldId} type={type} className={`gk-input__value ${className}`.trim()}
          required={required} disabled={disabled} readOnly={readOnly}
          aria-invalid={invalid || native['aria-invalid']} aria-describedby={describedBy || undefined} />
        {isText(suffix) && <span id={uid + '-suffix'}>{suffix}</span>}
        {action ? (
          <button className="gk-input__action" type="button" aria-label={action.label}
            disabled={disabled} onClick={action.onClick}>
            <span aria-hidden="true">{action.icon}</span>
          </button>
        ) : isIcon(trailingIcon) && <span aria-hidden="true">{trailingIcon}</span>}
      </div>
      {isText(helperText) && <div id={uid + '-hint'}>{helperText}</div>}
      {invalid && <div className="gk-input__error" id={uid + '-error'}>
        <WarningCircleIcon aria-hidden="true" />{error}
      </div>}
    </div>
  );
}
