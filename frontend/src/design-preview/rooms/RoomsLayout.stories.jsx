import { expect, within, waitFor } from 'storybook/test';
import {workbookBlob} from './roomDataPreview';
import {initialChips, sameRateHouses, emptyHouse} from './roomsModel';
import preview from '../../../.storybook/preview';
import RoomsLayout from './RoomsLayout';

const meta = preview.meta({
  title: 'Pages/Rooms and Contracts',
  component: RoomsLayout,
  parameters: { layout: 'fullscreen', controls: { disable: true }, docs: { description: { component: 'Layout review: mock data, reusable Room Cards, room and contract drawer, no product API or mutation.' } } },
});
// Match the Dashboard review workflow: one visible story, with a scenario control.
const scenarios = [
  ['normal', 'Mặc định', {}],
  ['filtered', 'Đã áp dụng bộ lọc', {initialFilters:initialChips}],
  ['sharedRates', 'Tất cả nhà cùng đơn giá', {houses:sameRateHouses}],
  ['empty', 'Chưa có phòng', {houses:[emptyHouse]}],
  ['noResults', 'Không có kết quả lọc', {initialFilters:[{label:'Giá thuê',min:999999999,max:null}]}],
  ['loading', 'Đang tải', {initialState:'loading'}],
  ['error', 'Lỗi tải dữ liệu', {initialState:'error'}],
];

export const Layout = meta.story({
  args: {initialScenario:'normal'},
  argTypes: {
    houses:{control:false,table:{disable:true}},
    initialFilters:{control:false,table:{disable:true}},
    initialState:{control:false,table:{disable:true}},
    initialScenario: {
      name:'Trạng thái dữ liệu',
      options:scenarios.map(([value])=>value),
      control:{type:'select',labels:Object.fromEntries(scenarios.map(([value,label])=>[value,label]))},
    },
  },
  parameters: {
    controls:{disable:false},
    docs:{description:{story:'Chọn trạng thái trong Controls. Dữ liệu giả lập, không kết nối API.'}},
  },
  render:({initialScenario})=><RoomsLayout key={initialScenario} {...(scenarios.find(([value])=>value===initialScenario)?.[2] ?? {})}/>,
});

export const LayoutInteractions = meta.story({
  args:{initialFilters:initialChips},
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
    await userEvent.click(canvas.getByRole('button',{name:'Xóa tất cả'}));
    await userEvent.click(canvas.getByRole('button',{name:'Trang sau · Nhà Phạm Văn Xảo'}));
    await userEvent.click(canvas.getByRole('button',{name:'Trang trước · Nhà Phạm Văn Xảo'}));
    await expect(canvas.getByRole('button',{name:'Trang trước · Nhà Phạm Văn Xảo'})).toBeDisabled();
    await userEvent.click(canvas.getByRole('button',{name:/^Nhà Lê Văn Sỹ/}));
    await userEvent.selectOptions(canvas.getByRole('combobox',{name:'Nhà đang chọn'}),'ls');
    await expect(canvas.queryByRole('button',{name:/^Nhà Lê Văn Sỹ/})).not.toBeInTheDocument();
    await expect(canvas.queryByRole('region',{name:'Nhà Phạm Văn Xảo'})).not.toBeInTheDocument();
    await expect(canvas.getByRole('region',{name:'Nhà Lê Văn Sỹ'})).toBeVisible();
    const openRoom = canvas.getAllByRole('button',{name:'Xem chi tiết phòng P.101 · Nhà Lê Văn Sỹ'})[0];
    await userEvent.click(openRoom);
    const dialog=canvas.getByRole('dialog',{name:'Phòng P.101'});
    await expect(dialog).toBeVisible();
    await userEvent.click(within(dialog).getByRole('button',{name:'Đóng cửa sổ'}));
    await waitFor(async()=>{await expect(dialog).not.toBeInTheDocument();await expect(openRoom).toHaveFocus();});
  },
});


