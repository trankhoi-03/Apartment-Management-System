import { useState } from 'react';
import { expect } from 'storybook/test';
import { BuildingsIcon } from '@phosphor-icons/react/dist/csr/Buildings';
import preview from '../../../../.storybook/preview';
import { Select } from './index';
import { Input } from '../Input';
import { Button } from '../Button';

const houses = [
  { value: 'all', label: 'Tất cả nhà trọ' },
  { value: 'nvc', label: 'Nhà trọ Nguyễn Văn Cừ' },
  { value: 'lvs', label: 'Nhà trọ Lê Văn Sỹ' },
  { value: 'ntmk', label: 'Nhà trọ Nguyễn Thị Minh Khai' },
];
const meta = preview.meta({
  title: 'Components/Forms/Select',
  component: Select,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: `
**Select** dùng để chọn một giá trị trong danh sách hữu hạn. Giữ ngôn ngữ thiết kế Input: màu semantic V2, Plus Jakarta Sans, icon Phosphor Regular, border, spacing và focus ring. Cỡ chữ 14/20 desktop, 16/24 dưới 768px; bỏ size để tự chọn MD/LG. XS dùng radius compact 6px giống Input, các size khác 8px.

- Truyền label hiển thị và options gồm value (chuỗi duy nhất, khác rỗng), label (chữ), disabled tùy chọn. Select có leadingIcon tùy chọn, caret mặc định, helperText, error và required. value + onChange nhận event HTML, hoặc defaultValue. Placeholder dùng value rỗng; disabled bỏ trường khỏi FormData. Truyền name để gửi biểu mẫu; trình duyệt thực hiện required validation.
- Dropdown dùng List row có size tương ứng Select: XS 32, SM 36, MD 40, LG 44px (tối thiểu 44px trên pointer coarse), hover neutral, selected brand nhẹ + dấu Check; option dài được xuống dòng, cuộn nếu nhiều lựa chọn. Giữ focus rõ, bàn phím, typeahead và Escape theo native select. Trình duyệt hỗ trợ customizable select hiển thị picker theo Design System; browser cũ sử dụng picker hệ thống với control đóng cùng kiểu. Không giả thao tác chọn bằng ARIA custom.
- Dashboard lọc một nhà hoặc tất cả nhà trọ, thay đổi áp dụng ngay, không có Apply hay chức năng quản lý nhà. Ví dụ chỉ dùng dữ liệu minh họa, chưa tích hợp dữ liệu sản phẩm.
- Không hỗ trợ multiple, search hoặc option JSX ở v0.1.
` } },
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['auto','xs','sm','md','lg'] },
    options: { control: 'object' },
    leadingIcon: { control: false },
    value: { control: false }, onChange: { control: false },
  },
});
const gallery = { controls: { disable: true } };
const fields = { display: 'grid', minWidth: 0, gap: 'var(--spacing-field-gap)' };
const columns = { ...fields, alignItems: 'start', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 20rem), 1fr))' };
function Sheet({ title, note, children }) {
  return <section lang="vi" className="mx-auto px-4 py-6 sm:p-8 text-gk-text-primary"
    style={{ maxWidth: 'var(--layout-container-form)', font: 'var(--type-body-md-weight) var(--type-body-md-size)/var(--type-body-md-line-height) var(--type-body-md-family)' }}>
    <h2 className="font-semibold text-2xl" style={{fontFamily:'var(--type-heading-2-family)'}}>{title}</h2>
    <p className="mt-1 mb-6 text-gk-text-secondary">{note}</p>
    {children}
  </section>;
}
export const Playground = meta.story({
  args: { label: 'Nhà đang chọn', name: 'house', options: houses, size: 'auto', fullWidth: true,
    defaultValue: 'all', placeholder: '', required: false, disabled: false, helperText: '', error: '' },
  render: args => <div lang="vi" className="mx-auto max-w-lg p-6"><Select {...args} leadingIcon={<BuildingsIcon weight="regular" />} /></div>,
});

