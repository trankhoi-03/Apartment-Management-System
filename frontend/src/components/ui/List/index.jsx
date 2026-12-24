import { CheckIcon } from '@phosphor-icons/react';
import { Badge } from '../Badge';
import { Checkbox } from '../Checkbox';
import './List.css';

/** Selected item is independent from route navigation. Count is optional; 0 is a valid value. */
export function SelectableList({ items, value, onChange, label, controls, size = 'md', className = '' }) {
  return <div className={`gk-selectable-list ${className}`.trim()} role="group" aria-label={label}>
    {items.map(({ value: id, label: name, Icon, count, accessibleName, disabled }) => <button key={id}
      type="button" className="gk-selectable-list__item" aria-pressed={value === id}
      data-size={size} aria-controls={controls} aria-label={accessibleName || (count == null ? name : `${name}, ${count}`)}
      disabled={disabled} onClick={() => onChange(id)}>
      <span className="gk-selectable-list__label">{Icon && <Icon weight="regular" aria-hidden="true" />}{name}</span>
      {count != null && <Badge variant={value === id ? 'primary' : 'neutral'} appearance={value === id ? 'strong' : 'light'}>{String(count)}</Badge>}
    </button>)}
  </div>;
}
export function ListItem({ children, trailing, className = '' }) {
  return <div className={`gk-list-item ${className}`.trim()}><div className="gk-list-item__body">{children}</div>{trailing && <div className="gk-list-item__trailing">{trailing}</div>}</div>;
}
/** A real destination is a link; disclosure or dialog opening is a native button. */
export function TextAction({ href, children, className = '', size, appearance = 'underline', tone = 'brand', ...props }) {
  const name = `gk-text-action ${className}`.trim();
  const common = { ...props, className: name, 'data-size': size, 'data-appearance': appearance, 'data-tone': tone };
  return href ? <a {...common} href={href}>{children}</a> : <button {...common} type="button">{children}</button>;
}

/** A selectable option is a label/checkbox, not a nested button or navigation item. */
export function ListOption({ children, className = '', size = 'sm', ...props }) {
  return <Checkbox {...props} size={size} className={`gk-list-option ${className}`.trim()}>{children}</Checkbox>;
}

/** Generic selectable row. Use ListOption for native checkbox groups; ListItem for static records. */
export function ListChoice({ children, description, leading, trailing, selected = false, disabled = false, size = 'sm', selectionTone = 'brand', showCheck = true, variant = 'choice', tone = 'neutral', className = '', ...props }) {
  return <button {...props} type="button" className={`gk-list-choice ${className}`.trim()} data-size={size} data-selection-tone={selectionTone} data-variant={variant} data-tone={tone}
    aria-pressed={variant==='choice'?selected:undefined} disabled={disabled}>
    {leading && <span className="gk-list-choice__leading" aria-hidden="true">{leading}</span>}
    <span className="gk-list-choice__body"><span>{children}</span>{description && <span className="gk-list-choice__description">{description}</span>}</span>
    {trailing != null ? <span className="gk-list-choice__trailing">{trailing}</span> : variant==='choice' && selected && showCheck && <span className="gk-list-choice__trailing"><CheckIcon className="gk-list-choice__check" aria-hidden="true"/></span>}
  </button>;
}


/** Layout for vertically stacked list rows, optionally on a floating surface. */
export function List({children, label, className='', variant='plain', ref, ...props}) {
  return <div {...props} ref={ref} role="group" aria-label={label} data-variant={variant} className={`gk-list ${className}`.trim()}>{children}</div>;
}
export function ListGroup({children, label, className=''}) {
  return <div className={`gk-list-group ${className}`.trim()}>{label&&<span className="gk-list-group-label">{label}</span>}{children}</div>;
}
