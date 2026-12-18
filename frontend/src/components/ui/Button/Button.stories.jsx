import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { expect, fn } from 'storybook/test';
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus';
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { TrashIcon } from '@phosphor-icons/react/dist/csr/Trash';
import { ArrowRightIcon } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import preview from '../../../../.storybook/preview';
import { Button } from './index';

const rows = [
  ['primary', 'Primary', 'Thêm phòng', PlusIcon],
  ['outline-brand', 'Outline-brand', 'Chỉnh sửa', PencilSimpleIcon],
  ['outline-neutral', 'Outline-neutral', 'Hủy', null],
  ['danger', 'Danger', 'Xóa phòng', TrashIcon],
  ['outline-danger', 'Outline-danger', 'Xóa phòng', TrashIcon],
];
const sizes = ['xs', 'sm', 'md', 'lg'];
const icons = { None: null, Plus: <PlusIcon />, Check: <CheckIcon />, Pencil: <PencilSimpleIcon />,
  Trash: <TrashIcon />, Arrow: <ArrowRightIcon />, Caret: <CaretDownIcon /> };
const iconControl = { control: 'select', options: Object.keys(icons), mapping: icons };

const meta = preview.meta({
  title: 'Components/Actions/Button',
  component: Button,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: `
Dùng **Primary** cho hành động chính, **Outline-brand** cho thao tác phụ và **Outline-neutral** để hủy. Chỉ dùng **Danger** và **Outline-danger** khi thao tác có tính phá hủy.

Mặc định \`primary\`, \`md\`, \`type="button"\`. Truyền thuộc tính HTML, sự kiện và ref như với button gốc. Dùng \`type="submit"\` để gửi biểu mẫu. Với icon, truyền phần tử JSX Phosphor Regular. Nút chỉ có icon cần tên qua aria-label, aria-labelledby hoặc nhãn chữ kèm icon. Nút vuông ưu tiên kích thước gốc hơn fullWidth.

XS, SM, MD, LG cao tối thiểu 32, 36, 40, 44 px. Chọn LG cho màn hình cảm ứng. Tab để xem viền focus, giữ Space hoặc chuột để xem trạng thái nhấn. Khi xử lý, đặt loading ngay khi nhận thao tác. Nút tạm khóa và giữ nhãn cho trình đọc màn hình. Thông báo kết quả qua vùng trạng thái của biểu mẫu.

**Chờ duyệt** · XS dùng góc 8 px theo brief. Padding dọc tính từ chiều cao, dòng chữ và viền. Chữ dùng mức 600. Outline-danger khi nhấn giữ nền danger-subtle và đậm viền.

**Đang xử lý** · Với nút chỉ chữ có tác vụ bất đồng bộ, dùng \`<Button reserveLoadingSpace loading={saving}>Lưu</Button>\` ngay từ lần render đầu. Khi chờ, nhãn nằm giữa. Khi tải, spinner và nhãn dùng chung chiều rộng đã dành sẵn. Nếu bỏ qua thuộc tính này, nút chữ giữ kích thước gọn và có thể rộng thêm khi tải.

Nút có icon tự thay icon đầu hoặc cuối bằng spinner. Nút chỉ có icon giữ tên truy cập. Khi giảm chuyển động, spinner đứng yên. Dùng vùng trạng thái của biểu mẫu để thông báo tiến độ và chặn gửi lặp trong onSubmit, kể cả khi gửi từ ô nhập liệu.
` } },
  },
  argTypes: {
    variant: { control: 'select', options: rows.map(row => row[0]) },
    size: { control: 'inline-radio', options: sizes },
    children: { control: 'text' },
    leadingIcon: iconControl, trailingIcon: iconControl,
    iconOnly: { control: 'boolean' }, fullWidth: { control: 'boolean' },
    reserveLoadingSpace: { control: 'boolean', description: 'Dành chỗ cho spinner ở nút chỉ chữ từ trước khi tải.' },
    disabled: { control: 'boolean' }, loading: { control: 'boolean' },
    type: { control: 'select', options: ['button', 'submit', 'reset'] },
    onClick: { control: false },
  },
});