export const SizesAndResponsive = meta.story({
  name: 'Sizes & Responsive', parameters: gallery,
  render: () => <Sheet title="Kích thước" note="Cùng chiều cao, font và padding với Input đã duyệt; mở Select để xem option cùng size.">
    <div style={fields}>
      {['xs','sm','md','lg'].map((size,i) => <div key={size} style={columns}>
        <Select label={`Select · ${size.toUpperCase()} · ${32+i*4} px`} size={size} options={houses} defaultValue="all" leadingIcon={<BuildingsIcon />} />
        <Input label={`Input · ${size.toUpperCase()} · ${32+i*4} px`} size={size} defaultValue="Nhà trọ Nguyễn Văn Cừ" leadingIcon={<BuildingsIcon />} />
      </div>)}
      <Select label="Tự động" options={houses} defaultValue="all" helperText="MD từ 768px; LG dưới 768px." />
    </div>
  </Sheet>,
  play: async ({canvas}) => {
    const selects = canvas.getAllByRole('combobox');
    const desktop = matchMedia('(min-width: 768px)').matches;
    for (const [i, select] of selects.entries()) {
      await expect(select.offsetHeight).toBe([32,36,40,44,desktop ? 40 : 44][i]);
      await expect(getComputedStyle(select).fontSize).toBe(desktop ? '14px' : '16px');
    }
  },
});

function StateGallery() { return <Sheet title="Trạng thái" note="Dùng chuột hoặc Tab để xem Hover, Focus và Expanded.">
    <div style={columns}>
      <Select label="Chưa chọn" options={houses} placeholder="Chọn nhà trọ" required />
      <Select label="Đã chọn" options={houses} defaultValue="nvc" leadingIcon={<BuildingsIcon />} />
      <Select label="Lỗi" options={houses} placeholder="Chọn nhà trọ" required error="Vui lòng chọn nhà trọ." />
      <Select label="Không khả dụng" options={houses} defaultValue="all" disabled helperText="Chưa thể thay đổi." />
      <Select label="Không có lựa chọn" options={[]} helperText="Chưa có nhà trọ để chọn." />
      <Select label="Lựa chọn bị vô hiệu hóa" options={[...houses,{value:'inactive', label:'Nhà trọ đang ngừng hoạt động', disabled:true}]} defaultValue="all" />
    </div>
  </Sheet>; }
export const States = meta.story({ parameters: gallery, render: () => <StateGallery /> });
export const StateInteractions = meta.story({
  tags: ['!dev', '!autodocs', 'test'], render: () => <StateGallery />,
  play: async ({canvas,userEvent}) => {
    const first = canvas.getByRole('combobox', {name:'Chưa chọn'});
    // Regression: placeholder, error and empty options must have exactly one
    // visible value, including the disabled-empty state.
    const usesCustomPicker = CSS.supports('appearance: base-select') && CSS.supports('selector(::picker(select))')
      && !matchMedia('(forced-colors: active)').matches;
    for (const name of ['Chưa chọn','Lỗi','Không có lựa chọn','Không khả dụng','Đã chọn']) {
      const field = canvas.getByRole('combobox', {name});
      const display = field.parentElement.querySelector('.gk-select__display');
      if (usesCustomPicker) {
        await expect(getComputedStyle(field).color).toBe('rgba(0, 0, 0, 0)');
        await expect(display).toHaveTextContent(field.selectedOptions[0].label);
        await expect(getComputedStyle(display).display).not.toBe('none');
        await expect(getComputedStyle(display).color).not.toBe('rgba(0, 0, 0, 0)');
      } else {
        await expect(getComputedStyle(display).display).toBe('none');
        await expect(getComputedStyle(field).color).not.toBe('rgba(0, 0, 0, 0)');
      }
    }
    first.focus();
    await expect(first).toHaveFocus();
    await expect(first).toBeRequired();
    await expect(first).toHaveValue('');
    await userEvent.selectOptions(first, 'nvc');
    await expect(first).toHaveValue('nvc');
    await expect(canvas.getByRole('combobox',{name:'Lỗi'})).toHaveAccessibleDescription('Vui lòng chọn nhà trọ.');
    await expect(canvas.getByRole('combobox',{name:'Lỗi'})).toBeInvalid();
    await expect(canvas.getByRole('combobox',{name:'Không khả dụng'})).toBeDisabled();
    await expect(canvas.getByRole('combobox',{name:'Không có lựa chọn'})).toBeDisabled();
    await expect(canvas.getByRole('option',{name:'Nhà trọ đang ngừng hoạt động'})).toBeDisabled();
  },
});

