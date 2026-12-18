import { expect } from 'storybook/test';
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { ClockIcon } from '@phosphor-icons/react/dist/csr/Clock';
import { InfoIcon } from '@phosphor-icons/react/dist/csr/Info';
import { MinusCircleIcon } from '@phosphor-icons/react/dist/csr/MinusCircle';
import { UserIcon } from '@phosphor-icons/react/dist/csr/User';
import { WarningIcon } from '@phosphor-icons/react/dist/csr/Warning';
import { XCircleIcon } from '@phosphor-icons/react/dist/csr/XCircle';
import preview from '../../../../.storybook/preview';
import { Badge } from './index';

const examples = [
  ['primary', 'Người đại diện', UserIcon],
  ['error', 'Quá hạn', XCircleIcon],
  ['info', 'Đã tiếp nhận', InfoIcon],
  ['success', 'Đã thanh toán', CheckCircleIcon],
  ['warning', 'Sắp hết hạn', WarningIcon],
  ['neutral', 'Ngừng thuê', MinusCircleIcon],
];
const appearances = ['light', 'strong', 'outline'];
const icons = { None: null, User: <UserIcon />, XCircle: <XCircleIcon />, Info: <InfoIcon />,
  CheckCircle: <CheckCircleIcon />, Warning: <WarningIcon />, MinusCircle: <MinusCircleIcon /> };

const meta = preview.meta({
  title: 'Components/Feedback/Badge',
  component: Badge,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: { description: { component: `
**Badge** hiển thị thông tin tĩnh. Bên trong khung bo tròn là biểu tượng tùy chọn ở đầu và nhãn chữ bắt buộc. Viết rõ trạng thái bằng chữ để người đọc không phải đoán theo màu.

**Cách dùng** · Truyền nhãn bằng children. Mặc định là neutral, light và sm. Truyền phần tử JSX Phosphor Regular qua leadingIcon. Biểu tượng trang trí được ẩn khỏi trình đọc màn hình. Badge không nhận focus và không có thao tác nhấn.

**Kích thước** · Badge cao tối thiểu 24px trong bảng, danh sách và thẻ. Đệm ngang 8px, đệm dọc 2px, chữ 12/18, độ đậm 500, icon 16px và khoảng cách 4px. Nhãn tự xuống dòng khi cần.

**Màu sắc** · Light dành cho trạng thái lặp lại. Strong nhấn mạnh một thông tin cần chú ý. Outline giảm diện tích nền màu trên Surface và Canvas. Kiểm tra lại tương phản nếu dùng trên nền khác.

Các ví dụ minh họa cách trình bày. Mỗi màn hình tự xác định nội dung và ý nghĩa nghiệp vụ. Dùng Button cho hành động và thông báo thay đổi động ở nơi quản lý dữ liệu.
` } },
  },
  argTypes: {
    variant: { control: 'select', options: examples.map(([variant]) => variant) },
    appearance: { control: 'inline-radio', options: appearances },
    leadingIcon: { control: 'select', options: Object.keys(icons), mapping: icons },
    children: { control: 'text' },
  },
});

const gallery = { controls: { disable: true } };
const stack = { display: 'grid', gap: 'var(--spacing-section-gap)', gridTemplateColumns: 'minmax(0,1fr)' };
const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--spacing-control-gap)' };
const divider = 'var(--border-width-default) solid var(--color-border-subtle)';
const heading = { font: 'var(--type-label-md-weight) var(--type-label-md-size)/1.5 var(--type-label-md-family)' };

function Sheet({ title, note, children }) {
  return (
    <section lang="vi" className="mx-auto max-w-5xl px-4 py-6 sm:p-8 text-gk-text-primary"
      style={{font:'var(--type-body-md-weight) var(--type-body-md-size)/1.5 var(--type-body-md-family)'}}>
      <p className="mb-2 font-semibold text-gk-accent-text">GK Rentkit · Badge</p>
      <h2 className="text-2xl font-semibold" style={{fontFamily:'var(--type-heading-2-family)'}}>{title}</h2>
      <p className="mt-1 mb-6 text-gk-text-secondary">{note}</p>
      <div style={stack}>{children}</div>
    </section>
  );
}

export const Playground = meta.story({
  args: { children: 'Ngừng thuê', variant: 'neutral', appearance: 'light', leadingIcon: 'None' },
  render: args => <div lang="vi" className="grid place-items-center p-6"><Badge {...args} /></div>,
});