export const Playground = meta.story({
  args: { variant: 'primary', size: 'md', children: 'Thêm phòng', leadingIcon: 'Plus',
    trailingIcon: 'None', iconOnly: false, fullWidth: false, disabled: false, loading: false, reserveLoadingSpace: false,
    type: 'button', onClick: fn() },
  render: ({ children, leadingIcon, trailingIcon, iconOnly, ...args }) => (
    <div className="grid place-items-center p-6">
      <Button {...args} leadingIcon={leadingIcon}
        trailingIcon={trailingIcon} iconOnly={iconOnly}>
        {children}
      </Button>
    </div>
  ),
  play: async ({ args, canvas, userEvent }) => {
    const button = canvas.queryByRole('button');
    if (!button && !args.children?.trim()) return;
    await expect(button).toBeVisible();
    if (args.disabled || args.loading) {
      if (args.disabled) await expect(button).toBeDisabled();
      else await expect(button).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(button);
      await expect(args.onClick).not.toHaveBeenCalled();
    } else {
      await userEvent.click(button);
      await expect(args.onClick).toHaveBeenCalled();
    }
  },
});

function Sheet({ title, subtitle, children }) {
  return (
    <section lang="vi" className="@container mx-auto max-w-6xl px-4 py-6 sm:p-8 text-gk-text-primary"
      style={{ fontFamily: 'var(--type-body-md-family)', fontSize: 'var(--type-body-md-size)' }}>
      <p className="mb-2 text-gk-accent-text font-semibold">GK Rentkit · Button</p>
      <h2 style={{ fontFamily: 'var(--type-heading-2-family)', fontSize: 'var(--type-heading-2-size)' }}
        className="font-semibold">{title}</h2>
      <p className="mt-1 mb-6 text-gk-text-secondary">{subtitle}</p>
      {children}
    </section>
  );
}