const longHouses = [
  ...houses, { value: 'long', label: 'Nhà trọ khu dân cư Nguyễn Văn Linh – Cơ sở 2, đường số 5, phường Tân Thuận' },
  ...Array.from({length:12}, (_,i)=>({value:`house-${i+1}`,label:`Nhà trọ cơ sở ${i+3}`})),
];
function Example() {
  const [selected,setSelected] = useState('all');
  const [result,setResult] = useState('');
  return <div style={fields}>
    <Select label="Nhà đang chọn" options={longHouses} value={selected} onChange={event=>setSelected(event.target.value)} leadingIcon={<BuildingsIcon />} />
    <div className="rounded-xl border border-gk-border-subtle bg-gk-bg-surface p-4" style={{overflowWrap:'anywhere'}}>
      <p className="text-gk-text-secondary">Phạm vi dữ liệu</p>
      <output className="font-semibold" aria-live="polite">{longHouses.find(house=>house.value===selected)?.label}</output>
    </div>
    <form style={fields} onSubmit={event=>{event.preventDefault();setResult(new FormData(event.currentTarget).get('house'));}}>
      <Select label="Nhà trọ" name="house" options={houses.slice(1)} placeholder="Chọn nhà trọ" required />
      <div className="flex flex-wrap items-center gap-3"><Button type="submit">Lưu lựa chọn</Button>
        <output>{result && 'Đã lưu: ' + houses.find(h=>h.value===result)?.label}</output></div>
    </form>
    <div style={{maxWidth:320}}>
      <Select label="Tên nhà dài" defaultValue="long" options={longHouses} helperText="Mở danh sách để đọc tên đầy đủ." />
    </div>
  </div>;
}
function UsageGallery() { return <Sheet title="Lọc dữ liệu và nội dung dài" note="Dữ liệu minh họa. Lựa chọn cập nhật ngay, không cần nút Áp dụng.">
    <Example />
  </Sheet>; }
export const UsageAndEdgeCases = meta.story({ name: 'Usage & Edge Cases', parameters: gallery, render: () => <UsageGallery /> });
export const UsageInteractions = meta.story({
  tags: ['!dev', '!autodocs', 'test'], render: () => <UsageGallery />,
  play: async ({canvas,userEvent}) => {
    const filter = canvas.getByRole('combobox',{name:'Nhà đang chọn'});
    await userEvent.selectOptions(filter,'long');
    await expect(canvas.getAllByRole('status')[0]).toHaveTextContent('Nhà trọ khu dân cư Nguyễn Văn Linh');
    const field = canvas.getByRole('combobox',{name:'Nhà trọ',exact:true});
    await expect(field.form.checkValidity()).toBe(false);
    await userEvent.selectOptions(field,'lvs');
    await expect(field.form.checkValidity()).toBe(true);
    await userEvent.click(canvas.getByRole('button',{name:'Lưu lựa chọn'}));
    await expect(canvas.getAllByRole('status')[1]).toHaveTextContent('Đã lưu: Nhà trọ Lê Văn Sỹ');
    const long = canvas.getByRole('combobox',{name:'Tên nhà dài'});
    await expect(long.getBoundingClientRect().width).toBeLessThanOrEqual(320);
  },
});
