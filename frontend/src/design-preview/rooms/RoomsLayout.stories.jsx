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
    await expect(canvas.getByRole('heading',{name:'Phòng và hợp đồng'})).toBeVisible();
    for (const name of ['Nhập dữ liệu','Xuất dữ liệu','Thêm phòng']) {
      await expect(canvas.getByRole('button',{name})).toHaveAttribute('data-size','md');
    }
    const houseMenu=canvas.getByRole('button',{name:'Thao tác với nhà'});
    await expect(houseMenu).toHaveAttribute('data-size','sm');
    await userEvent.click(houseMenu);
    await expect(canvas.getByRole('button',{name:'Thêm nhà'})).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('tab',{name:'Tất cả'})).toHaveAttribute('aria-selected','true');
    const status=canvas.getByRole('button',{name:/^Trạng thái/});
    await expect(status.closest('.gk-quick-filter')).toHaveAttribute('data-active','true');
    await userEvent.click(status);
    await expect(canvas.getByRole('checkbox',{name:'Trống'})).toBeChecked();
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('checkbox',{name:'Trống'})).not.toBeInTheDocument();
    await expect(canvas.getByRole('combobox',{name:'Nhà đang chọn'}).closest('.gk-select')).toHaveAttribute('data-size','sm');
    await userEvent.click(canvas.getByRole('button',{name:'Hiện thêm 2 bộ lọc'}));
    await expect(canvas.getByRole('button',{name:'Bỏ lọc Tầng 1'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Thu gọn bộ lọc'}));
    await userEvent.click(canvas.getByRole('button',{name:'Xóa lọc Tiện ích'}));
    await expect(canvas.queryByRole('button',{name:'Bỏ lọc Máy lạnh'})).not.toBeInTheDocument();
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
