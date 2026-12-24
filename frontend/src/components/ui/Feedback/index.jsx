import { Children } from 'react';
import { InfoIcon, WarningIcon, WarningCircleIcon, CheckCircleIcon } from '@phosphor-icons/react';
import './Feedback.css';
const icons = { info: InfoIcon, warning: WarningIcon, error: WarningCircleIcon, success: CheckCircleIcon, neutral: InfoIcon };

/** Explicit title + message; announcement is owned by the data controller (no duplicate alerts). */
export function InlineFeedback({ title, children, variant = 'neutral', action, className = '' }) {
  const tone = Object.hasOwn(icons, variant) ? variant : 'neutral';
  const Icon = icons[tone];
  const hasDescription = Children.toArray(children).some(child => typeof child !== 'string' || child.trim().length > 0);
  return <div className={`gk-feedback ${className}`.trim()} data-variant={tone}><Icon size={20} weight="regular" aria-hidden="true" />
    <div className="gk-feedback__body"><strong>{title}</strong>{hasDescription && <div className="gk-feedback__description">{children}</div>}{action && <div className="gk-feedback__action">{action}</div>}</div>
  </div>;
}
export function EmptyState({ title, children, Icon = InfoIcon, action, className = '' }) {
  return <div className={`gk-empty-state ${className}`.trim()}><Icon weight="regular" size={24} aria-hidden="true" />
    <h2>{title}</h2><p>{children}</p>{action && <div>{action}</div>}
  </div>;
}
export function Skeleton({ width = '100%', height = 16, className = '' }) {
  return <div aria-hidden="true" className={`gk-skeleton ${className}`.trim()} style={{ '--skeleton-width': width, '--skeleton-height': typeof height === 'number' ? height + 'px' : height }} />;
}
