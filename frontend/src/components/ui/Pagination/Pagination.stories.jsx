import { useState } from 'react';
import { expect, fn } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Pagination } from './index';

const meta = preview.meta({
  title:'Components/Pagination',component:Pagination,tags:['autodocs'],
  args:{total:21,page:2,pageSize:8,itemLabel:'phòng',label:'Nhà Phạm Văn Xảo',onPageChange:fn(),onPageSizeChange:fn()},
  parameters:{docs:{description:{component:'Phân trang có điều khiển: tái sử dụng Select và Button H36, hỗ trợ tổng bằng 0, đổi kích thước trang, nhiều nhóm độc lập và trạng thái trang hiện tại. Container dưới 600px dùng nhãn gọn; dưới 440px chia hai hàng căn theo hai mép và giữ nhãn/Select cùng nhóm.'}}},
});
function Demo({ total=21, page=2, pageSize=8, ...args }) {
  const [current,setPage]=useState(page),[size,setSize]=useState(pageSize);
  return <Pagination {...args} total={total} page={current} pageSize={size}
    onPageChange={p=>{setPage(p);args.onPageChange?.(p);}}
    onPageSizeChange={s=>{setSize(s);setPage(1);args.onPageSizeChange?.(s);}}/>;
}
export const States = meta.story({render:args=><div lang="vi" style={{display:'grid',gap:'var(--spacing-card-gap)',maxWidth:960}}>
  <Pagination {...args} page={1} label="Trang đầu"/>
  <Pagination {...args} label="Trang giữa"/>
  <Pagination {...args} page={3} label="Trang cuối"/>
  <Pagination {...args} total={3} page={1} label="Một trang"/>
  <Pagination {...args} total={0} label="Không có phòng"/>
  <Pagination {...args} total={960} page={99} label="Nhiều trang"/>
  <Pagination {...args} total={21} page={9} label="Tổng giảm sau lọc"/>
</div>,play:async({canvas})=>{
  await expect(canvas.getByRole('button',{name:'Trang trước · Trang đầu'})).toBeDisabled();
  await expect(canvas.getByRole('button',{name:'Trang sau · Trang cuối'})).toBeDisabled();
  await expect(canvas.getByRole('button',{name:'Trang sau · Một trang'})).toBeDisabled();
  await expect(canvas.getByRole('button',{name:'Trang trước · Không có phòng'})).toBeDisabled();
  await expect(canvas.getByRole('button',{name:'Trang sau · Không có phòng'})).toBeDisabled();
  await expect(canvas.getByText('99 / 120')).toBeVisible();
  await expect(canvas.getByRole('button',{name:'Trang sau · Tổng giảm sau lọc'})).toBeDisabled();
}});
export const Interactions = meta.story({render:args=><div lang="vi" style={{maxWidth:960}}><Demo {...args}/></div>,
  play:async({canvas,userEvent,args})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Trang sau · Nhà Phạm Văn Xảo'}));
    await expect(canvas.getByText('3 / 3')).toBeVisible();
    await expect(args.onPageChange).toHaveBeenCalledWith(3);
    await expect(canvas.getByRole('button',{name:'Trang sau · Nhà Phạm Văn Xảo'})).toBeDisabled();
    await userEvent.selectOptions(canvas.getByRole('combobox',{name:'Hiển thị mỗi trang'}),'12');
    await expect(canvas.getByText('1 / 2')).toBeVisible();
    await expect(args.onPageSizeChange).toHaveBeenCalledWith(12);
  }
});
export const Responsive = meta.story({render:args=><div lang="vi" style={{display:'grid',gap:'var(--spacing-card-gap)'}}>
  {[220,273,320,439,440,480,599,600,960].map(width=><div data-pager-width={width} key={width} style={{width,maxWidth:'100%'}}><p>{width} px</p><Demo {...args} label={'Danh sách '+width}/></div>)}
</div>,play:async({canvasElement})=>{
  for(const group of canvasElement.querySelectorAll('[data-pager-width]')){
    const nav=group.querySelector('.gk-pagination');
    const settings=nav.querySelector('.gk-pagination__settings').getBoundingClientRect();
    const navigation=nav.querySelector('.gk-pagination__navigation').getBoundingClientRect();
    const status=nav.querySelector('.gk-pagination__status').getBoundingClientRect();
    const buttons=nav.querySelector('.gk-pagination__buttons').getBoundingClientRect();
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth+1);
    for(const control of nav.querySelectorAll('select,button')) await expect(Math.round(control.getBoundingClientRect().height)).toBe(36);
    if(nav.clientWidth<440){
      await expect(Math.round(navigation.top-settings.bottom)).toBe(8);
      await expect(Math.abs(status.left-settings.left)).toBeLessThan(1);
      await expect(Math.abs(buttons.right-settings.right)).toBeLessThan(1);
    } else await expect(Math.abs(navigation.top-settings.top)).toBeLessThan(1);
    const size=nav.querySelector('.gk-pagination__size').getBoundingClientRect();
    const select=nav.querySelector('select').getBoundingClientRect();
    await expect(Math.abs(size.top-select.top)).toBeLessThan(1);
  }
}});

export const ResponsiveEdgeCases = meta.story({
  render:args=><div lang="vi" style={{display:'grid',gap:'var(--spacing-card-gap)',maxWidth:273}}>
    <Pagination {...args} total={0} page={1} label="Không có phòng"/>
    <Pagination {...args} total={999999} page={9999} pageSize={12} label="Nhiều phòng"/>
  </div>,
  play:async({canvas,canvasElement})=>{
    await expect(canvas.getByRole('button',{name:'Trang trước · Không có phòng'})).toBeDisabled();
    await expect(canvas.getByText('9999 / 83334')).toBeVisible();
    for(const nav of canvasElement.querySelectorAll('.gk-pagination')){
      await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth+1);
      for(const button of nav.querySelectorAll('button')) await expect(Math.round(button.getBoundingClientRect().height)).toBe(36);
    }
  }
});
