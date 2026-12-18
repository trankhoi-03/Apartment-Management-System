import { isValidElement } from 'react';
import { SpinnerGapIcon } from '@phosphor-icons/react/dist/csr/SpinnerGap';
import './Button.css';

const variants = ['primary', 'outline-brand', 'outline-neutral', 'danger', 'outline-danger'];
const sizes = ['xs', 'sm', 'md', 'lg'];

function blockActivation(event) {
  event.preventDefault();
  event.stopPropagation();
}

function warn(message) {
  if (import.meta.env.DEV) console.warn('[Button]', message);
}

/** Nút hành động dùng phần tử button gốc. Truyền icon dưới dạng JSX. */
export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  children,
  leadingIcon,
  trailingIcon,
  iconOnly = false,
  fullWidth = false,
  disabled = false,
  loading = false,
  reserveLoadingSpace = false,
  className = '',
  'aria-label': label,
  ...native
}) {
  const text = typeof children === 'string' ? children.trim() : '';
  const leading = isValidElement(leadingIcon) ? leadingIcon : null;
  const trailing = isValidElement(trailingIcon) ? trailingIcon : null;
  const icon = leading ?? trailing ?? (isValidElement(children) ? children : null);
  const square = iconOnly && !!icon;
  const name = (typeof label === 'string' && label.trim()) || (square && text) || undefined;
  const hasLabel = Boolean(text) || typeof children === 'number' || isValidElement(children)
    || (Array.isArray(children) && children.some(Boolean));
  const childIcon = isValidElement(children) && (children.type === 'svg'
    || children.type?.displayName?.endsWith('Icon'));

  if (!variants.includes(variant)) warn('Unsupported variant. Using primary.');
  if (!sizes.includes(size)) warn('Unsupported size. Using md.');
  if (iconOnly && !icon) warn('iconOnly requires an icon. Provide an icon or use a text button.');
  if (!name && !native['aria-labelledby']?.trim() && (square || !hasLabel || childIcon)) {
    warn('Provide an accessible name for the action.');
    return null;
  }
  if (!hasLabel && !leading && !trailing) {
    warn('Missing visible content.');
    return null;
  }

  const spinner = loading && <SpinnerGapIcon aria-hidden="true" className="gk-button__spinner" />;
  const textOnly = !square && !leading && !trailing;
  const startIcon = loading && (leading || textOnly) ? spinner : leading;

  return (
    <button
      {...native}
      type={type}
      className={`gk-button ${className}`.trim()}
      data-variant={variants.includes(variant) ? variant : 'primary'}
      data-size={sizes.includes(size) ? size : 'md'}
      data-reserved={(textOnly && reserveLoadingSpace && !loading) || undefined}
      data-square={square || undefined}
      data-fluid={(fullWidth && !square) || undefined}
      disabled={disabled}
      aria-busy={loading || native['aria-busy']}
      aria-disabled={loading || native['aria-disabled']}
      aria-label={name}
      onClick={loading ? blockActivation : native.onClick}
      onClickCapture={loading ? blockActivation : native.onClickCapture}
      onKeyDown={loading ? event => {
        if (event.key === 'Enter' || event.key === ' ') blockActivation(event);
        else native.onKeyDown?.(event);
      } : native.onKeyDown}
    >
      <span className="gk-button__content">
        {square ? (
          <span aria-hidden="true">{loading ? spinner : icon}</span>
        ) : (
          <>
            {startIcon && <span aria-hidden="true">{startIcon}</span>}
            {hasLabel && <span className="gk-button__label">{children}</span>}
            {trailing && <span aria-hidden="true">{loading && !leading ? spinner : trailing}</span>}
          </>
        )}
      </span>
    </button>
  );
}