export const RangeFilterInteractions = meta.story({
  args:{initialFilters:initialChips},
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

export const ResultsInteractions = meta.story({
  tags:['!dev'],
  play:async ({canvas,userEvent})=>{
    const group=within(canvas.getByRole('region',{name:'Nhà Phạm Văn Xảo'}));
    const next=group.getByRole('button',{name:'Trang sau · Nhà Phạm Văn Xảo'});
    const prev=group.getByRole('button',{name:'Trang trước · Nhà Phạm Văn Xảo'});
    await expect(prev).toBeDisabled();
    await userEvent.click(next);
    await expect(prev).toBeEnabled();
    await userEvent.click(canvas.getByRole('button',{name:'Trạng thái',exact:true}));
    await userEvent.click(canvas.getByRole('checkbox',{name:'Trống',exact:true}));
    await userEvent.click(canvas.getByRole('button',{name:'Áp dụng'}));
    await expect(prev).toBeDisabled();
    await expect(group.getByText('5 / 21 phòng phù hợp')).toBeVisible();
    await expect(group.queryByText('Nguyễn Văn A')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button',{name:'Xóa tất cả'}));
    await expect(prev).toBeDisabled();
    await userEvent.click(canvas.getByRole('tab',{name:'Đang thuê',exact:true}));
    await expect(group.getByText('11 / 21 phòng phù hợp')).toBeVisible();
    await userEvent.click(canvas.getByRole('tab',{name:'Tất cả',exact:true}));
    const search=canvas.getByRole('searchbox');
    await userEvent.type(search,'Hoang Gia');
    await expect(group.getByText('1 / 21 phòng phù hợp')).toBeVisible();
    await userEvent.clear(search);
    await expect(prev).toBeDisabled();
    await expect(canvas.getByText('Đơn giá khác nhau giữa các nhà')).toBeVisible();
    await userEvent.selectOptions(canvas.getByRole('combobox',{name:'Nhà đang chọn'}),'third');
    await expect(canvas.getByText('3.500',{exact:true})).toBeVisible();
    await expect(canvas.queryByText('Đơn giá khác nhau giữa các nhà')).not.toBeInTheDocument();
  },
});
export const ErrorRecovery = meta.story({
  tags:['!dev'],args:{initialState:'error'},
  play:async ({canvas,userEvent})=>{
    await expect(canvas.getByText('Không thể tải danh sách phòng',{selector:'strong'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Thử lại'}));
    await expect(canvas.getByRole('region',{name:'Nhà Phạm Văn Xảo'})).toBeVisible();
  },
});

// Each width is a real nested browsing viewport, so media queries and navigation
// breakpoints are exercised, not just the grid's container width.
export const ResponsiveChecks = meta.story({
  tags:['!dev'],
  render:()=> <div style={{overflowX:'auto'}}><iframe
    title="Kiểm thử responsive trang Phòng và hợp đồng"
    data-testid="rooms-responsive-frame"
    src="?id=pages-rooms-and-contracts--layout&viewMode=story&args=initialScenario:filtered"
    style={{width:1440,height:900,border:0,display:'block',maxWidth:'none'}}
  /></div>,
  play:async({canvasElement})=>{
    const frame=canvasElement.querySelector('iframe');
    await new Promise((resolve,reject)=>{
      const ready=()=>frame.contentDocument?.querySelector('.rooms-grid');
      if(ready())return resolve();
      const timeout=setTimeout(()=>{clearInterval(poll);reject(new Error('Preview iframe did not render'));},15000);
      const poll=setInterval(()=>{if(ready()){clearTimeout(timeout);clearInterval(poll);resolve();}},100);
    });
    const doc=frame.contentDocument,win=frame.contentWindow;
    for(const width of [1440,1280,1024,768,390,320]){
      frame.style.width=width+'px';
      // Allow resize subscriptions, layout and fonts to settle.
      await new Promise(resolve=>win.requestAnimationFrame(()=>win.requestAnimationFrame(resolve)));
      await doc.fonts.ready;
      await new Promise(resolve=>win.requestAnimationFrame(()=>win.requestAnimationFrame(resolve)));
      const available=doc.documentElement.clientWidth;
      await expect(win.innerWidth).toBe(width);
      await expect(doc.documentElement.scrollWidth).toBeLessThanOrEqual(available+1);
      for(const selector of ['.rooms-layout','.rooms-property','.rooms-filters','.rooms-group','.gk-pagination','.gk-room-card']){
        for(const element of doc.querySelectorAll(selector)){
          const r=element.getBoundingClientRect();
          await expect(r.left).toBeGreaterThanOrEqual(-1);
          await expect(r.right).toBeLessThanOrEqual(available+1);
          await expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth+1);
        }
      }
      const trigger=doc.querySelector('.gk-quick-filter__trigger');
      trigger.click();
      await new Promise(resolve=>win.requestAnimationFrame(()=>win.requestAnimationFrame(resolve)));
      const panel=doc.querySelector('.gk-filter-popover__panel');
      await expect(panel).not.toBeNull();
      const box=panel.getBoundingClientRect();
      await expect(box.left).toBeGreaterThanOrEqual(-1);
      await expect(box.right).toBeLessThanOrEqual(available+1);
      trigger.click();
      await new Promise(resolve=>win.requestAnimationFrame(()=>win.requestAnimationFrame(resolve)));
    }
    frame.style.width='1440px';
  },
});
export const KeyboardChecks = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    const skip=canvas.getByRole('link',{name:'Chuyển đến nội dung chính'});
    skip.focus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('main')).toHaveFocus();
    const all=canvas.getByRole('tab',{name:'Tất cả',exact:true});
    all.focus();
    await userEvent.keyboard('{ArrowRight}');
    const vacant=canvas.getByRole('tab',{name:'Trống',exact:true});
    await expect(vacant).toHaveFocus();
    await expect(vacant).toHaveAttribute('aria-selected','true');
    const trigger=canvas.getByRole('button',{name:/^Trạng thái(?: |$)/});
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('checkbox',{name:'Trống',exact:true})).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveFocus();
    await expect(trigger).toHaveAttribute('aria-expanded','false');
    const room=canvas.getAllByRole('button',{name:/^Xem chi tiết phòng /})[0];
    await expect(room).toHaveAccessibleName(/ · Nhà /);
    room.focus();
    await userEvent.keyboard('{Enter}');
    const dialog=canvas.getByRole('dialog');
    await expect(dialog).toBeVisible();
    // Escape is checked with a real browser key press, not synthetic events.
    const close=within(dialog).getByRole('button',{name:'Đóng cửa sổ'});
    close.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(async()=>{await expect(dialog).not.toBeInTheDocument();await expect(room).toHaveFocus();});
  },
});

