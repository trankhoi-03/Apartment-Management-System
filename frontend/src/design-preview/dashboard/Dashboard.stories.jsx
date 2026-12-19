import { expect, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import Dashboard from './Dashboard';

const meta = preview.meta({
  title: 'Pages/Dashboard',
  component: Dashboard,
  parameters: { layout: 'fullscreen', controls: { disable: true } },
});

export const Review = meta.story({});

export const InteractionTest = meta.story({
  tags: ['!dev'],
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('heading', { name: 'Tổng quan vận hành' })).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Hoá đơn chưa thu, 6 hóa đơn' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Nhà đang chọn' }), '0');
    await expect(canvas.getByRole('button', { name: 'Hoá đơn chưa thu, 3 hóa đơn' })).toBeInTheDocument();
    await expect(canvas.getByText('35.000.000', { exact: true })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: '12 tháng' }));
    await expect(canvas.getByRole('button', { name: '12 tháng' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Bản thử · Dữ liệu giả lập' }));
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Trạng thái dữ liệu' }), 'partial');
    await userEvent.click(canvas.getByRole('button', { name: 'Xem trạng thái' }));
    await expect(canvas.getByText('Chưa tải được danh sách')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Thử tải lại' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Hoá đơn chưa thu, 3 hóa đơn' })).toBeInTheDocument());
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Nhà đang chọn' }), 'all');
    await userEvent.click(canvas.getByRole('button', { name: '6 tháng' }));
  },
});
