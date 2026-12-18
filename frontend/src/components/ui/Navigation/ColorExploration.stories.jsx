import { useState } from 'react';
import { SquaresFourIcon, BuildingsIcon, UsersIcon, ReceiptIcon, WarningIcon, UserIcon, ArrowsLeftRightIcon, ChartBarIcon } from '@phosphor-icons/react';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Navigation, MobileNavigation, ResponsiveNavigation, navigationAppearances } from './index';

const meta = preview.meta({
  title: 'Components/Navigation',
  id: 'components-navigation-color-exploration', // Keep existing Compare review links.
  component: Navigation,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    controls: { disable: true },
    docs: { description: { component: `
## Cách sử dụng

Navigation là điều hướng cấp chính của ứng dụng. Chọn mục tương ứng trang hiện tại bằng **activeId**. White là baseline tạm thời. Chỉ đổi **appearance** (white, brand, dark, light) khi thay đổi màu; không thay đổi logic hay cấu trúc.

### Cấu tạo và quy chuẩn

- **Header (Responsive)**: logo, tên sản phẩm, SidebarSimple và divider. Compare/States giữ mẫu độc lập để so sánh màu và trạng thái.
- **Body**: icon Phosphor 20px Regular ở mọi trạng thái, không Fill. Opacity icon 60% ở Expanded và 100% ở Collapsed. Text Plus Jakarta Sans 14/20px, weight 500 mặc định, 600 khi active. Label đầy đủ ở Expanded, tooltip khi rê chuột hoặc focus ở Collapsed.
- **Active**: trang hiện tại (không phải trạng thái nhấn); viền, nền inset theo palette V2 và indicator 3×24px. Overlay mặc định 30%. Hover có viền nhẹ và icon lớn lên 10% chỉ ở mục chưa active; active giữ nguyên kích thước. Shadow khi hover toàn sidebar; chuyển indicator 180ms. Tôn trọng reduced motion.
- **Footer**: avatar tròn, thông tin tài khoản, menu Cài đặt và Đăng xuất; viền nhẹ lúc hover/mở, không có divider ngăn với body. Chỉ body cuộn khi chiều cao hạn chế.

### Responsive

| Viewport | Mặc định |
| --- | --- |
| ≥ 1280px | Expanded 240px |
| 768–1279px | Collapsed 64px; logo là vùng bấm, hover/focus hiện SidebarSimple |
| Dưới 768px | App Header 56px (SidebarSimple + GK Rentkit), drawer trái 240px |

Desktop/tablet cho phép tự đổi trạng thái thu gọn, heading và content cùng lề. Expanded dùng SidebarSimple trong header (khung 36px); Collapsed hiển thị logo, hover/focus đổi sang SidebarSimple với fade 150ms; thiết bị cảm ứng hiển thị control trực tiếp, vùng bấm 44px. Mobile có App Header với SidebarSimple đứng cạnh tên sản phẩm, không lặp tên trang. Drawer cố định 240px, header 72px, logo, divider, body và footer đồng nhất với Expanded; nút X và SidebarSimple có khung hover 36px trong vùng bấm 44px. Drawer modal tự đóng khi chọn trang, bấm nền ngoài, nút đóng hoặc Escape; focus trở về nút mở. Chọn **Responsive** (White baseline) và đổi Viewport size để kiểm tra. Appearance độc lập với hành vi; phần responsive nhúng trong Compare cũng dùng shell này.

### API và accessibility

- \`items\`: danh sách đối tượng \`{ id, label, Icon, href? }\`; ID duy nhất, label có nghĩa, Icon Phosphor Regular. Khi có href, mục là link; nếu không, dùng button trong prototype.
- \`activeId\`, \`onSelect(id)\`: trang hiện tại và sự kiện chọn. Truyền activeId từ routing thực khi tích hợp; current-page dùng aria-current="page".
- \`collapsed\`, \`onToggle()\`: điều khiển trạng thái desktop. Dùng **ResponsiveNavigation** cho shell responsive và cung cấp nội dung trang qua children.
- \`account\`: thông tin name, organization (footer hiển thị khi truyền account). \`onSettings()\`, \`onSignOut()\`: callback do ứng dụng cung cấp; các story chỉ minh họa, không đăng xuất thật.
- \`brand\`, \`label\`: tên sản phẩm và tên vùng điều hướng. \`activeOpacity\`: mặc định 30%; slider Compare chỉ phục vụ thử nghiệm, cần kiểm tra contrast nếu đổi.
- Dùng Tab để điều hướng, có focus-visible và tên truy cập cho nút icon. Native dialog quản lý focus trong drawer.

**Trạng thái:** White tạm thời, giữ 4 appearance cho team review. Chưa kết nối routing, phân quyền và xác thực production.
` } },
  },
});

