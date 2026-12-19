import preview from '../../../../.storybook/preview';
import { Card, CardHeader } from './index';
const meta = preview.meta({
  title: 'Components/Layout/Card', component: Card, tags: ['autodocs'],
  parameters: { docs: { description: { component: 'Bề mặt nội dung phẳng, radius 12px, padding 20px desktop / 16px mobile. Dùng aria-labelledby để gắn tiêu đề; flush dành cho nội dung chia vùng. Không biến cả card thành nút nếu chỉ có một hành động con.' } } },
});
export const Default = meta.story({ render: () => <div lang="vi" style={{ width: 'min(480px,100%)', display: 'grid', gap: 'var(--spacing-card-gap)' }}><Card labelledBy="card-title"><CardHeader><h2 id="card-title">Tổng quan</h2></CardHeader><p>Doanh thu tháng này</p><strong>57.000.000 ₫</strong></Card>
  <Card flush labelledBy="card-flush-title"><CardHeader divided><h2 id="card-flush-title">Việc cần xử lý</h2></CardHeader><div style={{padding:'var(--spacing-card-padding)'}}>Nội dung chia vùng</div></Card></div> });
