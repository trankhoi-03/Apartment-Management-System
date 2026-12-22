import { useId } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { Button } from '../Button';
import { Select } from '../Select';
import './Pagination.css';

/** Controlled pagination. The consumer owns data fetching, totals and page changes. */
export function Pagination({ total, page, pageSize, onPageChange, onPageSizeChange,
  pageSizes = [4, 8, 12], itemLabel = 'mục', label = 'Danh sách' }) {
  const sizeId = useId();
  const pages = Math.ceil(total / pageSize);
  const current = pages ? Math.max(1, Math.min(page, pages)) : 0;
  const sizes = [...new Set([...pageSizes, pageSize])].sort((a,b) => a-b);
  return <nav className="gk-pagination" aria-label={'Phân trang · '+label}>
    <div className="gk-pagination__layout">
    <div className="gk-pagination__settings">
      <div className="gk-pagination__size">
      <label htmlFor={sizeId} className="gk-pagination__short-label" aria-hidden="true">Mỗi trang</label>
      <Select id={sizeId} aria-label="Hiển thị mỗi trang" label="Hiển thị mỗi trang" size="sm" fullWidth={false} value={String(pageSize)}
        options={sizes.map(size=>({value:String(size),label:String(size)}))}
        disabled={total === 0} onChange={event=>onPageSizeChange(Number(event.target.value))}/>
      </div>
      <strong className="gk-pagination__total">{total.toLocaleString('vi-VN')} {itemLabel}</strong>
    </div>
    <div className="gk-pagination__navigation">
      <span className="gk-pagination__status" role="status" aria-atomic="true">{pages ? <>Trang <strong>{current} / {pages}</strong></> : 'Không có trang'}</span>
      <span className="gk-pagination__buttons">
        <Button size="sm" variant="outline-neutral" iconOnly aria-label={'Trang trước · '+label} disabled={current<=1} onClick={()=>onPageChange(current-1)}><CaretLeftIcon size={16}/></Button>
        <Button size="sm" variant="outline-neutral" iconOnly aria-label={'Trang sau · '+label} disabled={current>=pages} onClick={()=>onPageChange(current+1)}><CaretRightIcon size={16}/></Button>
      </span>
    </div>
    </div>
  </nav>;
}