const items = [
  { id: 'overview', label: 'Tổng quan vận hành', Icon: SquaresFourIcon },
  { id: 'rooms', label: 'Phòng và Hợp đồng', Icon: BuildingsIcon },
  { id: 'tenants', label: 'Khách thuê', Icon: UsersIcon },
  { id: 'invoices', label: 'Hóa đơn', Icon: ReceiptIcon },
  { id: 'issues', label: 'Sự cố', Icon: WarningIcon },
  { id: 'staff', label: 'Nhân viên', Icon: UserIcon },
  { id: 'transactions', label: 'Giao dịch', Icon: ArrowsLeftRightIcon },
  { id: 'analytics', label: 'Phân tích tài chính', Icon: ChartBarIcon },
];
const account = { name: 'Quản lý', organization: 'GK Rentkit' };
const demoStyle = { padding: 24, background: 'var(--color-bg-canvas)', minHeight: '100vh',
  fontFamily: 'var(--type-body-md-family)', color: 'var(--color-text-primary)' };
const examplesStyle = { display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' };
const headingStyle = { fontSize: 14, fontWeight: 600, marginBottom: 8 };

function Example({ initialCollapsed = false, appearance = 'white', height = 600, activeOpacity = 30,
  activeId, onSelect, onNotice, demoAccount = account, instanceLabel }) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  return <div style={{ height, width: collapsed ? 104 : 240, maxWidth: '100%' }}>
    <Navigation items={items} account={demoAccount} activeId={activeId} onSelect={onSelect}
      collapsed={collapsed} onToggle={() => setCollapsed(v => !v)} appearance={appearance}
      activeOpacity={activeOpacity} label={instanceLabel}
      onSettings={() => onNotice('Cài đặt — thao tác minh họa')}
      onSignOut={() => onNotice('Đăng xuất — thao tác minh họa')} />
  </div>;
}

function ComparePreview() {
  const [activeId, setActiveId] = useState('overview');
  const [opacity, setOpacity] = useState(30);
  const [appearance, setAppearance] = useState('white');
  const [notice, setNotice] = useState('');
  return <section lang="vi" style={demoStyle}>
    <h2 style={{ fontSize: 24, fontWeight: 600 }}>Navigation — Color Exploration</h2>
    <p style={{ marginBlock: '8px 24px' }}>Expanded 60% · Collapsed 100% · Tài khoản chỉ minh họa.</p>
    <label style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBlock: 20 }}>
      Active opacity: {opacity}% <input type="range" min="0" max="60" step="5" value={opacity} onChange={e => setOpacity(Number(e.target.value))} />
    </label>
    <div style={{ ...examplesStyle, gap: 24 }}>
      {navigationAppearances.map(({ value, label }) => <article key={value} style={{ maxWidth: '100%' }}>
        <h3 style={headingStyle}>{label}</h3>
        <div style={examplesStyle}>{[false, true].map(collapsed => <Example key={String(collapsed)}
          appearance={value} activeOpacity={opacity} activeId={activeId} onSelect={setActiveId}
          onNotice={setNotice} initialCollapsed={collapsed} instanceLabel={label + (collapsed ? ' Collapsed' : ' Expanded')} />)}</div>
      </article>)}
    </div>
    <p role="status" style={{ fontSize: 14, marginTop: 12 }}>{notice}</p>
    <h3 style={{ ...headingStyle, marginTop: 24 }}>Responsive mobile</h3>
    <label style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBlock: 16 }}>
      Appearance
      <select value={appearance} onChange={event => setAppearance(event.target.value)}
        style={{ minHeight: 36, padding: '4px 8px', border: '1px solid var(--color-border-control)', borderRadius: 8, background: 'var(--color-bg-surface)' }}>
        {navigationAppearances.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
    <iframe title="Responsive mobile — Navigation" loading="lazy"
      src={`./iframe.html?id=components-navigation-color-exploration--responsive&viewMode=story&args=appearance:${appearance}`}
      style={{ display: 'block', width: 375, maxWidth: '100%', height: 640, border: '1px solid var(--color-border-subtle)', borderRadius: 12, background: 'var(--color-bg-canvas)' }} />
  </section>;
}