export const DrawerInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    const room=canvas.getAllByRole('button',{name:/^Xem chi tiết phòng P.101/})[0];
    await userEvent.click(room);
    const dialog=canvas.getByRole('dialog',{name:'Phòng P.101'});
    await expect(dialog).toHaveClass('room-details-drawer');
    await expect(canvas.getByRole('heading',{name:'Thông tin phòng'})).toBeVisible();
    await expect(canvas.getByRole('heading',{name:'Khách thuê hiện tại'})).toBeVisible();
    await expect(canvas.getByRole('heading',{name:'Hợp đồng hiện tại'})).toBeVisible();
    await expect(Array.from(dialog.querySelectorAll('.room-details-section h3'),node=>node.textContent)).toEqual(['Khách thuê hiện tại','Hợp đồng hiện tại','Thông tin phòng','Điện & nước']);
    const actions=canvas.getByRole('button',{name:'Thao tác với phòng và hợp đồng'});
    await expect(actions).toHaveTextContent('Thao tác');
    await expect(actions).toHaveAttribute('data-size','sm');
    await expect(dialog.querySelector('.room-details-residence .gk-badge')).toHaveAttribute('data-appearance','outline');
    await expect(within(dialog).getByRole('link',{name:'Nguyễn Văn A'})).toHaveAttribute('href','#tenant-preview/px-1');
    await expect(dialog.querySelector('.gk-dialog__head')).toContainElement(actions);
    await expect(dialog.querySelector('.gk-dialog__head')).toContainElement(dialog.querySelector('.room-details-identity'));

    await expect(canvas.queryByRole('button',{name:'Xóa phòng'})).not.toBeInTheDocument();
    await userEvent.click(actions);
    await expect(canvas.getByRole('button',{name:'Xóa phòng'})).toBeVisible();
    await expect(canvas.getByRole('button',{name:'Nhân bản phòng'})).toBeVisible();
    await expect(canvas.queryByRole('button',{name:'Sao chép phòng'})).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await expect(actions).toHaveAttribute('aria-expanded','false');
    await expect(actions).toHaveFocus();
    await userEvent.click(actions);
    await userEvent.click(canvas.getByRole('button',{name:'Sửa phòng'}));
    await expect(canvas.getByRole('dialog',{name:'Sửa phòng P.101'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Hủy'}));
    await waitFor(async()=>await expect(actions).toHaveFocus());
    await userEvent.click(canvas.getByText('Danh sách người ở (1)',{exact:true}));
    await expect(canvas.getByText('Nguyễn Văn A (Đại diện)',{exact:true})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Ghi chỉ số & Tính tiền'}));
    await expect(canvas.getByRole('dialog',{name:'Ghi chỉ số & Tính tiền'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Hủy',exact:true}));
    await userEvent.keyboard('{Escape}');
    await waitFor(async()=>{await expect(dialog).not.toBeInTheDocument();await expect(room).toHaveFocus();});
    await userEvent.click(canvas.getAllByRole('button',{name:/^Xem chi tiết phòng B.301/})[0]);
    await expect(canvas.getByText('Chưa có hợp đồng',{exact:true})).toBeVisible();
    await expect(canvas.getByRole('dialog').querySelector('.room-details-empty .gk-badge')).toBeNull();
    await expect(canvas.getByRole('button',{name:'Thêm hợp đồng'})).toBeVisible();
    await expect(canvas.queryByRole('heading',{name:'Khách thuê hiện tại'})).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(room);
    await userEvent.click(canvas.getByRole('link',{name:'Nguyễn Văn A'}));
    await waitFor(async()=>await expect(canvas.getByRole('heading',{name:'Khách thuê',exact:true})).toHaveFocus());
    await expect(canvas.getByRole('heading',{name:'Nguyễn Văn A'})).toBeVisible();
    await userEvent.click(canvas.getByRole('link',{name:'Quay lại Phòng và hợp đồng'}));
    await waitFor(async()=>await expect(canvas.getByRole('heading',{name:'Phòng và hợp đồng'})).toBeVisible());
  }
});

export const RoomFormInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Thêm phòng',exact:true}));
    const add=within(canvas.getByRole('dialog',{name:'Thêm phòng mới'}));
    await expect(add.getByRole('combobox',{name:'Thuộc nhà trọ'})).toHaveValue('px');
    await expect(add.getByRole('button',{name:'Đóng cửa sổ'})).toHaveStyle({borderColor:'rgba(0, 0, 0, 0)'});
    await userEvent.click(add.getByRole('button',{name:'Thêm phòng',exact:true}));
    await expect(add.getByText('Vui lòng nhập số phòng.')).toBeVisible();
    await userEvent.type(add.getByRole('textbox',{name:'Số phòng'}),'P.TEST');
    await userEvent.selectOptions(add.getByRole('combobox',{name:'Tầng'}),'__new__');
    await userEvent.type(add.getByRole('textbox',{name:'Tên tầng mới'}),'Tầng 10');
    await userEvent.type(add.getByRole('textbox',{name:'Giá thuê/tháng'}),'2000000');
    await userEvent.type(add.getByRole('textbox',{name:'Diện tích'}),'25,5');
    await userEvent.selectOptions(add.getByRole('combobox',{name:'Loại phòng'}),'Phòng VIP');
    await userEvent.selectOptions(add.getByRole('combobox',{name:'Phương thức tính tiền điện'}),'split_ratio');
    await userEvent.selectOptions(add.getByRole('combobox',{name:'Phương thức tính tiền nước'}),'person');
    await userEvent.type(add.getByRole('textbox',{name:'Đặc điểm & nội thất'}),'máy lạnh,');
    await expect(add.getByRole('button',{name:'Xóa Máy lạnh'})).toBeVisible();
    await userEvent.click(add.getByRole('button',{name:'Thêm phòng',exact:true}));
    const created=await canvas.findByRole('button',{name:'Xem chi tiết phòng P.TEST · Nhà Phạm Văn Xảo'});
    await userEvent.click(created);
    await expect(canvas.getByText('Chưa có hợp đồng',{exact:true})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Thao tác với phòng và hợp đồng'}));
    await userEvent.click(canvas.getByRole('button',{name:'Sửa phòng'}));
    const edit=within(canvas.getByRole('dialog',{name:'Sửa phòng P.TEST'}));
    await expect(edit.getByRole('combobox',{name:'Tầng'})).toHaveValue('Tầng 10');
    await expect(edit.getByRole('textbox',{name:'Diện tích'})).toHaveValue('25.5');
    await expect(edit.getByRole('combobox',{name:'Loại phòng'})).toHaveValue('Phòng VIP');
    await expect(edit.getByRole('combobox',{name:'Phương thức tính tiền điện'})).toHaveValue('split_ratio');
    await expect(edit.getByRole('combobox',{name:'Phương thức tính tiền nước'})).toHaveValue('person');
    await userEvent.selectOptions(edit.getByRole('combobox',{name:'Phương thức tính tiền điện'}),'fixed_price');
    await userEvent.selectOptions(edit.getByRole('combobox',{name:'Phương thức tính tiền nước'}),'meter');
    const cost=edit.getByRole('textbox',{name:'Giá thuê/tháng'});
    await expect(cost).toHaveValue('2.000.000');
    await userEvent.clear(cost);
    await userEvent.type(cost,'2300000');
    await userEvent.click(edit.getByRole('button',{name:'Lưu thay đổi'}));
    await expect(canvas.getByText('2.300.000 ₫ / tháng',{exact:true})).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(canvas.getAllByRole('button',{name:/^Xem chi tiết phòng P.101/})[0]);
    await userEvent.click(canvas.getByRole('button',{name:'Thao tác với phòng và hợp đồng'}));
    await userEvent.click(canvas.getByRole('button',{name:'Nhân bản phòng'}));
    const copy=within(canvas.getByRole('dialog',{name:'Nhân bản phòng'}));
    await expect(copy.getByRole('textbox',{name:'Số phòng'})).toHaveValue('P.101_copy');
    await expect(copy.getByRole('combobox',{name:'Tầng'})).toHaveValue('Tầng 1');
    await expect(copy.getByRole('combobox',{name:'Loại phòng'})).toHaveValue('Phòng Standard');
    await userEvent.clear(copy.getByRole('textbox',{name:'Số phòng'}));
    await userEvent.type(copy.getByRole('textbox',{name:'Số phòng'}),'P.101');
    await userEvent.click(copy.getByRole('button',{name:'Nhân bản phòng',exact:true}));
    await expect(copy.getByText('Số phòng đã tồn tại trong nhà trọ này. Hãy nhập số phòng khác.')).toBeVisible();
    await userEvent.clear(copy.getByRole('textbox',{name:'Số phòng'}));
    await userEvent.type(copy.getByRole('textbox',{name:'Số phòng'}),'P.101_copy');
    await userEvent.click(copy.getByRole('button',{name:'Nhân bản phòng',exact:true}));
    await userEvent.keyboard('{Escape}');
    await userEvent.click(await canvas.findByRole('button',{name:'Xem chi tiết phòng P.101_copy · Nhà Phạm Văn Xảo'}));
    await expect(canvas.getByText('Chưa có hợp đồng',{exact:true})).toBeVisible();
  }
});


export const ContractFormInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Xem chi tiết phòng B.301 · Nhà Phạm Văn Xảo'}));
    await userEvent.click(canvas.getByRole('button',{name:'Thêm hợp đồng'}));
    const pristine=canvas.getByRole('dialog',{name:'Thêm hợp đồng'});
    await userEvent.click(within(pristine).getByRole('button',{name:'Đóng cửa sổ'}));
    await expect(pristine).not.toBeInTheDocument();
    await expect(canvas.getByRole('dialog',{name:'Phòng B.301'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Thêm hợp đồng'}));
    const add=within(canvas.getByRole('dialog',{name:'Thêm hợp đồng'}));
    await expect(add.getByRole('button',{name:'Đóng cửa sổ'})).toHaveStyle({borderColor:'rgba(0, 0, 0, 0)'});
    await userEvent.click(add.getByRole('button',{name:'Tạo hợp đồng'}));
    await expect(add.getByText('Vui lòng nhập họ tên.')).toBeVisible();
    await userEvent.type(add.getByRole('textbox',{name:'Họ tên',exact:true}),'Khách thử nghiệm');
    await userEvent.click(add.getByRole('button',{name:'Hủy'}));
    const discard=within(canvas.getByRole('dialog',{name:'Hủy thay đổi?'}));
    await expect(discard.getByRole('button',{name:'Đóng cửa sổ'})).toHaveStyle({borderColor:'rgba(0, 0, 0, 0)'});
    await userEvent.click(discard.getByRole('button',{name:'Tiếp tục chỉnh sửa'}));
    await expect(add.getByRole('textbox',{name:'Họ tên',exact:true})).toHaveValue('Khách thử nghiệm');
    await userEvent.type(add.getByRole('textbox',{name:'Số điện thoại'}),'0912345678');
    await userEvent.type(add.getByRole('textbox',{name:'Tiền thuê / tháng'}),'3500000');
    await expect(add.getByRole('textbox',{name:'Đơn giá điện',exact:true})).toHaveValue('3.000');
    await userEvent.click(add.getByRole('button',{name:'Chia hoá đơn tổng'}));
    await expect(add.queryByRole('textbox',{name:'Đơn giá điện',exact:true})).not.toBeInTheDocument();
    await userEvent.clear(add.getByRole('textbox',{name:'Số người thuê'}));
    await userEvent.type(add.getByRole('textbox',{name:'Số người thuê'}),'2');
    const second=within(add.getByRole('group',{name:'Người thứ 2'}));
    await userEvent.type(second.getByRole('textbox',{name:'Họ tên'}),'Người ở cùng');
    const people=add.getByRole('textbox',{name:'Số người thuê'});
    await userEvent.clear(people);
    await userEvent.type(people,'3');
    await userEvent.type(within(add.getByRole('group',{name:'Người thứ 3'})).getByRole('textbox',{name:'Họ tên'}),'Bản nháp người thứ ba');
    await userEvent.clear(people);
    await userEvent.type(people,'2');
    await expect(add.queryByRole('group',{name:'Người thứ 3'})).not.toBeInTheDocument();
    await userEvent.clear(people);
    await userEvent.type(people,'3');
    await expect(within(add.getByRole('group',{name:'Người thứ 3'})).getByRole('textbox',{name:'Họ tên'})).toHaveValue('Bản nháp người thứ ba');
    await userEvent.clear(people);
    await userEvent.type(people,'2');
    await userEvent.click(add.getByRole('button',{name:'Tạo hợp đồng'}));
    const done=within(canvas.getByRole('dialog',{name:'Đã tạo hợp đồng'}));
    await userEvent.click(done.getByRole('button',{name:'Đóng',exact:true}));
    await expect(canvas.getByRole('link',{name:'Khách thử nghiệm'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Thao tác với phòng và hợp đồng'}));
    await userEvent.click(canvas.getByRole('button',{name:'Sửa hợp đồng'}));
    const edit=within(canvas.getByRole('dialog',{name:'Sửa hợp đồng'}));
    await expect(edit.getByRole('textbox',{name:'Tiền thuê / tháng'})).toHaveValue('3.500.000');
    await userEvent.click(edit.getByRole('button',{name:'Theo đồng hồ'}));
    await expect(edit.getByText('Phương thức tính điện sẽ thay đổi khi lưu.',{exact:false})).toBeVisible();
    await expect(edit.queryByRole('combobox',{name:'Phạm vi áp dụng đơn giá mới'})).not.toBeInTheDocument();
    await userEvent.click(edit.getByRole('checkbox',{name:'Cập nhật đơn giá mới'}));
    await expect(edit.getByText('Phạm vi bên dưới áp dụng cho đơn giá mới.')).toBeVisible();
    await expect(edit.getByRole('combobox',{name:'Phạm vi áp dụng đơn giá mới'})).toHaveValue('future');
    await userEvent.type(edit.getByRole('textbox',{name:'Đơn giá điện mới'}),'3500');
    await userEvent.selectOptions(edit.getByRole('combobox',{name:'Phạm vi áp dụng đơn giá mới'}),'future');
    await expect(edit.queryByRole('combobox',{name:'Kỳ hóa đơn cần cập nhật'})).not.toBeInTheDocument();
    await userEvent.clear(edit.getByRole('textbox',{name:'Số điện thoại'}));
    await userEvent.type(edit.getByRole('textbox',{name:'Số điện thoại'}),'0987654321');
    await userEvent.click(edit.getByRole('button',{name:'Lưu thay đổi'}));
    const confirm=within(canvas.getByRole('dialog',{name:'Xác nhận đổi số điện thoại'}));
    await userEvent.click(confirm.getByRole('button',{name:'Xác nhận đổi số'}));
    await expect(canvas.getByText('0987654321',{exact:true})).toBeVisible();
  }
});


export const BillingFormInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Xem chi tiết phòng P.101 · Nhà Phạm Văn Xảo'}));
    await userEvent.click(canvas.getByRole('button',{name:'Ghi chỉ số & Tính tiền'}));
    const bill=within(canvas.getByRole('dialog',{name:'Ghi chỉ số & Tính tiền'}));
    await expect(bill.getByRole('textbox',{name:'Chỉ số điện đầu kỳ'})).toHaveValue('220');
    await expect(bill.getByRole('textbox',{name:'Chỉ số nước đầu kỳ'})).toHaveValue('18');
    await userEvent.click(bill.getByRole('button',{name:'Tính tiền',exact:true}));
    await expect(bill.getByText('Nhập chỉ số điện cuối kỳ.')).toBeVisible();
    await expect(bill.getByRole('textbox',{name:'Chỉ số điện cuối kỳ'})).toHaveFocus();
    await userEvent.type(bill.getByRole('textbox',{name:'Chỉ số điện cuối kỳ'}),'270');
    await expect(bill.getByText('Nhập chỉ số nước cuối kỳ.')).toBeVisible();
    await userEvent.type(bill.getByRole('textbox',{name:'Chỉ số nước cuối kỳ'}),'23');
    await userEvent.click(bill.getByRole('button',{name:'Tính tiền',exact:true}));
    const review=within(canvas.getByRole('dialog',{name:'Xác nhận số liệu'}));
    await expect(review.getByText('3.730.000 ₫',{exact:true})).toBeVisible();
    await userEvent.click(review.getByRole('button',{name:'Tạo hóa đơn'}));
    await expect(bill.getByText('Đã tạo hóa đơn',{exact:true})).toBeVisible();
    await userEvent.click(bill.getByRole('button',{name:'Đóng (gửi email sau)'}));
    await userEvent.click(canvas.getByRole('button',{name:'Ghi chỉ số & Tính tiền'}));
    const pending=within(canvas.getByRole('dialog',{name:'Ghi chỉ số & Tính tiền'}));
    await expect(pending.getByText('Kỳ này đã có hóa đơn',{exact:true})).toBeVisible();
    await expect(pending.queryByRole('button',{name:'Tính tiền',exact:true})).not.toBeInTheDocument();
  }
});

export const HouseFormInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Thao tác với nhà'}));
    await userEvent.click(canvas.getByRole('button',{name:'Thêm nhà',exact:true}));
    await expect(canvas.getByRole('dialog',{name:'Thêm nhà trọ mới'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Thêm nhà trọ',exact:true}));
    await expect(canvas.getByText('Vui lòng nhập tên nhà trọ.')).toBeVisible();
    await userEvent.type(canvas.getByRole('textbox',{name:'Tên nhà trọ'}),'Nhà mới thử nghiệm');
    await userEvent.type(canvas.getByRole('textbox',{name:'Điện · Theo đồng hồ',exact:true}),'-1');
    await userEvent.click(canvas.getByRole('button',{name:'Thêm nhà trọ',exact:true}));
    await expect(canvas.getByText(/Nhập số không âm/)).toBeVisible();
    await userEvent.clear(canvas.getByRole('textbox',{name:'Điện · Theo đồng hồ',exact:true}));
    await userEvent.type(canvas.getByRole('textbox',{name:'Điện · Theo đồng hồ',exact:true}),'3500');
    await expect(canvas.queryByText('Màu chủ đề (tùy chọn)')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button',{name:'Thêm nhà trọ',exact:true}));
    await expect(canvas.getByRole('combobox',{name:'Nhà đang chọn'})).toHaveDisplayValue('Nhà mới thử nghiệm');
    await expect(canvas.getByRole('region',{name:'Nhà mới thử nghiệm'})).toBeVisible();
    await expect(canvas.getByText('Chưa có phòng')).toBeVisible();
  }
});

export const ResidenceEditShortcut = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Xem chi tiết phòng P.205 · Nhà Phạm Văn Xảo'}));
    const trigger=canvas.getByRole('button',{name:'Đăng ký tạm trú',exact:true});
    await userEvent.click(trigger);
    await expect(canvas.getByRole('dialog',{name:'Sửa hợp đồng'})).toBeVisible();
    await waitFor(()=>expect(canvas.getByRole('heading',{name:'Người ở & đăng ký cư trú'})).toHaveFocus());
    await expect(canvas.getAllByRole('checkbox',{name:'Đăng ký tạm trú'})[0]).not.toBeChecked();
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveFocus();
  }
});

