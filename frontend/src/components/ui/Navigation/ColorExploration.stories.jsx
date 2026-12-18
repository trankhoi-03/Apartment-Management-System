import { useState } from 'react';
import { SquaresFourIcon, BuildingsIcon, UsersIcon, ReceiptIcon, WarningIcon, UserIcon, ArrowsLeftRightIcon, ChartBarIcon } from '@phosphor-icons/react';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../../.storybook/preview';
import { Navigation, MobileNavigation, ResponsiveNavigation, navigationAppearances } from './index';

const meta = preview.meta({ title: 'Components/Navigation/Color Exploration', component: Navigation,
  parameters: { layout: 'fullscreen', controls: { disable: true } } });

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
  </section>;
}

function PlaygroundPreview() {
  const [activeId, setActiveId] = useState('overview');
  const [appearance, setAppearance] = useState('white');
  const [notice, setNotice] = useState('');
  return <section lang="vi" style={{ ...demoStyle, padding: 16 }}>
    <h2 style={{ fontSize: 24, fontWeight: 600 }}>Navigation</h2>
    <label style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBlock: 16 }}>
      Appearance
      <select value={appearance} onChange={event => setAppearance(event.target.value)}
        style={{ minHeight: 36, padding: '4px 8px', border: '1px solid var(--color-border-control)', borderRadius: 8, background: 'var(--color-bg-surface)' }}>
        {navigationAppearances.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
    <div style={examplesStyle}>
      {[false, true].map(collapsed => <div key={String(collapsed)} style={{ maxWidth: '100%' }}>
        <h3 style={headingStyle}>{collapsed ? 'Collapsed' : 'Expanded'}</h3>
        <Example initialCollapsed={collapsed} appearance={appearance} activeId={activeId} onSelect={setActiveId}
          onNotice={setNotice} instanceLabel={collapsed ? 'Collapsed' : 'Expanded'} />
      </div>)}
    </div>
    <p role="status" style={{ fontSize: 14, marginTop: 8 }}>{notice}</p>
    <h3 style={{ ...headingStyle, marginTop: 24 }}>Responsive mobile</h3>
    <iframe title="Responsive mobile — Navigation" loading="lazy"
      src={`./iframe.html?id=components-navigation-color-exploration--responsive-mobile&viewMode=story&args=appearance:${appearance}`}
      style={{ display: 'block', width: 375, maxWidth: '100%', height: 640, border: '1px solid var(--color-border-subtle)', borderRadius: 12, background: 'var(--color-bg-canvas)' }} />
  </section>;
}

function MobilePreview({ appearance = 'white', adaptive = false }) {
  const [activeId, setActiveId] = useState('overview');
  const [notice, setNotice] = useState('');
  const Shell = adaptive ? ResponsiveNavigation : MobileNavigation;
  return <Shell appearance={appearance} items={items} account={account} activeId={activeId} onSelect={setActiveId}
    onSettings={() => setNotice('Cài đặt — thao tác minh họa')}
    onSignOut={() => setNotice('Đăng xuất — thao tác minh họa')}>
    <main lang="vi" style={{ padding: 16, minHeight: 'calc(100dvh - 56px)', background: 'var(--color-bg-canvas)', fontFamily: 'var(--type-body-md-family)' }}>
      <h1 style={{ fontSize: 24, fontWeight: 600, overflowWrap: 'anywhere' }}>{items.find(item => item.id === activeId)?.label}</h1>
      <p role="status" style={{ fontSize: 14, marginTop: 8 }}>{notice}</p>
    </main>
  </Shell>;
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
export const Playground = meta.story({ name: 'Playground — White baseline', render: () => <PlaygroundPreview /> });
export const States = meta.story({ render: () => <StatePreview /> });
export const ResponsiveMobile = meta.story({
  name: 'Responsive mobile', args: { appearance: 'white' }, render: ({ appearance }) => <MobilePreview appearance={appearance} />,
});
export const AdaptiveViewport = meta.story({ render: () => <MobilePreview adaptive /> });
export const MobileInteractions = meta.story({
  render: () => <MobilePreview />,
  play: async ({ canvas, userEvent }) => {
    const open = canvas.getByRole('button', { name: 'Mở menu' });
    await userEvent.click(open);
    await waitFor(() => expect(canvas.getByRole('dialog')).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'Hóa đơn' }));
    await expect(canvas.getByRole('heading', { name: 'Hóa đơn' })).toBeVisible();
    await waitFor(() => expect(open).toHaveFocus());
    await userEvent.click(open);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(open).toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(open).toHaveFocus());
  },
});
export const Interactions = meta.story({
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