// Story-only application canvas.
const responsivePreviewStyles = `
  .gk-responsive-demo {
    min-height: 100dvh;
    color: var(--color-text-primary);
    background: var(--color-bg-canvas);
    font-family: var(--type-body-md-family);
    --preview-margin: var(--layout-margin-mobile);
    --preview-gap: var(--layout-card-gap-mobile);
    --preview-section-gap: var(--layout-section-gap-mobile);
    --preview-columns: var(--layout-columns-mobile);
  }
  .gk-responsive-demo .gk-navigation-shell {
    background: var(--color-bg-canvas);
  }
  .gk-responsive-demo .gk-navigation-shell__content {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 100dvh;
    container-type: inline-size;
  }
  .gk-responsive-demo__main {
    flex: 1;
    min-width: 0;
    padding: var(--preview-margin);
    background: var(--color-bg-canvas);
  }
  .gk-responsive-demo__header {
    margin-bottom: var(--preview-section-gap);
  }
  .gk-responsive-demo__header h1 {
    font-family: var(--type-heading-1-family);
    font-size: 24px;
    line-height: 32px;
    font-weight: var(--type-heading-1-weight);
    letter-spacing: var(--type-heading-1-letter-spacing);
    overflow-wrap: anywhere;
  }
  .gk-responsive-demo__description,
  .gk-responsive-demo__notice {
    font-size: var(--type-body-md-size);
    line-height: var(--type-body-md-line-height);
    color: var(--color-text-secondary);
  }
  .gk-responsive-demo__description { margin-top: 8px; }
  .gk-responsive-demo__notice:not(:empty) { margin-top: 8px; }
  .gk-responsive-demo__grid {
    display: grid;
    grid-template-columns: repeat(var(--preview-columns), minmax(0, 1fr));
    gap: var(--preview-gap);
  }
  .gk-responsive-demo__card {
    grid-column: span 2;
    min-width: 0;
    min-height: 104px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    border: 1px solid var(--color-border-subtle);
    border-radius: var(--radius-container);
    background: var(--color-bg-surface);
  }
  .gk-responsive-demo__card--panel {
    grid-column: 1 / -1;
    min-height: 232px;
  }
  .gk-responsive-demo__placeholder {
    display: block;
    height: 10px;
    width: 65%;
    border-radius: 4px;
    background: var(--color-bg-subtle);
  }
  .gk-responsive-demo__placeholder--value {
    height: 24px;
    width: 44%;
    background: var(--color-bg-muted);
  }
  .gk-responsive-demo__placeholder--panel {
    width: 100%;
    flex: 1;
    min-height: 120px;
  }
  @media (min-width: 768px) {
    .gk-responsive-demo {
      --preview-margin: var(--layout-margin-tablet);
      --preview-gap: var(--layout-card-gap-tablet);
      --preview-section-gap: var(--layout-section-gap-tablet);
      --preview-columns: var(--layout-columns-tablet);
    }
    .gk-responsive-demo__card--panel { grid-column: span 4; }
  }
  @media (min-width: 1280px) {
    .gk-responsive-demo {
      --preview-margin: var(--layout-margin-desktop);
      --preview-gap: var(--layout-card-gap-desktop);
      --preview-section-gap: var(--layout-section-gap-desktop);
      --preview-columns: var(--layout-columns-desktop);
    }
    .gk-responsive-demo__main { padding-block: 24px 40px; }
    .gk-responsive-demo__header h1 { font-size: 28px; line-height: 36px; }
    .gk-responsive-demo__card { grid-column: span 3; padding: 20px; }
    .gk-responsive-demo__card--panel { grid-column: span 6; }
  }
  @container (max-width: 800px) {
    .gk-responsive-demo__grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .gk-responsive-demo__card { grid-column: span 2; }
    .gk-responsive-demo__card--panel { grid-column: 1 / -1; }
  }

`;