export const HouseManagementInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    const picker=canvas.getByRole('combobox',{name:'Nhà đang chọn'});
    const open=async name=>{await userEvent.click(canvas.getByRole('button',{name:'Thao tác với nhà'}));await userEvent.click(canvas.getByRole('button',{name,exact:true}));};
    await userEvent.selectOptions(picker,'px');
    await open('Xoá nhà');
    await expect(canvas.getByRole('dialog',{name:'Không thể xóa nhà'})).toBeVisible();
    await expect(canvas.getByText('Nhà còn 21 phòng')).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Đóng',exact:true}));
    await open('Chỉnh sửa nhà');
    await expect(canvas.getByRole('textbox',{name:'Tên nhà trọ'})).toHaveValue('Nhà Phạm Văn Xảo');
    await expect(canvas.getByRole('textbox',{name:'Điện · Theo đồng hồ',exact:true})).toHaveValue('3000');
    await userEvent.clear(canvas.getByRole('textbox',{name:'Tên nhà trọ'}));
    await userEvent.type(canvas.getByRole('textbox',{name:'Tên nhà trọ'}),'Nhà đã sửa');
    await userEvent.clear(canvas.getByRole('textbox',{name:'Điện · Theo đồng hồ',exact:true}));
    await userEvent.type(canvas.getByRole('textbox',{name:'Điện · Theo đồng hồ',exact:true}),'4000');
    await userEvent.click(canvas.getByRole('button',{name:'Lưu thay đổi'}));
    await expect(picker).toHaveDisplayValue('Nhà đã sửa');
    await expect(canvas.getByRole('region',{name:'Nhà đã sửa'})).toBeVisible();
    await open('Nhân bản nhà');
    await expect(canvas.getByRole('textbox',{name:'Tên nhà trọ'})).toHaveValue('Nhà đã sửa_copy');
    await expect(canvas.getByRole('textbox',{name:'Điện · Theo đồng hồ',exact:true})).toHaveValue('4000');
    await userEvent.click(canvas.getByRole('button',{name:'Nhân bản nhà',exact:true}));
    await expect(picker).toHaveDisplayValue('Nhà đã sửa_copy');
    await expect(canvas.getByText('Chưa có phòng',{exact:true})).toBeVisible();
    await open('Xoá nhà');
    await expect(canvas.getByRole('dialog',{name:'Xóa nhà',exact:true})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Hủy',exact:true}));
    await expect(picker).toHaveDisplayValue('Nhà đã sửa_copy');
    await open('Xoá nhà');
    await userEvent.click(canvas.getByRole('button',{name:'Xóa nhà',exact:true}));
    await expect(canvas.getByRole('dialog',{name:'Đã xóa nhà'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Đóng',exact:true}));
    await expect(picker).toHaveDisplayValue('Tất cả nhà trọ');
    await expect(canvas.queryByRole('option',{name:'Nhà đã sửa_copy'})).not.toBeInTheDocument();
  }
});

export const RoomLifecycleInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    const room=name=>canvas.getByRole('button',{name:'Xem chi tiết phòng '+name+' · Nhà Phạm Văn Xảo'});
    const open=async name=>{await userEvent.click(canvas.getByRole('button',{name:'Thao tác với phòng và hợp đồng'}));await userEvent.click(canvas.getByRole('button',{name,exact:true}));};
    await userEvent.click(room('B.301'));
    await open('Xóa phòng');
    let modal=within(canvas.getByRole('dialog',{name:'Xóa phòng',exact:true}));
    await userEvent.click(modal.getByRole('button',{name:'Hủy',exact:true}));
    await open('Xóa phòng');
    modal=within(canvas.getByRole('dialog',{name:'Xóa phòng',exact:true}));
    await userEvent.click(modal.getByRole('button',{name:'Xóa phòng',exact:true}));
    await userEvent.click(within(canvas.getByRole('dialog',{name:'Đã xóa phòng'})).getByRole('button',{name:'Đóng',exact:true}));
    await expect(canvas.queryByRole('button',{name:'Xem chi tiết phòng B.301 · Nhà Phạm Văn Xảo'})).not.toBeInTheDocument();
    await userEvent.click(room('P.101'));
    await open('Xóa phòng');
    const blocked=within(canvas.getByRole('dialog',{name:'Không thể xóa phòng'}));
    await expect(blocked.getByText('Phòng còn hợp đồng đang hoạt động')).toBeVisible();
    await userEvent.click(blocked.getByRole('button',{name:'Kết thúc hợp đồng'}));
    const end=within(canvas.getByRole('dialog',{name:'Kết thúc hợp đồng'}));
    await userEvent.click(end.getByRole('button',{name:'Kết thúc hợp đồng',exact:true}));
    const confirm=within(canvas.getByRole('dialog',{name:'Xác nhận kết thúc hợp đồng'}));
    await userEvent.click(confirm.getByRole('button',{name:'Quay lại'}));
    await userEvent.click(end.getByRole('button',{name:'Kết thúc hợp đồng',exact:true}));
    await userEvent.click(within(canvas.getByRole('dialog',{name:'Xác nhận kết thúc hợp đồng'})).getByRole('button',{name:'Xác nhận kết thúc'}));
    await expect(end.getByText('Đã kết thúc hợp đồng',{exact:true})).toBeVisible();
    await userEvent.click(end.getByRole('button',{name:'Đóng',exact:true}));
    await expect(canvas.getByRole('button',{name:'Thêm hợp đồng'})).toBeVisible();
  }
});

