import { useEffect, useId, useRef } from 'react';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { Button } from '../Button';
import './Dialog.css';

/** Conditionally mount while open. Native top layer traps focus and supports Escape. */
export function Dialog({ title, onClose, children, className = '', returnFocusRef, headerActions, headerDetails, closeSize = 'sm' }) {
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
  return <dialog className={`gk-dialog ${className}`.trim()} ref={ref} aria-labelledby={id}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) { const r = event.currentTarget.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) onClose(); } }}>
    <header className="gk-dialog__head"><h2 id={id} ref={heading} tabIndex={-1}>{title}</h2>
      {headerActions ? <div className="gk-dialog__actions">{closeButton}{headerActions}</div> : closeButton}
      {headerDetails && <div className="gk-dialog__details">{headerDetails}</div>}</header>
    <div className="gk-dialog__body">{children}</div>
  </dialog>;
}
export function DialogFooter({ children }) { return <footer className="gk-dialog__foot">{children}</footer>; }