function ResponsiveContent({ activeId, notice }) {
  return <main lang="vi" className="gk-responsive-demo__main">
    <header className="gk-responsive-demo__header">
      <h1>{items.find(item => item.id === activeId)?.label}</h1>
      <p className="gk-responsive-demo__description">{activeId === 'overview'
        ? 'Nắm bắt nhanh tình hình kinh doanh và các công việc cần xử lý.'
        : 'Nội dung minh họa bố cục.'}</p>
      <p role="status" className="gk-responsive-demo__notice">{notice}</p>
    </header>
    <div aria-hidden="true" className="gk-responsive-demo__grid">
      {Array.from({ length: 4 }, (_, i) => <div key={i} className="gk-responsive-demo__card">
        <span className="gk-responsive-demo__placeholder" />
        <span className="gk-responsive-demo__placeholder gk-responsive-demo__placeholder--value" />
      </div>)}
      {Array.from({ length: 2 }, (_, i) => <div key={i} className="gk-responsive-demo__card gk-responsive-demo__card--panel">
        <span className="gk-responsive-demo__placeholder" />
        <span className="gk-responsive-demo__placeholder gk-responsive-demo__placeholder--panel" />
      </div>)}
    </div>
  </main>;
}

function MobilePreview({ appearance = 'white', adaptive = false }) {
  const [activeId, setActiveId] = useState('overview');
  const [notice, setNotice] = useState('');
  const Shell = adaptive ? ResponsiveNavigation : MobileNavigation;
  const example = <Shell appearance={appearance} items={items} account={account} activeId={activeId} onSelect={setActiveId}
    onSettings={() => setNotice('Cài đặt — thao tác minh họa')}
    onSignOut={() => setNotice('Đăng xuất — thao tác minh họa')}>
    {adaptive ? <ResponsiveContent activeId={activeId} notice={notice} /> :
      <main lang="vi" style={{ padding: 16, flex: 1, background: 'var(--color-bg-canvas)', fontFamily: 'var(--type-body-md-family)' }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, overflowWrap: 'anywhere' }}>{items.find(item => item.id === activeId)?.label}</h1>
        <p role="status" style={{ fontSize: 14, marginTop: 8 }}>{notice}</p>
      </main>}
  </Shell>;
  return adaptive ? <div className="gk-responsive-demo"><style>{responsivePreviewStyles}</style>{example}</div> : example;
}

function StatePreview() {
  const [activeId, setActiveId] = useState('overview');
  const [notice, setNotice] = useState('');
  return <section lang="vi" style={demoStyle}>
    <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 16 }}>Navigation — States</h2>
    <div style={examplesStyle}>
      <div style={{ maxWidth: '100%' }}><h3 style={headingStyle}>Chiều cao giới hạn · Scroll</h3>
        <Example activeId={activeId} onSelect={setActiveId} onNotice={setNotice} height={360} instanceLabel="Scroll" />
      </div>
      <div style={{ maxWidth: '100%' }}><h3 style={headingStyle}>Tên tài khoản dài</h3>
        <Example activeId={activeId} onSelect={setActiveId} onNotice={setNotice} instanceLabel="Tên dài"
          demoAccount={{ name: 'Nguyễn Thị Minh Anh', organization: 'Công ty quản lý nhà cho thuê GK Rentkit' }} />
      </div>
      <div style={{ maxWidth: '100%' }}><h3 style={headingStyle}>Collapsed · Tooltip</h3>
        <Example activeId={activeId} onSelect={setActiveId} onNotice={setNotice} initialCollapsed instanceLabel="Tooltip" />
      </div>
    </div>
    <p role="status" style={{ fontSize: 14, marginTop: 12 }}>{notice}</p>
  </section>;
}

function InteractionPreview() {
  const [activeId, setActiveId] = useState('overview');
  const [notice, setNotice] = useState('');
  return <section lang="vi" style={demoStyle}>
    <Example activeId={activeId} onSelect={setActiveId} onNotice={setNotice} instanceLabel="Điều hướng chính" />
    <p role="status">{notice}</p>
  </section>;
}