export const CheckoutInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Xem chi tiết phòng P.101 · Nhà Phạm Văn Xảo'}));
    await userEvent.click(canvas.getByRole('button',{name:'Thao tác với phòng và hợp đồng'}));
    await userEvent.click(canvas.getByRole('button',{name:'Kết thúc hợp đồng',exact:true}));
    const end=within(canvas.getByRole('dialog',{name:'Kết thúc hợp đồng'}));
    await userEvent.click(end.getByRole('button',{name:'Chốt hóa đơn cuối'}));
    await userEvent.click(end.getByRole('button',{name:'Tính hóa đơn cuối'}));
    await expect(end.getByText('Nhập chỉ số điện cuối kỳ.')).toBeVisible();
    await userEvent.type(end.getByRole('textbox',{name:'Chỉ số điện cuối kỳ'}),'270');
    await userEvent.type(end.getByRole('textbox',{name:'Chỉ số nước cuối kỳ'}),'23');
    await userEvent.click(end.getByRole('button',{name:'Tính hóa đơn cuối'}));
    await userEvent.click(within(canvas.getByRole('dialog',{name:'Xác nhận hóa đơn & kết thúc'})).getByRole('button',{name:'Kết thúc & tạo hóa đơn'}));
    await expect(end.getByText('Đã kết thúc hợp đồng',{exact:true})).toBeVisible();
    await expect(end.getByText('Chờ thanh toán',{exact:true})).toBeVisible();
    await userEvent.click(end.getByRole('button',{name:'Đóng (gửi email sau)'}));
    await expect(canvas.getByRole('button',{name:'Thêm hợp đồng'})).toBeVisible();
  }
});

