import { useEffect, useId, useRef } from 'react';
import { CaretDownIcon, XCircleIcon } from '@phosphor-icons/react';
import { Button } from '../Button';
import { ListOption } from '../List';
import './QuickFilter.css';

/** Shared filter disclosure for quick filters and the full filter group. */
export function FilterPopover({ label, groups, selected, onToggle, open, onOpenChange, renderTrigger, align = 'start', className = '' }) {
  const wrapper = useRef(null);
  const id = useId();
  const close = (restore = false) => {
    onOpenChange(false);
    if (restore) wrapper.current?.querySelector('[aria-expanded]')?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!wrapper.current?.contains(event.target)) onOpenChange(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, onOpenChange]);
  return <div className={`gk-filter-popover ${className}`.trim()} ref={wrapper} data-align={align}
    onKeyDown={event => { if (event.key === 'Escape' && open) { event.preventDefault(); close(true); } }}
    onBlur={event => { if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(); }}>
    {renderTrigger({ 'aria-expanded': open, 'aria-controls': open ? id : undefined, onClick: () => onOpenChange(!open) })}
    {open && <div id={id} className="gk-filter-popover__panel" role="group" aria-label={label}>
      <div className="gk-filter-popover__options">
        {groups.map(({ label: name, options }) => <fieldset key={name} className="gk-filter-popover__group">
          {groups.length > 1 && <legend>{name}</legend>}
          {options.map(option => <ListOption key={option} checked={selected.includes(option)} onChange={() => onToggle(option)}>{option}</ListOption>)}
        </fieldset>)}
      </div>
      <div className="gk-filter-popover__footer"><Button size="sm" onClick={() => close(true)}>Xong</Button></div>
    </div>}
  </div>;
}

export function QuickFilter({ label, options, selected, onToggle, onClear, open, onOpenChange, disabled = false }) {
  const values = options.filter(option => selected.includes(option));
  const active = values.length > 0;
  return <FilterPopover label={label} groups={[{ label, options }]} selected={selected} onToggle={onToggle}
    open={open && !disabled} onOpenChange={onOpenChange}
    renderTrigger={trigger => <div className="gk-quick-filter" data-active={active || undefined} data-open={open || undefined} data-disabled={disabled || undefined}>
      {active && <button type="button" className="gk-quick-filter__clear" disabled={disabled} aria-label={'Xóa lọc ' + label} onClick={onClear}><XCircleIcon size={16} weight="fill" aria-hidden="true" /></button>}
      <button type="button" className="gk-quick-filter__trigger" disabled={disabled} {...trigger}>
        <span>{label}</span>{active && <span className="gk-quick-filter__value">{values.length > 1 ? '(' + values.length + ')' : values[0]}</span>}
        <CaretDownIcon size={16} aria-hidden="true" />
      </button>
    </div>} />;
}
