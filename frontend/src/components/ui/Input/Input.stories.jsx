import { useRef, useState } from 'react';
import { expect } from 'storybook/test';
import { UserIcon } from '@phosphor-icons/react/dist/csr/User';
import { HouseIcon } from '@phosphor-icons/react/dist/csr/House';
import { EnvelopeIcon } from '@phosphor-icons/react/dist/csr/Envelope';
import { PhoneIcon } from '@phosphor-icons/react/dist/csr/Phone';
import { MagnifyingGlassIcon } from '@phosphor-icons/react/dist/csr/MagnifyingGlass';
import { EyeIcon } from '@phosphor-icons/react/dist/csr/Eye';
import { EyeSlashIcon } from '@phosphor-icons/react/dist/csr/EyeSlash';
import { XIcon } from '@phosphor-icons/react/dist/csr/X';
import { LockIcon } from '@phosphor-icons/react/dist/csr/Lock';
import { HashIcon } from '@phosphor-icons/react/dist/csr/Hash';
import preview from '../../../../.storybook/preview';
import { Button } from '../Button';
import { Input } from './index';

const meta = preview.meta({
  title: 'Components/Forms/Input',
  component: Input,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: `
Dùng **Input** cho dữ liệu một dòng. Luôn truyền label dạng chữ. Placeholder chỉ gợi ý định dạng. Truyền id nếu cần liên kết bên ngoài. Mặc định trường tự tạo ID và chiếm toàn chiều rộng.

Bỏ size để dùng LG dưới 768px và MD từ 768px. Chọn xs, sm, md hoặc lg để cố định chiều cao tối thiểu. Cỡ chữ vẫn theo màn hình. LG dùng padding ngang 16px theo Foundation.

Dùng value cùng onChange hoặc defaultValue. Ref trỏ tới input gốc. Truyền name, autoComplete, inputMode, required và thuộc tính HTML trực tiếp. Dùng readOnly khi cần sao chép và gửi giá trị. Disabled loại trường khỏi dữ liệu gửi.

Truyền helperText và error dạng chữ. Biểu mẫu quyết định thời điểm báo lỗi và đưa focus đến trường lỗi. Dùng prefix, suffix dạng chữ cho đơn vị. Định dạng tiền và kiểm tra dữ liệu thuộc về ứng dụng.

leadingIcon và trailingIcon nhận JSX Phosphor trang trí. trailingAction gồm label, icon và onClick, ưu tiên hơn trailingIcon và luôn dùng button thường. Dùng hành động có tên rõ ràng, ví dụ “Hiện mật khẩu”.
` } },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['auto','xs','sm','md','lg'] },
    type: { control: 'select', options: ['text','email','tel','password','search','number','url'] },
    leadingIcon: {control:false}, trailingIcon: {control:false}, trailingAction: {control:false},
  },
});

const gallery = { controls: { disable: true } };
const fields = { display: 'grid', minWidth: 0, gap: 'var(--spacing-field-gap)' };
const columns = { ...fields, alignItems: 'start',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 20rem), 1fr))' };
function Sheet({ title, note, children }) {
  return <section lang="vi" className="@container mx-auto px-4 py-6 sm:p-8 text-gk-text-primary"
    style={{ maxWidth: 'var(--layout-container-form)', font: 'var(--type-body-md-weight) var(--type-body-md-size)/var(--type-body-md-line-height) var(--type-body-md-family)' }}>
    <p className="font-semibold text-gk-accent-text mb-2">GK Rentkit · Input</p>
    <h2 className="font-semibold text-2xl" style={{fontFamily:'var(--type-heading-2-family)'}}>{title}</h2>
    <p className="mt-1 mb-6 text-gk-text-secondary">{note}</p>
    {children}
  </section>;
}

export const Playground = meta.story({
  args: { label: 'Tên khách thuê', name: 'tenant', type: 'text', size: 'auto', fullWidth: true,
    placeholder: 'Nguyễn Thị Ánh', required: true, disabled: false, readOnly: false,
    helperText: 'Ghi họ tên như trên giấy tờ tùy thân.', error: '', prefix: '', suffix: '' },
  render: args => <div className="mx-auto max-w-lg p-6"><Input {...args} leadingIcon={<UserIcon />} /></div>,
});

