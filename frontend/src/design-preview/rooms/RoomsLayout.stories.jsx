import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import RoomsLayout from './RoomsLayout';

const meta = preview.meta({
  title: 'Pages/Rooms and Contracts',
  component: RoomsLayout,
  parameters: { layout: 'fullscreen', controls: { disable: true }, docs: { description: { component: 'Layout review only: mock data, provisional room cards and filter chips, no product API or mutation.' } } },
});
export const Layout = meta.story({});
export const LayoutInteractions = meta.story({
  tags: ['!dev'],
  play: async ({canvas,userEvent})=>{
    await expect(canvas.getByRole('heading',{name:'Phòng và Hợp đồng'})).toBeVisible();
    const group=canvas.getByRole('button',{name:/^Nhà Phạm Văn Xảo/});
    await expect(group).toHaveAttribute('aria-expanded','true');
    await userEvent.click(group);
    await expect(group).toHaveAttribute('aria-expanded','false');
    await userEvent.click(group);
    await userEvent.click(canvas.getByRole('button',{name:'Trang trước · Nhà Phạm Văn Xảo'}));
    await expect(canvas.getByRole('button',{name:'Trang trước · Nhà Phạm Văn Xảo'})).toBeDisabled();
    await userEvent.selectOptions(canvas.getByRole('combobox',{name:'Nhà đang chọn'}),'ls');
    await expect(canvas.queryByRole('region',{name:'Nhà Phạm Văn Xảo'})).not.toBeInTheDocument();
    await expect(canvas.getByRole('region',{name:'Nhà Lê Văn Sỹ'})).toBeVisible();
  },
});
