import { XIcon } from '@phosphor-icons/react';
import './Chip.css';

/** Interactive filter chip, not a status badge. */
export function Chip({ children, onRemove, onClick, className = '', disabled = false, ...props }) {
  return <button type="button" className={`gk-chip ${className}`.trim()} disabled={disabled}
    onClick={onRemove || onClick} {...props}>
    <span>{children}</span>{onRemove && <XIcon size={16} aria-hidden="true" />}
  </button>;
}