export const Compare = meta.story({ render: () => <ComparePreview /> });
export const States = meta.story({ render: () => <StatePreview /> });
export const Responsive = meta.story({
  args: { appearance: 'white' }, render: ({ appearance }) => <MobilePreview appearance={appearance} adaptive />,
});
export const MobileInteractions = meta.story({
  tags: ['!dev', '!autodocs', 'test'],
  render: () => <MobilePreview />,
  play: async ({ canvas, userEvent }) => {
    const open = canvas.getByRole('button', { name: 'Mở menu' });
    await expect(open.parentElement).toHaveTextContent('GK Rentkit');
    await expect(open).toHaveStyle({ width: '44px', height: '44px' });
    await userEvent.click(open);
    await expect(canvas.getByRole('dialog')).toHaveAttribute('open');
    await expect(canvas.getByRole('dialog')).toHaveStyle({ width: '240px' });
    await expect(canvas.getByRole('button', { name: 'Đóng menu' })).toHaveStyle({ width: '44px', height: '44px' });
    await expect(canvas.getByRole('dialog').querySelector('.gk-navigation__brand')).toHaveStyle({ height: '72px' });
    await userEvent.click(canvas.getByRole('button', { name: 'Hóa đơn' }));
    await expect(canvas.getByRole('heading', { name: 'Hóa đơn' })).toBeVisible();
    await waitFor(() => expect(open).toHaveFocus());
    await userEvent.click(open);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(open).toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(open).toHaveFocus());
    await expect(open).toHaveTextContent(/^$/);
    await userEvent.click(open);
    const accountButton = canvas.getByRole('button', { name: /Quản lý.*tài khoản/ });
    await userEvent.click(accountButton);
    await expect(canvas.getByRole('button', { name: 'Cài đặt' })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Cài đặt' }));
    await expect(accountButton).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: 'Đóng menu' }));
    await expect(open).toHaveFocus();
    await expect(canvas.getByRole('status')).toHaveTextContent('Cài đặt — thao tác minh họa');
  },
});
export const Interactions = meta.story({
  tags: ['!dev', '!autodocs', 'test'],
  render: () => <InteractionPreview />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Hóa đơn' }));
    await expect(canvas.getByRole('button', { name: 'Hóa đơn' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(canvas.getByRole('button', { name: 'Thu gọn sidebar' }));
    await expect(canvas.getByRole('button', { name: 'Mở rộng sidebar' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: /Quản lý.*tài khoản/ }));
    await expect(canvas.getByRole('button', { name: 'Cài đặt' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByRole('button', { name: /Quản lý.*tài khoản/ })).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: /Quản lý.*tài khoản/ }));
    await userEvent.click(canvas.getByRole('button', { name: 'Đăng xuất' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Đăng xuất — thao tác minh họa');
    await userEvent.click(canvas.getByRole('button', { name: 'Mở rộng sidebar' }));
    await expect(canvas.getByRole('button', { name: 'Hóa đơn' })).toHaveAttribute('aria-current', 'page');
  },
});

export const ResponsiveInteractions = meta.story({
  tags: ['!dev', '!autodocs', 'test'],
  render: () => <MobilePreview appearance="white" adaptive />,
  play: async ({ canvas, userEvent }) => {
    if (canvas.queryByRole('button', { name: 'Mở menu', exact: true })) {
      await userEvent.click(canvas.getByRole('button', { name: 'Mở menu', exact: true }));
      await expect(canvas.getByRole('dialog')).toHaveStyle({ width: '240px' });
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.getByRole('button', { name: 'Mở menu', exact: true })).toHaveFocus());
      return;
    }
    const expand = canvas.queryByRole('button', { name: 'Mở rộng sidebar' });
    if (expand) await userEvent.click(expand);
    const collapse = canvas.getByRole('button', { name: 'Thu gọn sidebar' });
    await expect(collapse).toBeVisible();
    await userEvent.click(collapse);
    const open = canvas.getByRole('button', { name: 'Mở rộng sidebar' });
    await expect(open).toHaveAttribute('aria-expanded', 'false');
    await expect(open.querySelector('.gk-navigation__toggle-logo')).toBeInTheDocument();
    await expect(open.querySelector('.gk-navigation__toggle-panel')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Hóa đơn' }));
    await expect(canvas.getByRole('heading', { name: 'Hóa đơn' })).toBeVisible();
    await userEvent.click(open);
    await expect(canvas.getByRole('button', { name: 'Thu gọn sidebar' })).toHaveFocus();
    await expect(canvas.getByRole('button', { name: 'Hóa đơn' })).toHaveAttribute('aria-current', 'page');
  },
});
