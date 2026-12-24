import { XIcon } from '@phosphor-icons/react';
import './Chip.css';

/** Removable filter or selection toggle; never combine two actions on one chip. */
export function Chip({ children, onRemove, onClick, className = '', disabled = false, variant = 'primary', selected, selectedStyle = 'light', ...props }) {
  const removable = typeof onRemove === 'function';
  const tone = ['neutral','neutral-outline','primary','primary-outline'].includes(variant) ? variant : 'primary';
  if (!removable && typeof onClick !== 'function' && typeof selected !== 'boolean') {
    return <span {...props} className={`gk-chip ${className}`.trim()} data-static data-variant={tone}><span>{children}</span></span>;
  }
  return <button {...props} type="button" className={`gk-chip ${className}`.trim()} disabled={disabled}
    data-variant={tone} data-selected={!removable && selected === true || undefined}
    data-selected-style={selectedStyle === 'strong' ? 'strong' : 'light'}
    aria-pressed={!removable && typeof selected === 'boolean' ? selected : undefined}
    onClick={removable ? onRemove : onClick}>
    <span>{children}</span>{removable && !disabled && <XIcon size={16} aria-hidden="true" />}
  </button>;
}
