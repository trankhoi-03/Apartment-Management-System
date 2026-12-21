import { Badge } from '../Badge';
import { Checkbox } from '../Checkbox';
import './List.css';

/** Selected item is independent from route navigation. Count is optional; 0 is a valid value. */
export function SelectableList({ items, value, onChange, label, controls, className = '' }) {
  return <div className={`gk-selectable-list ${className}`.trim()} role="group" aria-label={label}>
    {items.map(({ value: id, label: name, Icon, count, accessibleName, disabled }) => <button key={id}
      type="button" className="gk-selectable-list__item" aria-pressed={value === id}
      aria-controls={controls} aria-label={accessibleName || (count == null ? name : `${name}, ${count}`)}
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
export function TextAction({ href, children, className = '', ...props }) {
  const name = `gk-text-action ${className}`.trim();
  return href ? <a {...props} href={href} className={name}>{children}</a> : <button {...props} type="button" className={name}>{children}</button>;
}

/** A selectable option is a label/checkbox, not a nested button or navigation item. */
export function ListOption({ children, className = '', ...props }) {
  return <Checkbox {...props} className={`gk-list-option ${className}`.trim()}>{children}</Checkbox>;
}
