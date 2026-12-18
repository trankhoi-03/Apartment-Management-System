import { isValidElement } from 'react';
import './Badge.css';

/** Nhãn thông tin tĩnh. Truyền nội dung bằng chữ và icon Phosphor dưới dạng JSX. */
export function Badge({
  variant = 'neutral',
  appearance = 'light',
  leadingIcon,
  children,
}) {
  if (typeof children !== 'string' || !children.trim()) {
    if (import.meta.env.DEV) console.warn('[Badge] A non-empty text label is required.');
    return null;
  }

  const hasIcon = isValidElement(leadingIcon) && typeof leadingIcon.type !== 'string';
  return (
    <span className="gk-badge" data-variant={variant} data-appearance={appearance}>
      {hasIcon && <span className="gk-badge__icon" aria-hidden="true">{leadingIcon}</span>}
      <span className="gk-badge__label">{children}</span>
    </span>
  );
}