function Matrix({ surface }) {
  const grid = 'grid grid-cols-1 @min-[640px]:grid-cols-4 items-center gap-3';
  return (
    <section className="@container" style={{ background: 'var(--color-bg-' + surface + ')',
      padding: 'var(--spacing-field-gap)', borderRadius: 'var(--radius-container)', border: divider }}>
      <h3 className="mb-4 font-semibold">24 px · {surface === 'surface' ? 'Surface' : 'Canvas'}</h3>
      <div className={grid + ' hidden @min-[640px]:grid text-gk-text-secondary pb-2'}>
        <span>Biến thể</span>
        {appearances.map(name => <span key={name} className="capitalize">{name}</span>)}
      </div>
      {examples.map(([variant, text, Icon]) => (
        <div className={grid + ' py-3'} key={variant} style={{ borderTop: divider }}>
          <span className="capitalize" style={heading}>{variant}</span>
          {appearances.map(appearance => (
            <div key={appearance} className="flex items-center justify-between gap-2">
              <span className="@min-[640px]:hidden capitalize text-gk-text-secondary">{appearance}</span>
              <Badge variant={variant} appearance={appearance} leadingIcon={<Icon />}>{text}</Badge>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

export const VariantsAndAppearances = meta.story({
  name: 'Variants & Appearances', parameters: gallery,
  render: () => <Sheet title="Biến thể và màu sắc" note="So sánh sáu biến thể với ba cách hiển thị trên hai nền của sản phẩm.">
    <Matrix surface="surface" />
    <Matrix surface="canvas" />
  </Sheet>,
  play: async ({ canvasElement }) => {
    const badges = canvasElement.querySelectorAll('.gk-badge');
    await expect(badges).toHaveLength(36);
    await badges[0].ownerDocument.fonts.ready;
    for (const badge of badges) {
      const css = getComputedStyle(badge);
      await expect(badge.offsetHeight).toBe(24);
      await expect(css.minHeight).toBe('24px');
      await expect(css.paddingInlineStart).toBe('8px');
      await expect(css.paddingBlockStart).toBe('2px');
      await expect(css.borderRadius).toBe('99999px');
      await expect(css.columnGap).toBe('4px');
      await expect(css.lineHeight).toBe('18px');
      await expect(badge.querySelector('svg').getBoundingClientRect().width).toBe(16);
    }
  },
});

export const SizesAndContent = meta.story({
  name: 'Content & Icons', parameters: gallery,
  render: () => <Sheet title="Nhãn và biểu tượng" note="Badge cao 24 px khi hiển thị một dòng, có hoặc không có biểu tượng.">
    <div style={{...stack,gap:'var(--spacing-control-gap)'}}>
      {appearances.map(appearance => (
        <div key={appearance} style={{...row, borderTop:divider, paddingTop:'var(--spacing-control-gap)'}}>
          <span className="capitalize text-gk-text-secondary" style={{minWidth:'5rem'}}>{appearance}</span>
          <Badge variant="success" appearance={appearance}>Đang thuê</Badge>
          <Badge variant="success" appearance={appearance} leadingIcon={<CheckCircleIcon />}>Đang thuê</Badge>
        </div>
      ))}
    </div>
  </Sheet>,
  play: async ({canvas}) => {
    const labels = canvas.getAllByText('Đang thuê');
    await expect(labels).toHaveLength(6);
    for (const [i,label] of labels.entries()) {
      const badge = label.parentElement;
      await expect(badge.tabIndex).toBe(-1);
      await expect(badge.querySelector('[aria-hidden="true"] svg') !== null).toBe(i % 2 === 1);
      await expect(badge.offsetHeight).toBe(24);
    }
  },
});

export const UsageAndEdgeCases = meta.story({
  name: 'Usage & Edge Cases', parameters: gallery,
  render: () => <Sheet title="Ngữ cảnh sử dụng" note="Ví dụ minh họa trên tổng quan, thẻ phòng và danh sách hóa đơn.">
    <div style={{...stack, gap:'var(--spacing-field-gap)', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%, 18rem), 1fr))'}}>
      <article style={{border:divider, borderRadius:'var(--radius-container)', padding:'var(--spacing-card-padding)'}}>
        <h3 className="mb-3 font-semibold">Hợp đồng sắp hết hạn</h3>
        <div style={{...row,justifyContent:'space-between'}}>
          <span>Phòng 302 · Nguyễn Thị Ánh</span>
          <Badge variant="warning" appearance="strong" leadingIcon={<ClockIcon />}>Còn 3 ngày</Badge>
        </div>
      </article>
      <article style={{border:divider, borderRadius:'var(--radius-container)', padding:'var(--spacing-card-padding)'}}>
        <h3 className="mb-3 font-semibold">Phòng 201 · Nhà trọ An Bình</h3>
        <div style={row}>
          <Badge variant="success" leadingIcon={<CheckCircleIcon />}>Đang thuê</Badge>
          <Badge variant="info" appearance="outline">Đã đăng ký tạm trú</Badge>
        </div>
      </article>
    </div>
    <table style={{width:'100%',tableLayout:'fixed',textAlign:'left',overflowWrap:'anywhere'}}>
      <caption className="text-left font-semibold mb-3">Hóa đơn tháng 12</caption>
      <thead><tr className="text-gk-text-secondary">
        <th style={heading}>Phòng</th><th style={heading}>Thanh toán</th>
      </tr></thead>
      <tbody>
        {[['101','success','Đã thanh toán'],['203','info','Đã gửi'],['302','error','Quá hạn']].map(([room,variant,text]) =>
          <tr key={room} style={{borderTop:divider}}>
            <td className="py-3">Phòng {room}</td><td><Badge variant={variant}>{text}</Badge></td>
          </tr>)}
      </tbody>
    </table>
    <section>
      <h3 className="font-semibold mb-3">Nhãn dài trong vùng hẹp</h3>
      <div style={{...row,maxWidth:'14rem'}}>
        <Badge variant="warning" leadingIcon={<WarningIcon />}>Hợp đồng sắp hết hạn trong vòng 7 ngày</Badge>
        <Badge appearance="outline">Chưa hoàn tất đăng ký tạm trú</Badge>
      </div>
    </section>
  </Sheet>,
  play: async ({canvasElement}) => {
    await expect(canvasElement.querySelector('.gk-badge:is([tabindex], [role], [aria-live])')).toBeNull();
    for (const badge of canvasElement.querySelectorAll('.gk-badge')) {
      await expect(badge.scrollWidth).toBeLessThanOrEqual(badge.clientWidth + 1);
    }
  },
});