export const SizesAndResponsive = meta.story({
  name: 'Sizes & Responsive', parameters: gallery,
  render: () => <Sheet title="Kích thước" note="Cỡ chữ theo màn hình. Chiều cao có thể tăng khi phóng to chữ.">
    <div style={fields}>
      {['xs','sm','md','lg'].map((size,i) =>
        <Input key={size} label={`Tên phòng · ${size.toUpperCase()} · ${32+i*4} px`} size={size}
          defaultValue="Phòng 302 · Tầng 3" leadingIcon={<HouseIcon />} />)}
      <Input label="Tên phòng · Tự động" placeholder="Nhập tên phòng" leadingIcon={<HouseIcon />}
        helperText="LG trên màn hình nhỏ, MD từ 768px." />
    </div>
  </Sheet>,
  play: async ({canvas}) => {
    const inputs = canvas.getAllByRole('textbox');
    await expect(getComputedStyle(inputs[0].closest('.gk-input').parentElement).rowGap).toBe('16px');
    const desktop = matchMedia('(min-width: 768px)').matches;
    for (const [i, input] of inputs.entries()) {
      await expect(input.parentElement.offsetHeight).toBe([32,36,40,44,desktop ? 40 : 44][i]);
      await expect(getComputedStyle(input).fontSize).toBe(desktop ? '14px' : '16px');
    }
  },
});

function Actions() {
  const [query,setQuery] = useState('Phòng 302');
  const [visible,setVisible] = useState(false);
  const search = useRef(null);
  return <>
    <Input label="Tìm phòng, khách thuê" ref={search} type="search" placeholder="Nhập tên hoặc mã phòng"
      value={query} onChange={event => setQuery(event.target.value)} leadingIcon={<MagnifyingGlassIcon />}
      trailingAction={query ? {label:'Xóa tìm kiếm',icon:<XIcon />,onClick:()=>{setQuery(''); search.current.focus();}} : null} />
    <Input label="Mật khẩu" autoComplete="current-password" type={visible ? 'text' : 'password'}
      leadingIcon={<LockIcon />} placeholder="Nhập mật khẩu"
      trailingAction={{label:visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu', icon:visible ? <EyeSlashIcon /> : <EyeIcon />,
        onClick:()=>setVisible(!visible)}} />
  </>;
}

export const ContentAndConfigurations = meta.story({
  name: 'Content & Configurations', parameters: gallery,
  render: () => <Sheet title="Nội dung và cấu hình" note="Thử xóa tìm kiếm hoặc bật hiển thị mật khẩu.">
    <div style={columns}>
      <Input label="Tên khách thuê" defaultValue="Nguyễn Thị Ánh" autoComplete="name" leadingIcon={<UserIcon />} />
      <Input label="Tên phòng" placeholder="Phòng 302" trailingIcon={<HouseIcon />} />
      <Input label="Số điện thoại" type="tel" prefix="+84" autoComplete="tel-national" placeholder="912 345 678" />
      <Input label="Email" type="email" autoComplete="email" leadingIcon={<EnvelopeIcon />} placeholder="anh@example.com" />
      <Input label="Tiền thuê hàng tháng" inputMode="numeric" defaultValue="4500000" suffix="₫" />
      <Input label="Số người ở" type="number" min={1} defaultValue="2" suffix="người" />
      <Actions />
    </div>
  </Sheet>,
  play: async ({canvas,userEvent}) => {
    const search = canvas.getByRole('searchbox');
    for (const button of canvas.getAllByRole('button')) {
      await expect(button).toHaveAttribute('type','button');
    }
    await userEvent.click(canvas.getByRole('button',{name:'Xóa tìm kiếm'}));
    await expect(search).toHaveFocus();
    await expect(search).toHaveValue('');
    await userEvent.type(search,'Phòng 302');
    await expect(search).toHaveValue('Phòng 302');
    const password = canvas.getByLabelText('Mật khẩu');
    await userEvent.click(canvas.getByRole('button',{name:'Hiện mật khẩu'}));
    await expect(password).toHaveAttribute('type','text');
    await userEvent.click(canvas.getByRole('button',{name:'Ẩn mật khẩu'}));
    await expect(password).toHaveAttribute('type','password');
  },
});

