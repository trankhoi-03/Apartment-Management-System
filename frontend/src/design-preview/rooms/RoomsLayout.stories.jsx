import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import RoomsLayout from './RoomsLayout';

const meta = preview.meta({
  title: 'Pages/Rooms and Contracts',
  component: RoomsLayout,
  parameters: { layout: 'fullscreen', controls: { disable: true }, docs: { description: { component: 'Layout review only: mock data, reusable Room Cards and filter chips, no product API or mutation.' } } },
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
    await expect(canvas.getAllByRole('button',{name:/^Bỏ lọc /}).map(chip=>chip.textContent)).toEqual(['Trống','Máy lạnh','Bàn','3–4 triệu','20–30 m²']);
    await expect(canvas.getByRole('button',{name:'Xóa tất cả'})).toBeVisible();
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
    const openRoom = canvas.getAllByRole('button',{name:'Xem chi tiết phòng P.101'})[0];
    await userEvent.click(openRoom);
    await expect(canvas.getByRole('dialog',{name:'Phòng P.101'})).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(canvas.queryByRole('dialog')).not.toBeInTheDocument();
    await expect(openRoom).toHaveFocus();
  },
});


export const RangeFilterInteractions = meta.story({
  tags: ['!dev'],
  play: async ({canvas,userEvent})=>{
    const rent=canvas.getByRole('button',{name:/^Giá thuê/});
    const area=canvas.getByRole('button',{name:/^Diện tích/});
    await userEvent.click(rent);
    await expect(canvas.getByRole('spinbutton',{name:'Từ'})).toHaveValue(3000000);
    await expect(canvas.getByRole('spinbutton',{name:'Đến'})).toHaveValue(4000000);
    await userEvent.clear(canvas.getByRole('spinbutton',{name:'Từ'}));
    await userEvent.type(canvas.getByRole('spinbutton',{name:'Từ'}),'5000000');
    await expect(canvas.getByRole('button',{name:'Áp dụng'})).toBeDisabled();
    await userEvent.click(canvas.getByRole('button',{name:'Hủy'}));
    await userEvent.click(rent);
    await expect(canvas.getByRole('spinbutton',{name:'Từ'})).toHaveValue(3000000);
    await userEvent.clear(canvas.getByRole('spinbutton',{name:'Từ'}));
    await userEvent.type(canvas.getByRole('spinbutton',{name:'Từ'}),'2000000');
    await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
    await expect(canvas.getByRole('button',{name:'Bỏ lọc 2–4 triệu'})).toBeVisible();
    await userEvent.click(area);
    await expect(canvas.getByRole('spinbutton',{name:'Từ'})).toHaveValue(20);
    await userEvent.clear(canvas.getByRole('spinbutton',{name:'Từ'}));
    await userEvent.type(canvas.getByRole('spinbutton',{name:'Từ'}),'25.5');
    await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
    await expect(canvas.getByRole('button',{name:'Bỏ lọc 25,5–30 m²'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Bộ lọc',exact:true}));
    const prices=canvas.getAllByRole('spinbutton',{name:'Từ'});
    await expect(prices[0]).toHaveValue(2000000);
    await expect(prices[1]).toHaveValue(25.5);
    await userEvent.clear(prices[1]);
    await userEvent.type(prices[1],'10');
    await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
    await expect(canvas.getByRole('button',{name:'Bỏ lọc 10–30 m²'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Bỏ lọc 2–4 triệu'}));
    await expect(canvas.getByRole('button',{name:'Giá thuê',exact:true})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Xóa lọc Diện tích'}));
    await expect(canvas.getByRole('button',{name:'Diện tích',exact:true})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Xóa tất cả'}));
    await expect(canvas.queryByText('Lọc theo:',{exact:true})).not.toBeInTheDocument();
  },
});
