import { useEffect, useRef, useState } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { Button } from '../Button';
import './Tabs.css';

/** A single saved view; arrow keys select, the overflow buttons only scroll. */
export function Tabs({ items, value, onChange, label, id, panelId, action, size = 'md', className = '' }) {
  const strip = useRef(null);
  const [overflow, setOverflow] = useState({ before: false, after: false, any: false });
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const measure = () => {
      const max = el.scrollWidth - el.clientWidth;
      setOverflow(old => {
        const next = { before: el.scrollLeft > 1, after: el.scrollLeft < max - 1, any: max > 1 };
        return old.before === next.before && old.after === next.after && old.any === next.any ? old : next;
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    el.addEventListener('scroll', measure, { passive: true });
    measure();
    return () => { observer.disconnect(); el.removeEventListener('scroll', measure); };
  }, [items.length]);
  useEffect(() => {
    const el = strip.current, tab = el?.querySelector('[aria-selected="true"]');
    if (!tab) return;
    const a = tab.getBoundingClientRect(), b = el.getBoundingClientRect();
    if (a.left < b.left) el.scrollLeft += a.left - b.left;
    else if (a.right > b.right) el.scrollLeft += a.right - b.right;
  }, [value]);
  const move = (event, index) => {
    const enabled = items.map((item, i) => item.disabled ? -1 : i).filter(i => i !== -1);
    const at = enabled.indexOf(index);
    const next = event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled.at(-1)
      : event.key === 'ArrowRight' ? enabled[(at + 1) % enabled.length]
      : event.key === 'ArrowLeft' ? enabled[(at - 1 + enabled.length) % enabled.length] : null;
    if (next == null) return;
    event.preventDefault();
    onChange(items[next].value);
    strip.current.querySelectorAll('[role="tab"]')[next]?.focus();
  };
  const scroll = direction => strip.current?.scrollBy({ left: direction * strip.current.clientWidth * .75 });
  return <div className={`gk-tabs ${className}`.trim()} data-size={size === 'sm' ? 'sm' : 'md'} data-overflow={overflow.any || undefined}>
    <div className="gk-tabs__scroll" ref={strip}>
      <div className="gk-tabs__list" role="tablist" aria-label={label}>
        {items.map((item, index) => <button key={item.value} type="button" role="tab"
          id={id ? id + '-' + index : undefined} aria-controls={panelId} aria-selected={value === item.value}
          tabIndex={value === item.value ? 0 : -1} disabled={item.disabled}
          className="gk-tab" data-divider={item.divider || undefined}
          onClick={() => onChange(item.value)} onKeyDown={event => move(event, index)}>{item.label}</button>)}
      </div>
      {action && <div className="gk-tabs__action">{action}</div>}
    </div>
    {overflow.any && <div className="gk-tabs__pager">
      <Button size="sm" variant="outline-neutral" iconOnly disabled={!overflow.before} aria-label="Cuộn chế độ xem về trước" onClick={() => scroll(-1)}><CaretLeftIcon /></Button>
      <Button size="sm" variant="outline-neutral" iconOnly disabled={!overflow.after} aria-label="Cuộn chế độ xem về sau" onClick={() => scroll(1)}><CaretRightIcon /></Button>
    </div>}
  </div>;
}