export const ReportIncidentInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Xem chi tiết phòng B.301 · Nhà Phạm Văn Xảo'}));
    await userEvent.click(canvas.getByRole('button',{name:'Thao tác với phòng và hợp đồng'}));
    await userEvent.click(canvas.getByRole('button',{name:'Báo cáo sự cố',exact:true}));
    const report=within(canvas.getByRole('dialog',{name:'Báo cáo sự cố'}));
    await userEvent.click(report.getByRole('button',{name:'Báo cáo',exact:true}));
    await expect(report.getByText('Vui lòng nhập mô tả sự cố.')).toBeVisible();
    await userEvent.type(report.getByRole('textbox',{name:'Mô tả sự cố / hư hỏng'}),'Hỏng bóng đèn phòng');
    await userEvent.type(report.getByRole('textbox',{name:'Thông tin bên xử lý (tùy chọn)'}),'Thợ điện A');
    await userEvent.click(report.getByRole('button',{name:'Báo cáo',exact:true}));
    const success=within(canvas.getByRole('dialog',{name:'Đã báo cáo sự cố'}));
    await expect(success.getByText('Đã tiếp nhận')).toBeVisible();
    await expect(success.getByText('Hỏng bóng đèn phòng')).toBeVisible();
    await userEvent.click(success.getByRole('button',{name:'Đóng',exact:true}));
    const detail=within(canvas.getByRole('dialog',{name:'Phòng B.301'}));
    await expect(detail.getByText('Có sự cố chưa xử lý')).toBeVisible();
    await userEvent.click(detail.getByRole('button',{name:'Xem sự cố'}));
    await waitFor(async()=>await expect(canvas.getByRole('heading',{name:'Sự cố',exact:true})).toBeVisible());
    await expect(canvas.getByText('Hỏng bóng đèn phòng')).toBeVisible();
    await expect(canvas.getByText('Phòng B.301 · Nhà Phạm Văn Xảo')).toBeVisible();
    await userEvent.click(canvas.getByRole('link',{name:'Quay lại Phòng và hợp đồng'}));
    await waitFor(async()=>await expect(canvas.getByRole('heading',{name:'Phòng và hợp đồng',exact:true})).toBeVisible());
  }
});

