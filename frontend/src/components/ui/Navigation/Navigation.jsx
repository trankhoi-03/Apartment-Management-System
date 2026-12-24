import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { CaretUpDownIcon, GearIcon, HouseIcon, ListIcon, SidebarSimpleIcon, SignOutIcon, UserIcon, XIcon } from '@phosphor-icons/react';
import './Navigation.css';

// Labels are already accessible names. The visual tooltip duplicates those labels
// without giving screen readers a second announcement. Portaling avoids scroll clipping.
function useCollapsedTooltip(collapsed) {
  const [tip, setTip] = useState(null);
  const timer = useRef(null);
  const cancel = () => clearTimeout(timer.current);
  const hide = () => { cancel(); setTip(null); };
  const delayHide = () => { cancel(); timer.current = setTimeout(() => setTip(null), 160); };
  const show = (event, label) => {
    if (!collapsed) return;
    cancel();
    const rect = event.currentTarget.getBoundingClientRect();
    setTip({ label, x: rect.right + 8, y: rect.top + rect.height / 2 });
  };
  useEffect(() => {
    const dismiss = (event) => { if (event.type !== 'keydown' || event.key === 'Escape') setTip(null); };
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss, true);
    document.addEventListener('keydown', dismiss);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('scroll', dismiss, true);
      document.removeEventListener('keydown', dismiss);
    };
  }, []);
  return {
    hide,
    bindings: (label) => ({
      onPointerEnter: (event) => { if (event.pointerType !== 'touch') show(event, label); },
      onPointerLeave: (event) => { if (!event.currentTarget.matches(':focus-visible')) delayHide(); },
      onFocus: (event) => { if (event.currentTarget.matches(':focus-visible')) show(event, label); },
      onBlur: hide,
    }),
    tooltip: collapsed && tip ? createPortal(
      <div className="gk-navigation__tooltip" aria-hidden="true"
        style={{ left: Math.min(tip.x, Math.max(8, window.innerWidth - 216)), top: tip.y }}
        onPointerEnter={cancel} onPointerLeave={delayHide}>{tip.label}</div>,
      document.body
    ) : null,
  };
}

