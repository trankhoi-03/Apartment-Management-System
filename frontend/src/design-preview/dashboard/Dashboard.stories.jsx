import { expect, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import Dashboard from './Dashboard';
import { scenarios } from './fixtures';

const meta = preview.meta({
  title: 'Pages/Dashboard',
  component: Dashboard,
  parameters: { layout: 'fullscreen', controls: { disable: true } },
});
export const States = meta.story({
  args: { initialMode: 'normal' },
  argTypes: { initialMode: { name: 'Trạng thái dữ liệu', options: scenarios.map(([value]) => value), control: { type: 'select', labels: Object.fromEntries(scenarios) } } },
  parameters: { controls: { disable: false }, docs: { description: { story: 'Chọn trạng thái trong Controls. Dữ liệu giả lập; thử tải lại mô phỏng thành công, không kết nối API.' } } },
  render: args => <Dashboard key={args.initialMode} {...args} />,
});
export const InteractionTest = meta.story({
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { name: 'Tổng quan vận hành' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Hoá đơn chưa thu, 6 hóa đơn' })).toHaveAttribute('aria-pressed', 'true');
    const contractKpi = canvas.getByText('Khách thuê hiện tại', { exact: true }).closest('.dash-kpi');
    await expect(contractKpi.querySelector('.dash-number')).toHaveTextContent(/^15$/);
    await expect(contractKpi).toHaveTextContent('hợp đồng');
    await expect(contractKpi).toHaveTextContent('Chưa có kỳ so sánh');
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Nhà đang chọn' }), '1');
    await expect(contractKpi.querySelector('.dash-number')).toHaveTextContent(/^6$/);
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Nhà đang chọn' }), '0');
    await expect(contractKpi.querySelector('.dash-number')).toHaveTextContent(/^9$/);
    await expect(canvas.getByRole('button', { name: 'Hoá đơn chưa thu, 3 hóa đơn' })).toBeInTheDocument();
    await expect(canvas.getByText('35.000.000', { exact: true })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: '12 tháng' }));
    await expect(canvas.getByRole('button', { name: '12 tháng' })).toHaveAttribute('aria-pressed', 'true');
    const room = canvas.getByRole('button', { name: 'Mở phòng 101 · Nhà An Phú' });
    await userEvent.click(room);
    await expect(canvas.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Đóng cửa sổ' }));
    await waitFor(() => expect(room).toHaveFocus());
  },
});
export const ZeroContractsTest = meta.story({
  tags: ['!dev'],
  args: { initialMode: 'zero' },
  play: async ({ canvas }) => {
    const contractKpi = canvas.getByText('Khách thuê hiện tại', { exact: true }).closest('.dash-kpi');
    await expect(contractKpi.querySelector('.dash-number')).toHaveTextContent(/^0$/);
    await expect(contractKpi).toHaveTextContent('hợp đồng');
  },
});
export const UnknownContractsTest = meta.story({
  tags: ['!dev'],
  args: { initialMode: 'unknown' },
  play: async ({ canvas }) => {
    const contractKpi = canvas.getByText('Khách thuê hiện tại', { exact: true }).closest('.dash-kpi');
    await expect(contractKpi.querySelector('.dash-number')).toHaveTextContent(/^—$/);
    await expect(contractKpi).toHaveTextContent('Chưa xác định');
  },
});
export const PartialRecoveryTest = meta.story({
  tags: ['!dev'],
  args: { initialMode: 'partial' },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('Chưa tải được danh sách')).toBeInTheDocument();
    await expect(canvas.getAllByText('Chưa tải được dữ liệu')).toHaveLength(3);
    await userEvent.click(canvas.getByRole('button', { name: 'Hợp đồng sắp hết hạn, 3 hợp đồng' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Thử tải lại' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Hoá đơn chưa thu, 6 hóa đơn' })).toBeInTheDocument());
  },
});