export const ContractExportInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Xem chi tiết phòng B.301 · Nhà Phạm Văn Xảo'}));
    await userEvent.click(canvas.getByRole('button',{name:'Thao tác với phòng và hợp đồng'}));
    await expect(canvas.queryByRole('button',{name:'Xuất hợp đồng',exact:true})).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');await userEvent.keyboard('{Escape}');
    await userEvent.click(canvas.getByRole('button',{name:'Xem chi tiết phòng P.101 · Nhà Phạm Văn Xảo'}));
    await userEvent.click(canvas.getByRole('button',{name:'Thao tác với phòng và hợp đồng'}));
    await userEvent.click(canvas.getByRole('button',{name:'Xuất hợp đồng',exact:true}));
    const exportForm=within(canvas.getByRole('dialog',{name:'Xuất hợp đồng'}));
    await expect(exportForm.getByText('Word (.docx)')).toBeVisible();
    await expect(exportForm.getByText('Hợp Đồng Phòng P.101 - Mẫu.docx')).toBeVisible();
    await userEvent.click(exportForm.getByRole('button',{name:'Tải file Word'}));
    await expect(exportForm.getByText('Đã tạo file Word')).toBeVisible();
    await expect(exportForm.getByRole('button',{name:'Tải lại'})).toBeVisible();
  }
});

export const RoomDataInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Nhập dữ liệu',exact:true}));
    const importForm=within(canvas.getByRole('dialog',{name:'Nhập dữ liệu'}));
    await expect(importForm.getByRole('button',{name:'Tải file mẫu .xlsx'})).toBeVisible();
    await userEvent.click(importForm.getByRole('tab',{name:'Nhập dữ liệu'}));
    await expect(importForm.getByRole('button',{name:'Tiếp tục'})).toBeDisabled();
    const sample=workbookBlob([['Nhà mới thử nghiệm','P.999',2200000,24,'Trống','Có','Bàn']],[],true);
    await userEvent.upload(importForm.getByLabelText('Tệp Excel'),new File([sample],'phong-mau.xlsx',{type:sample.type}));
    await userEvent.click(importForm.getByRole('button',{name:'Tiếp tục'}));
    const review=within(await canvas.findByRole('dialog',{name:'Kiểm tra dữ liệu'}));
    await expect(review.getByText('P.999',{exact:true})).toBeVisible();
    await userEvent.click(review.getByRole('button',{name:'Nhập dữ liệu',exact:true}));
    const success=within(await canvas.findByRole('dialog',{name:'Đã nhập dữ liệu'}));
    await expect(success.getByText('Nhập dữ liệu thành công')).toBeVisible();
    await userEvent.click(success.getByRole('button',{name:'Đóng',exact:true}));
    await expect(canvas.getByRole('region',{name:'Nhà mới thử nghiệm'})).toBeVisible();
    await userEvent.click(canvas.getByRole('button',{name:'Xuất dữ liệu',exact:true}));
    const exportForm=within(canvas.getByRole('dialog',{name:'Xuất dữ liệu'}));
    await expect(exportForm.getByText('51 phòng',{exact:true})).toBeVisible();
    await userEvent.click(exportForm.getByRole('button',{name:'Xuất dữ liệu',exact:true}));
    await expect(exportForm.getByText('Đã tạo file Excel')).toBeVisible();
  }
});

