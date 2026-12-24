import { Children, useEffect, useId, useRef } from 'react';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { Button } from '../Button';
import './Dialog.css';

/** Conditionally mount while open. Native top layer traps focus and supports Escape. */
export function Dialog({ title, onClose, children, className = '', returnFocusRef, headerActions, headerDetails, size, layout = 'content', closeSize = size ? 'md' : 'sm' }) {
  const ref = useRef(null);
  const heading = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const opener = returnFocusRef?.current || document.activeElement;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); if (opener?.isConnected) opener.focus(); };
  }, [returnFocusRef]);
  useEffect(() => { heading.current?.focus(); }, [title]);
  const closeButton = <Button iconOnly leadingIcon={<XIcon weight="regular" />} size={closeSize} variant="outline-neutral" aria-label="Đóng cửa sổ" onClick={onClose} />;
  return <dialog className={`gk-dialog gk-motion-dialog ${size ? "gk-dialog--standard gk-dialog--"+size : ""} ${className}`.trim()} ref={ref} aria-labelledby={id}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) { const r = event.currentTarget.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) onClose(); } }}>
    <header className="gk-dialog__head"><h2 id={id} ref={heading} tabIndex={-1}>{title}</h2>
      {headerActions ? <div className="gk-dialog__actions">{closeButton}{headerActions}</div> : closeButton}
      {headerDetails && <div className="gk-dialog__details">{headerDetails}</div>}</header>
    <div className="gk-dialog__body">{size && layout === 'content' ? <>
      <DialogBody className="gk-dialog__scroll--content">{Children.toArray(children).filter(child => child.type !== DialogFooter)}</DialogBody>
      {Children.toArray(children).filter(child => child.type === DialogFooter)}
    </> : children}</div>
  </dialog>;
}
/** Compose a scrolling body inside a form, or use the default content layout. */
export function DialogBody({ children, className = '', ...props }) {
  return <div className={`gk-dialog__scroll ${className}`.trim()} {...props}>{children}</div>;
}
export function DialogFooter({ children, variant = 'end', className = '', ...props }) {
  return <footer className={`gk-dialog__foot ${className}`.trim()} data-layout={variant} {...props}>{children}</footer>;
}