const matrix = 'grid-cols-1 @min-[340px]:grid-cols-2 gap-x-2 gap-y-4 items-center @min-[840px]:grid-cols-5';
function Matrix({ states = false }) {
  const columns = states ? ['Tương tác', 'Vô hiệu hóa', 'Đang xử lý', 'Chỉ biểu tượng'] : sizes.map(s => s.toUpperCase());
  return (
    <div className="divide-y divide-gk-border-subtle">
      <div className={matrix + ' hidden @min-[840px]:grid pb-3 text-gk-text-secondary text-center'}>
        <span className="text-left">Biến thể</span>
        {columns.map((col, i) => <span key={col}>{col}{!states && ' · ' + [32,36,40,44][i] + ' px'}</span>)}
      </div>
      {rows.map(([variant, name, label, Icon]) => (
        <div key={variant} className={matrix + ' grid py-5'} role="group" aria-label={name}>
          <strong className="@min-[340px]:col-span-2 @min-[840px]:col-span-1 font-semibold">{name}</strong>
          {columns.map((col, i) => {
            const square = states && i === 3;
            return (
              <div key={col} className="min-w-0 flex items-center justify-between gap-2 @min-[340px]:flex-col @min-[340px]:justify-center">
                <span className="@min-[840px]:hidden text-xs text-gk-text-secondary">{col}</span>
                <Button variant={variant} size={states ? 'md' : sizes[i]} iconOnly={square}
                  leadingIcon={Icon ? <Icon /> : square ? <ArrowRightIcon /> : null}
                  reserveLoadingSpace={states && !Icon && !square} disabled={states && i === 1} loading={states && i === 2}>
                  {square && !Icon ? 'Tiếp tục' : label}
                </Button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const gallery = { controls: { disable: true } };
export const VariantsAndSizes = meta.story({
  name: 'Variants & Sizes', parameters: gallery,
  render: () => (
    <Sheet title="Biến thể và kích thước" subtitle="So sánh năm biến thể ở bốn kích thước. Nhãn dài có thể làm nút cao hơn.">
      <Matrix />
    </Sheet>
  ),
});

function Row({ title, children }) {
  return (
    <div className="border-t border-gk-border-subtle py-5 grid gap-4 @min-[680px]:grid-cols-[1fr_3fr]">
      <h3 className="font-semibold">{title}</h3>
      <div className="min-w-0 flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export const ContentAndWidth = meta.story({
  name: 'Content & Width', parameters: gallery,
  render: () => (
    <Sheet title="Nội dung và chiều rộng" subtitle="Dùng nhãn rõ nghĩa. Chỉ bỏ nhãn khi biểu tượng đã quen thuộc.">
      <Row title="Chỉ chữ"><Button>Lưu thay đổi</Button><Button variant="outline-neutral">Hủy</Button></Row>
      <Row title="Kèm biểu tượng">
        <Button leadingIcon={<PlusIcon />}>Thêm phòng</Button>
        <Button variant="outline-brand" trailingIcon={<ArrowRightIcon />}>Tiếp tục</Button>
        <Button variant="outline-neutral" leadingIcon={<PencilSimpleIcon />} trailingIcon={<CaretDownIcon />}>Chỉnh sửa</Button>
      </Row>
      <Row title="Nút vuông">
        {sizes.map(size => <Button key={size} size={size} iconOnly variant="outline-brand" aria-label="Chỉnh sửa"><PencilSimpleIcon /></Button>)}
      </Row>
      <Row title="Toàn chiều rộng"><Button fullWidth size="lg" leadingIcon={<CheckIcon />}>Lưu thay đổi</Button></Row>
    </Sheet>
  ),
  play: async ({ canvasElement }) => {
    // Isolate intentionally invalid examples from the visible gallery.
    const host = canvasElement.ownerDocument.createElement('div');
    const root = createRoot(host);
    try {
      flushSync(() => root.render(<>
        <Button variant="outline-unknown" size="xxl">Hủy</Button>
        <Button iconOnly>Thêm phòng</Button>
        <Button iconOnly aria-label="Chỉnh sửa" />
        <Button iconOnly><PlusIcon /></Button>
        <Button leadingIcon={<PlusIcon />} />
        <Button><PlusIcon /></Button>
      </>));
      await expect(host.childElementCount).toBe(2);
      await expect(host.firstElementChild.dataset.variant).toBe('primary');
      await expect(host.firstElementChild.dataset.size).toBe('md');
      await expect(host.lastElementChild.dataset.square).toBeUndefined();
    } finally {
      root.unmount();
    }
  },
});

export const States = meta.story({
  parameters: gallery,
  render: () => (
    <Sheet title="Trạng thái" subtitle="Di chuột, giữ chuột hoặc dùng Tab rồi giữ phím cách trên nút đầu mỗi hàng.">
      <Matrix states />
      <Row title="Chỉ chữ · thông thường">
        <Button>Lưu</Button><Button variant="outline-neutral">Hủy</Button>
      </Row>
      <Row title="Chỉ chữ · có tác vụ bất đồng bộ">
        <Button reserveLoadingSpace>Lưu</Button>
        <Button reserveLoadingSpace loading>Lưu</Button>
        <Button reserveLoadingSpace>Lưu thay đổi</Button>
        <Button reserveLoadingSpace loading>Lưu thay đổi</Button>
      </Row>
      <Row title="Có sẵn vị trí cho icon">
        <Button leadingIcon={<CheckIcon />}>Lưu thay đổi</Button>
        <Button leadingIcon={<CheckIcon />} loading>Lưu thay đổi</Button>
        <Button trailingIcon={<ArrowRightIcon />} loading variant="outline-brand">Tiếp tục</Button>
        <Button iconOnly loading aria-label="Thêm phòng"><PlusIcon /></Button>
      </Row>
      <Row title="Toàn chiều rộng · nhãn dài">
        {[false, true].map(busy => (
          <Button key={String(busy)} fullWidth reserveLoadingSpace loading={busy}>
            Thêm phòng và tạo hợp đồng thuê cho khách mới
          </Button>
        ))}
      </Row>
    </Sheet>
  ),
  play: async ({ canvas }) => {
    const [plain, busy, leading, spinning] = canvas.getAllByRole('button', { name: 'Lưu thay đổi' });
    const [ordinary, short, saving] = canvas.getAllByRole('button', { name: 'Lưu' });
    const long = canvas.getAllByRole('button', { name: /Thêm phòng và tạo/ });
    await plain.ownerDocument.fonts.ready;
    const slot = parseFloat(getComputedStyle(short).getPropertyValue('--btn-icon'))
      + parseFloat(getComputedStyle(short.querySelector('.gk-button__content')).columnGap);
    await expect(short.offsetWidth - ordinary.offsetWidth).toBe(slot);
    for (const [idle, active] of [[plain, busy], [short, saving], [leading, spinning], long]) {
      const centerTarget = idle === leading ? '.gk-button__content' : '.gk-button__label';
      const content = idle.querySelector(centerTarget).getBoundingClientRect();
      const box = idle.getBoundingClientRect();
      await expect(Math.abs(content.x + content.width / 2 - box.x - box.width / 2)).toBeLessThan(1);
      await expect(active.querySelectorAll('.gk-button__spinner')).toHaveLength(1);
      await expect(active).toHaveAccessibleName(idle.textContent);
      await expect(active.offsetWidth).toBe(idle.offsetWidth);
      await expect(active.offsetHeight).toBe(idle.offsetHeight);
      await expect(active.querySelector('.gk-button__label')).toBeVisible();
      await expect(active).toHaveAttribute('aria-busy', 'true');
    }
    await expect(busy.querySelector('.gk-button__spinner')).toBeVisible();
    const spinner = spinning.querySelector('.gk-button__spinner');
    await expect(spinner).toBeVisible();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      await expect(getComputedStyle(spinner).animationName).toBe('none');
    }
  },
});

function SaveExample() {
  const [saving, setSaving] = useState(false);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!saving) return;
    const timer = setTimeout(() => setSaving(false), 1600);
    return () => clearTimeout(timer);
  }, [saving]);
  return (
    <form className="flex flex-wrap gap-3 items-center" onSubmit={event => {
      event.preventDefault();
      if (!saving) {
        setSaving(true);
        setCount(n => n + 1);
      }
    }}>
      <label className="flex items-center gap-2">Phòng
        <input defaultValue="302" className="w-20 rounded border px-2 py-1" />
      </label>
      <Button variant="outline-neutral" disabled={saving} onClick={() => setCount(0)}>Hủy</Button>
      <Button type="submit" leadingIcon={<CheckIcon />} loading={saving}>Lưu thay đổi</Button>
      <output>{saving ? 'Đang lưu…' : count ? `Đã lưu · ${count}` : 'Chưa lưu'}</output>
    </form>
  );
}

export const UsageAndEdgeCases = meta.story({
  name: 'Usage & Edge Cases', parameters: gallery,
  render: () => (
    <Sheet title="Tình huống sử dụng" subtitle="Thử gửi biểu mẫu nhiều lần khi đang lưu. Dữ liệu chỉ tồn tại trong ví dụ này.">
      <Row title="Biểu mẫu"><SaveExample /></Row>
      <Row title="Nội dung dài">
        <div className="max-w-full" style={{ width: 'var(--layout-drawer-max-width)' }}>
          <Button fullWidth leadingIcon={<PlusIcon />} trailingIcon={<ArrowRightIcon />}>Thêm phòng và tạo hợp đồng thuê cho khách mới</Button>
        </div>
      </Row>
      <Row title="Xóa phòng 302"><Button variant="outline-neutral">Hủy</Button><Button variant="danger" leadingIcon={<TrashIcon />}>Xóa phòng</Button></Row>
    </Sheet>
  ),
  play: async ({ canvas, userEvent }) => {
    const save = canvas.getByRole('button', { name: 'Lưu thay đổi' });
    await save.ownerDocument.fonts.load(getComputedStyle(save).font, save.textContent);
    await save.ownerDocument.fonts.ready;
    const long = canvas.getByRole('button', { name: /Thêm phòng và tạo/ });
    const original = long.style.cssText;
    try {
      long.style.width = '240px';
      long.style.fontSize = 'calc(var(--btn-size) * 2)';
      await expect(getComputedStyle(long).lineHeight).toBe('40px');
      await expect(long.scrollWidth).toBeLessThanOrEqual(long.clientWidth);
      await expect(long.offsetHeight).toBeGreaterThan(80);
    } finally {
      long.style.cssText = original;
    }
    const input = canvas.getByRole('textbox');
    const width = save.offsetWidth;
    save.focus();
    await userEvent.keyboard('{Enter}');
    await expect(save).toHaveFocus();
    await expect(save).toHaveAttribute('aria-disabled', 'true');
    await expect(save).toHaveAccessibleName('Lưu thay đổi');
    await expect(save.offsetWidth).toBe(width);
    await expect(canvas.getByRole('status')).toHaveTextContent('Đang lưu');
    await userEvent.keyboard('{Enter} ');
    await userEvent.click(save);
    save.form.requestSubmit();
    await expect(await canvas.findByText('Đã lưu · 1', {}, { timeout: 4000 })).toBeVisible();
    await expect(save).toHaveFocus();
    await userEvent.click(input);
    await userEvent.keyboard('{Enter}{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent('Đang lưu');
    await expect(await canvas.findByText('Đã lưu · 2', {}, { timeout: 4000 })).toBeVisible();
    await expect(input).toHaveFocus();
    await userEvent.click(canvas.getAllByRole('button', { name: 'Hủy' })[0]);
    await expect(canvas.getByRole('status')).toHaveTextContent('Chưa lưu');
  },
});