export const SavedViewInteractions = meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    await userEvent.click(canvas.getByRole('button',{name:'Thêm chế độ xem'}));
    let editor=within(canvas.getByRole('dialog',{name:'Tạo chế độ xem'}));
    for(const name of ['Thông tin phòng','Chi phí','Hợp đồng và vận hành'])await expect(editor.getByRole('heading',{name,exact:true})).toBeVisible();
    await userEvent.click(editor.getByRole('button',{name:'Tạo chế độ xem',exact:true}));
    await expect(editor.getByText('Vui lòng nhập tên chế độ xem.')).toBeVisible();
    await userEvent.type(editor.getByRole('textbox',{name:'Tên chế độ xem'}),'Phòng có máy lạnh');
    await userEvent.click(editor.getByRole('button',{name:'Tiện ích',exact:true}));
    await userEvent.click(editor.getByRole('checkbox',{name:'Máy lạnh',exact:true}));
    await userEvent.click(editor.getByRole('button',{name:'Tạo chế độ xem',exact:true}));
    await expect(canvas.getByRole('tab',{name:'Phòng có máy lạnh'})).toHaveAttribute('aria-selected','true');
    await userEvent.click(canvas.getByRole('button',{name:'Quản lý chế độ xem',exact:true}));
    let manager=within(canvas.getByRole('dialog',{name:'Quản lý chế độ xem'}));
    const nextRow=manager.getByRole('button',{name:'Thao tác Phòng Deluxe'});
    const before=nextRow.getBoundingClientRect().top;
    await userEvent.click(manager.getByRole('button',{name:'Thao tác Phòng Standard'}));
    await expect(manager.getByRole('group',{name:'Thao tác Phòng Standard'})).toBeVisible();
    await expect(nextRow.getBoundingClientRect().top).toBe(before);
    await userEvent.keyboard('{Escape}');
    await expect(manager.queryByRole('group',{name:'Thao tác Phòng Standard'})).not.toBeInTheDocument();
    await userEvent.click(manager.getByRole('button',{name:'Thao tác Phòng có máy lạnh'}));
    await userEvent.click(manager.getByRole('button',{name:'Chỉnh sửa',exact:true}));
    editor=within(canvas.getByRole('dialog',{name:'Chỉnh sửa chế độ xem'}));
    await expect(editor.getByRole('textbox',{name:'Tên chế độ xem'})).toHaveValue('Phòng có máy lạnh');
    await userEvent.click(editor.getByRole('button',{name:'Lưu thành chế độ xem mới'}));
    await expect(manager.getByRole('button',{name:'Phòng có máy lạnh (bản sao) Máy lạnh',exact:true})).toHaveAttribute('aria-pressed','true');
    await userEvent.click(manager.getByRole('button',{name:'Tạo chế độ xem mới'}));
    editor=within(canvas.getByRole('dialog',{name:'Tạo chế độ xem'}));
    await userEvent.click(editor.getByRole('button',{name:'Hủy',exact:true}));
    await expect(canvas.getByRole('dialog',{name:'Quản lý chế độ xem'})).toBeVisible();
    await userEvent.click(manager.getByRole('button',{name:'Thao tác Phòng có máy lạnh (bản sao)'}));
    await userEvent.click(manager.getByRole('button',{name:'Xóa chế độ xem',exact:true}));
    await userEvent.click(within(canvas.getByRole('dialog',{name:'Xóa chế độ xem'})).getByRole('button',{name:'Xóa chế độ xem',exact:true}));
    await expect(manager.queryByRole('button',{name:'Thao tác Phòng có máy lạnh (bản sao)'})).not.toBeInTheDocument();
    await userEvent.click(manager.getByRole('button',{name:'Đóng cửa sổ'}));
    await expect(canvas.queryByRole('dialog',{name:'Quản lý chế độ xem'})).not.toBeInTheDocument();
    await expect(canvas.getByRole('tab',{name:'Phòng có máy lạnh'})).toBeVisible();
  }
});


export const AllFiltersDrawerInteractions=meta.story({
  tags:['!dev'],
  play:async({canvas,userEvent})=>{
    const open=()=>userEvent.click(canvas.getByRole('button',{name:'Bộ lọc',exact:true}));
    const drawer=()=>within(canvas.getByRole('dialog',{name:'Tất cả bộ lọc'}));
    await userEvent.click(canvas.getByRole('tab',{name:'Trống',exact:true}));
    await open();
    await expect(drawer().getByRole('checkbox',{name:'Trống',exact:true})).toBeChecked();
    await userEvent.click(drawer().getByRole('button',{name:'Đặt lại'}));
    await expect(drawer().getByRole('checkbox',{name:'Trống',exact:true})).not.toBeChecked();
    await userEvent.click(drawer().getByRole('button',{name:'Hủy',exact:true}));
    await expect(canvas.getByRole('tab',{name:'Trống',exact:true})).toHaveAttribute('aria-selected','true');
    await open();
    await userEvent.click(drawer().getByRole('button',{name:'Đặt lại'}));
    await userEvent.click(drawer().getByRole('checkbox',{name:'Có sự cố',exact:true}));
    await userEvent.click(drawer().getByRole('button',{name:'Áp dụng'}));
    await expect(canvas.getByRole('tab',{name:'Tất cả',exact:true})).toHaveAttribute('aria-selected','true');
    await expect(canvas.getByRole('button',{name:'Bỏ lọc Có sự cố'})).toBeVisible();
    await open();
    await expect(drawer().getByRole('checkbox',{name:'Có sự cố',exact:true})).toBeChecked();
    const amenities=drawer().getByRole('region',{name:'Tiện ích'});
    await userEvent.click(within(amenities).getByRole('button',{name:'Tiện ích',exact:true}));
    await expect(within(amenities).queryByRole('searchbox',{name:'Tìm tiện ích'})).not.toBeInTheDocument();
    await userEvent.click(within(amenities).getByRole('button',{name:'Tiện ích',exact:true}));
    await userEvent.type(within(amenities).getByRole('searchbox',{name:'Tìm tiện ích'}),'may lanh');
    await expect(within(amenities).getByRole('checkbox',{name:'Máy lạnh'})).toBeVisible();
    await userEvent.click(drawer().getByRole('button',{name:'Đặt lại'}));
    await userEvent.click(drawer().getByRole('button',{name:'Áp dụng'}));
    await expect(canvas.queryByRole('button',{name:'Bỏ lọc Có sự cố'})).not.toBeInTheDocument();
    await expect(canvas.getByRole('button',{name:'Bộ lọc',exact:true})).toHaveFocus();
  }
});
