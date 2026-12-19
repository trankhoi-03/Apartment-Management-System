import { useState } from 'react';
import preview from '../../../../.storybook/preview';
import { SegmentedControl } from './index';
const meta = preview.meta({
  title: 'Components/Forms/Segmented Control', component: SegmentedControl, tags: ['autodocs'],
  parameters: { docs: { description: { component: 'Chọn đúng một giá trị trong tập lựa chọn ngắn. value/onChange do màn hình kiểm soát; aria-pressed thể hiện giá trị hiện tại. Tab, Enter và Space hoạt động bằng nút native. Không dùng cho điều hướng giữa trang.' } } },
});
const options = [3,6,12].map(n=>({value:n,label:n+' tháng'}));
function Demo() {
  const [value,setValue]=useState(6);
  return <div lang="vi" style={{display:'grid', justifyItems:'start',gap:16}}><SegmentedControl options={options} value={value} onChange={setValue} label="Kỳ biểu đồ"/>
    <SegmentedControl options={options} value={6} onChange={setValue} label="Không khả dụng" disabled /></div>;
}
export const States = meta.story({ render: () => <Demo/> });