function Account({ collapsed, account, onSettings, onSignOut, tooltip }) {
  const [open, setOpen] = useState(false);
  const area = useRef(null);
  const trigger = useRef(null);
  const firstAction = useRef(null);
  const id = useId();
  const close = (restore = false) => {
    setOpen(false);
    if (restore) trigger.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    firstAction.current?.focus();
    const outside = (event) => { if (!area.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  const action = (callback) => { close(true); callback?.(); };
  return <div className="gk-navigation__account" ref={area}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
    onKeyDown={(event) => {
      if (open && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); }
    }}>
    <button ref={trigger} className="gk-navigation__account-trigger" type="button"
      aria-label={`${account.name} — ${account.organization}, tài khoản`}
      aria-expanded={open} aria-controls={open ? id : undefined}
      {...tooltip.bindings(account.name)}
      onClick={() => { tooltip.hide(); setOpen((value) => !value); }}>
      <span className="gk-navigation__avatar">
        {account.avatarUrl ? <img src={account.avatarUrl} alt="" /> : <UserIcon size={20} weight="regular" aria-hidden="true" />}
      </span>
      {!collapsed && <>
        <span className="gk-navigation__account-label">
          <strong title={account.name}>{account.name}</strong>
          <small title={account.organization}>{account.organization}</small>
        </span>
        <CaretUpDownIcon size={16} weight="regular" aria-hidden="true" />
      </>}
    </button>
    {open && <div id={id} className="gk-navigation__account-panel" role="group" aria-label="Thao tác tài khoản">
      <button ref={firstAction} type="button" onClick={() => action(onSettings)}>
        <GearIcon size={20} weight="regular" aria-hidden="true" />Cài đặt
      </button>
      <button type="button" onClick={() => action(onSignOut)}>
        <SignOutIcon size={20} weight="regular" aria-hidden="true" />Đăng xuất
      </button>
    </div>}
  </div>;
}

/** Controlled current page and desktop collapse state. Items with href render as links;
 * items without href use buttons for isolated previews. No business/auth logic. */
export function Navigation({
  items, activeId, onSelect, collapsed = false, onToggle, appearance = 'white',
  account, onSettings, onSignOut, brand = 'GK Rentkit', label = 'Điều hướng chính',
  mode = 'desktop', closeSignal = 0, activeOpacity = 30, layout = 'classic',
}) {
  const group = useRef(null);
  const indicator = useRef(null);
  const navId = useId();
  const tooltip = useCollapsedTooltip(collapsed);
  const mobile = mode === 'mobile';
  const responsiveLayout = layout === 'responsive';
  const logoToggle = responsiveLayout && collapsed && !mobile && Boolean(onToggle);
  const toggleLabel = mobile ? 'Đóng menu' : collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar';
  const toggleTip = useCollapsedTooltip(responsiveLayout && !mobile);
  const ToggleIcon = mobile ? XIcon : responsiveLayout ? SidebarSimpleIcon : ListIcon;
  useLayoutEffect(() => {
    const list = group.current;
    const marker = indicator.current;
    if (!list || !marker) return;
    const measure = () => {
      const row = list.querySelector('[aria-current="page"]');
      if (!row) { marker.hidden = true; return; }
      marker.hidden = false;
      marker.style.transform = `translateY(${row.offsetTop + (row.offsetHeight - 24) / 2}px)`;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    for (const row of list.querySelectorAll('.gk-navigation__item')) observer.observe(row);
    return () => observer.disconnect();
  }, [activeId, collapsed, items]);

  return <aside lang="vi" className="gk-navigation" data-appearance={appearance}
    data-collapsed={collapsed} data-mode={mode} data-layout={layout}
    style={{ '--nav-active-opacity': `${appearance === 'brand' ? Math.min(activeOpacity, 50) : activeOpacity}%` }}>
    <div className="gk-navigation__brand">
      {!logoToggle && <HouseIcon size={28} weight="regular" aria-hidden="true" />}
      {!collapsed && <span>{brand}</span>}
      {onToggle && <button type="button" className="gk-navigation__toggle"
        aria-label={toggleLabel}
        aria-expanded={mobile ? undefined : !collapsed} aria-controls={mobile ? undefined : navId}
        title={mobile ? toggleLabel : undefined}
        {...(responsiveLayout && !mobile ? toggleTip.bindings(toggleLabel) : {})}
        onClick={() => { tooltip.hide(); toggleTip.hide(); onToggle(); }}>
        {logoToggle ? <span className="gk-navigation__toggle-swap" aria-hidden="true">
          <HouseIcon className="gk-navigation__toggle-logo" size={28} weight="regular" />
          <SidebarSimpleIcon className="gk-navigation__toggle-panel" size={20} weight="regular" />
        </span> : <ToggleIcon size={20} weight="regular" aria-hidden="true" />}
      </button>}
    </div>
    <div className="gk-navigation__divider" />
    <nav id={navId} className="gk-navigation__scroll" aria-label={label}>
      <div className="gk-navigation__items" ref={group}>
        {items.map(({ id, label: itemLabel, Icon, href }) => {
          const Control = href ? 'a' : 'button';
          return <Control key={id} {...(href ? { href } : { type: 'button' })}
            className="gk-navigation__item" aria-label={itemLabel} aria-current={activeId === id ? 'page' : undefined}
            {...tooltip.bindings(itemLabel)}
            onClick={() => { tooltip.hide(); onSelect?.(id); }}>
            <Icon className="gk-navigation__icon" size={20} weight="regular" aria-hidden="true" />
            {!collapsed && <span>{itemLabel}</span>}
          </Control>;
        })}
        <span ref={indicator} className="gk-navigation__indicator" aria-hidden="true" />
      </div>
    </nav>
    {account && <Account key={`${collapsed}-${closeSignal}`} collapsed={collapsed} account={account} onSettings={onSettings}
      onSignOut={onSignOut} tooltip={tooltip} />}
    {tooltip.tooltip}
    {toggleTip.tooltip}
  </aside>;
}

/** Mobile header and native modal drawer. The parent supplies the current page
 * and content; the browser handles focus containment and inert background. */
export function MobileNavigation({ children, ...props }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const [closeSignal, setCloseSignal] = useState(0);
  const dialogId = useId();
  const show = () => {
    dialog.current?.showModal();
    setOpen(true);
  };
  const close = () => {
    if (!dialog.current?.open) return;
    dialog.current.close();
    setOpen(false);
    setCloseSignal(value => value + 1);
    trigger.current?.focus();
  };
  return <div className="gk-navigation-mobile" lang="vi" data-appearance={props.appearance ?? 'white'}>
    <header className="gk-navigation-mobile__header">
      <button ref={trigger} className="gk-navigation-mobile__menu-trigger" type="button" aria-label="Mở menu"
        aria-haspopup="dialog" aria-expanded={open} aria-controls={dialogId} onClick={show}>
        <SidebarSimpleIcon weight="regular" size={20} aria-hidden="true" />
      </button>
      <span className="gk-navigation-mobile__product">{props.brand ?? 'GK Rentkit'}</span>
    </header>
    <div className="gk-navigation-mobile__content">{children}</div>
    <dialog ref={dialog} id={dialogId} className="gk-navigation-mobile__drawer gk-motion-drawer" aria-label="Menu điều hướng"
      onClick={(event) => { if (event.target === dialog.current) close(); }}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault();
          close();
        }
      }}
      onClose={() => { if (!dialog.current?.open) setOpen(false); }}>
      <Navigation {...props} layout="responsive" mode="mobile" collapsed={false} onToggle={close} closeSignal={closeSignal}
        onSelect={(id) => { props.onSelect?.(id); close(); }} />
    </dialog>
  </div>;
}

// Responsive shell: the confirmed breakpoints are 768px and 1280px.
// Keep user overrides per desktop/tablet mode when crossing a breakpoint.
const getViewport = () => window.matchMedia('(min-width: 1280px)').matches ? 'desktop'
  : window.matchMedia('(min-width: 768px)').matches ? 'tablet' : 'mobile';
function subscribeToViewport(callback) {
  const queries = ['(min-width: 1280px)', '(min-width: 768px)'].map(query => window.matchMedia(query));
  queries.forEach(query => query.addEventListener('change', callback));
  return () => queries.forEach(query => query.removeEventListener('change', callback));
}

export function ResponsiveNavigation({ children, ...props }) {
  const viewport = useSyncExternalStore(subscribeToViewport, getViewport, () => 'desktop');
  const [overrides, setOverrides] = useState({});
  const collapsed = overrides[viewport] ?? viewport === 'tablet';
  if (viewport === 'mobile') return <MobileNavigation {...props}>{children}</MobileNavigation>;
  return <div className="gk-navigation-shell">
    <div className="gk-navigation-shell__sidebar" data-collapsed={collapsed}>
      <Navigation {...props} layout="responsive" collapsed={collapsed}
        onToggle={() => setOverrides(previous => ({ ...previous, [viewport]: !collapsed }))} />
    </div>
    <div className="gk-navigation-shell__content">{children}</div>
  </div>;
}