export const States = meta.story({
  parameters: gallery,
  render: () => <Sheet title="Trạng thái" note="Di chuột hoặc dùng Tab để kiểm tra từng trường. Trường chỉ đọc vẫn cho phép sao chép.">
    <div style={columns}>
      <Input label="Tên phòng" placeholder="Nhập tên phòng" required helperText="Tên hiển thị trên danh sách phòng." />
      <Input label="Tên khách thuê" defaultValue="Nguyễn Thị Ánh" leadingIcon={<UserIcon />} />
      <Input label="Email" type="email" defaultValue="anh@" error="Nhập địa chỉ email đầy đủ." />
      <Input label="Số điện thoại" type="tel" required leadingIcon={<PhoneIcon />} defaultValue="0912"
        error="Số điện thoại chưa đủ 10 chữ số." />
      <Input label="Mã hợp đồng" defaultValue="HĐ-2026-0032" readOnly leadingIcon={<HashIcon />} helperText="Chỉ đọc" />
      <Input label="Tiền thuê hàng tháng" disabled defaultValue="4500000" suffix="₫" helperText="Chưa thể chỉnh sửa" />
    </div>
  </Sheet>,
  play: async ({canvas,userEvent}) => {
    const tel = canvas.getByRole('textbox',{name:/Số điện thoại/});
    await userEvent.click(canvas.getByText('Số điện thoại'));
    await expect(tel).toHaveFocus();
    await expect(tel).toHaveAccessibleDescription('Số điện thoại chưa đủ 10 chữ số.');
    await expect(tel).toBeInvalid();
    const ring = getComputedStyle(tel.parentElement);
    await expect(ring.outlineWidth).toBe('2px');
    await expect(ring.outlineOffset).toBe('2px');
    await userEvent.tab();
    await expect(canvas.getByLabelText('Mã hợp đồng')).toHaveFocus();
    await expect(canvas.getByLabelText('Tiền thuê hàng tháng')).toBeDisabled();
    tel.focus();
  },
});

function ExampleForm() {
  const [result,setResult] = useState('');
  return <form style={fields} onSubmit={event=>{
    event.preventDefault();
    setResult(new FormData(event.currentTarget).get('room'));
  }}>
    <Input label="Tên phòng" name="room" required placeholder="Ví dụ: Phòng 302" />
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit">Lưu thay đổi</Button>
      <output style={{overflowWrap: 'anywhere'}}>{result && 'Đã lưu ' + result}</output>
    </div>
  </form>;
}
export const UsageAndEdgeCases = meta.story({
  name:'Usage & Edge Cases', parameters:gallery,
  render: () => <Sheet title="Biểu mẫu và nội dung dài" note="Dữ liệu thử nghiệm chỉ tồn tại trong ví dụ này.">
    <ExampleForm />
    <div style={{ ...fields, maxWidth: '320px', marginTop: 'var(--spacing-section-gap)' }}>
      <Input label="Mã hợp đồng thuê phòng dành cho khách thuê dài hạn" prefix="HĐ" suffix="2026"
        defaultValue="GK-RENTKIT-2026-NGUYỄN-THỊ-ÁNH-PHÒNG-302" error="Mã hợp đồng đã tồn tại. Kiểm tra lại mã và chi nhánh trước khi lưu." />
      <Input label="Diện tích" fullWidth={false} inputMode="decimal" suffix="m²" defaultValue="32" />
    </div>
  </Sheet>,
  play: async ({canvas,userEvent}) => {
    const longValue = canvas.getByRole('textbox', {name: /Mã hợp đồng thuê phòng/});
    const control = longValue.parentElement;
    await expect(getComputedStyle(control).flexWrap).toBe('nowrap');
    await expect(control.scrollWidth).toBeLessThanOrEqual(control.clientWidth + 1);
    await expect(longValue).toHaveValue('GK-RENTKIT-2026-NGUYỄN-THỊ-ÁNH-PHÒNG-302');
    const room = canvas.getByRole('textbox',{name:/Tên phòng/});
    await expect(room).toBeRequired();
    await expect(room.form.checkValidity()).toBe(false);
    await userEvent.click(canvas.getByRole('button'));
    await expect(room).toHaveFocus();
    await userEvent.type(room,'Phòng 302{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent('Đã lưu Phòng 302');
  },
});
