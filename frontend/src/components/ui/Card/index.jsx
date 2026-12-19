import './Card.css';

/** Flat surface. Use flush for divided/compound layouts; the content owns its spacing. */
export function Card({ children, className = '', labelledBy, flush = false, ...native }) {
  return <section {...native} className={`gk-card ${className}`.trim()} data-flush={flush || undefined} aria-labelledby={labelledBy}>{children}</section>;
}
export function CardHeader({ children, className = '', divided = false }) {
  return <div className={`gk-card__header ${className}`.trim()} data-divided={divided || undefined}>{children}</div>;
}
