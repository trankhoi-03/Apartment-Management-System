import { useEffect, useId, useRef, useState } from 'react';
import { CaretDownIcon, XCircleIcon } from '@phosphor-icons/react';
import { Button } from '../Button';
import { Input } from '../Input';
import { ListOption } from '../List';
import './QuickFilter.css';

function Popover({ label, open, onOpenChange, renderTrigger, renderPanel, align = 'start', className = '' }) {
  const wrapper = useRef(null);
  const id = useId();
  const close = (restore = false) => {
    if (restore) wrapper.current?.querySelector('[aria-expanded]')?.focus();
    onOpenChange(false);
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
    {open && <div id={id} className="gk-filter-popover__panel" role="group" aria-label={label}>{renderPanel(close)}</div>}
  </div>;
}

function Footer({ close, apply, disabled }) {
  return <div className="gk-filter-popover__footer">
    <Button size="sm" variant="outline-neutral" onClick={() => close(true)}>Hủy</Button>
    <Button size="sm" disabled={disabled} onClick={() => { apply(); close(true); }}>Áp dụng</Button>
  </div>;
}

function CheckboxPanel({ groups, selected, onToggle, onApply, close }) {
  const options = [...new Set(groups.flatMap(group => group.options))];
  const [draft, setDraft] = useState(() => selected.filter(value => options.includes(value)));
  const apply = () => {
    if (onApply) onApply([...selected.filter(value => !options.includes(value)), ...draft]);
    else for (const value of options) {
      if (draft.includes(value) !== selected.includes(value)) onToggle?.(value);
    }
  };
  return <>
    <div className="gk-filter-popover__options">
      {groups.map(({ label, options: values }) => <fieldset key={label} className="gk-filter-popover__group">
        {groups.length > 1 && <legend>{label}</legend>}
        {values.map(option => <ListOption key={option} checked={draft.includes(option)}
          onChange={() => setDraft(old => old.includes(option) ? old.filter(value => value !== option) : [...old, option])}>{option}</ListOption>)}
      </fieldset>)}
    </div>
    <Footer close={close} apply={apply}/>
  </>;
}

/** Draft values are discarded on Cancel, Escape, blur or outside click. Apply updates the consumer. */
export function FilterPopover({ groups, selected = [], onToggle, onApply, ...props }) {
  return <Popover {...props} renderPanel={close => <CheckboxPanel groups={groups} selected={selected} onToggle={onToggle} onApply={onApply} close={close}/>}/>;
}

function Trigger({ label, value, active, open, disabled, error, errorId, onClear, trigger }) {
  const ref = useRef(null);
  return <div className="gk-quick-filter" data-active={active || undefined} data-open={open || undefined}
    data-disabled={disabled || undefined} data-invalid={Boolean(error) || undefined}>
    {active && onClear && <button type="button" className="gk-quick-filter__clear" disabled={disabled}
      aria-label={'Xóa lọc ' + label} onClick={() => { ref.current?.focus(); onClear(); }}><XCircleIcon size={16} weight="fill" aria-hidden="true" /></button>}
    <button ref={ref} type="button" className="gk-quick-filter__trigger" disabled={disabled}
      aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} {...trigger}>
      <span>{label}</span>{active && <span className="gk-quick-filter__value">{value}</span>}
      <CaretDownIcon size={16} aria-hidden="true" />
    </button>
  </div>;
}

/** Checkbox and numeric range variants share trigger, dismissal, elevation and action footer. */
export function QuickFilter({ label, options = [], selected = [], onToggle, onApply, onClear, open = false, onOpenChange, disabled = false,
  variant = 'checkbox', value = {}, onRangeApply, unit = '', formatValue, error, align = 'start' }) {
  const id = useId();
  const isRange = variant === 'range';
  const values = options.filter(option => selected.includes(option));
  const active = isRange ? hasValue(value.min) || hasValue(value.max) : values.length > 0;
  const summary = isRange ? (formatValue || formatRange)(value, unit) : values.length > 1 ? '(' + values.length + ')' : values[0];
  const expanded = open && !disabled;
  const common = { label, open: expanded, onOpenChange, align };
  const renderTrigger = trigger => <Trigger label={label} value={summary} active={active} open={expanded} disabled={disabled}
    error={error} errorId={id} trigger={trigger} onClear={onClear ? () => { onClear(); onOpenChange(false); } : undefined}/>;
  return <div className="gk-quick-filter-field">
    {isRange
      ? <Popover {...common} className="gk-filter-popover--range" renderTrigger={renderTrigger}
        renderPanel={close => <RangePanel label={label} value={value} unit={unit} onApply={onRangeApply} close={close}/>}/>
      : <FilterPopover {...common} groups={[{ label, options }]} selected={selected} onToggle={onToggle} onApply={onApply} renderTrigger={renderTrigger}/>}
    {error && <p className="gk-filter-error" id={id}>{error}</p>}
  </div>;
}

const hasValue = value => value !== '' && value != null;
function formatRange({ min, max }, unit) {
  const number = value => new Intl.NumberFormat('vi-VN').format(value);
  const summary = hasValue(min) && hasValue(max) ? number(min) + '–' + number(max)
    : hasValue(min) ? 'Từ ' + number(min) : hasValue(max) ? 'Đến ' + number(max) : '';
  return summary ? [summary, unit].filter(Boolean).join(' ') : '';
}
function RangePanel({ label, value, unit, onApply, close }) {
  const [min, setMin] = useState(value.min ?? '');
  const [max, setMax] = useState(value.max ?? '');
  const invalid = raw => hasValue(raw) && (!Number.isFinite(Number(raw)) || Number(raw) < 0);
  const reversed = hasValue(min) && hasValue(max) && Number(min) > Number(max);
  const minError = invalid(min) ? 'Nhập số không âm.' : undefined;
  const maxError = invalid(max) ? 'Nhập số không âm.' : reversed ? 'Phải lớn hơn hoặc bằng giá trị Từ.' : undefined;
  return <>
    <div className="gk-filter-popover__options gk-filter-range">
      <p className="gk-filter-range__label">{label}{unit && ' (' + unit + ')'}</p>
      <div className="gk-filter-range__fields">
        <Input label="Từ" size="sm" type="number" min="0" inputMode="decimal" value={min} placeholder="0" error={minError} onChange={e => setMin(e.target.value)}/>
        <Input label="Đến" size="sm" type="number" min="0" inputMode="decimal" value={max} placeholder="Không giới hạn" error={maxError} onChange={e => setMax(e.target.value)}/>
      </div>
    </div>
    <Footer close={close} disabled={Boolean(minError || maxError)} apply={() => onApply?.({min:hasValue(min) ? Number(min) : null,max:hasValue(max) ? Number(max) : null})}/>
  </>;
}
