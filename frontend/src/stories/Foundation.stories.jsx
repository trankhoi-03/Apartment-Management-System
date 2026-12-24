import { expect } from 'storybook/test'
import { HouseIcon, CheckCircleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import preview from '../../.storybook/preview'

const statusColors = [
  ['Thành công', 'bg-gk-success-subtle text-gk-success-text'],
  ['Cảnh báo', 'bg-gk-warning-subtle text-gk-warning-text'],
  ['Lỗi', 'bg-gk-danger-subtle text-gk-danger-text'],
  ['Thông tin', 'bg-gk-info-subtle text-gk-info-text'],
]

const meta = preview.meta({ title: 'Stories/Foundation', parameters: { layout: 'fullscreen' } })

export const Overview = meta.story({
  name: 'Foundation CSS',
  render: () => (
    <main lang="vi" className="bg-gk-bg-canvas p-(--layout-margin-mobile) text-gk-text-primary sm:p-(--layout-margin-tablet) lg:p-(--layout-margin-desktop)">
      <section
        aria-labelledby="foundation-title"
        className="mx-auto max-w-(--layout-container-form) space-y-(--spacing-section-gap) rounded-(--radius-overlay) bg-gk-bg-surface p-(--spacing-card-padding) shadow-(--shadow-raised)"
      >
        <header className="space-y-2">
          <h1 id="foundation-title" className="[font-family:var(--type-heading-1-family)] [font-size:var(--type-heading-1-size)] [font-weight:var(--type-heading-1-weight)] [line-height:var(--type-heading-1-line-height)]">
            Quản lý nhà trọ
          </h1>
          <p className="text-gk-text-secondary [font-family:var(--type-body-md-family)]">
            Theo dõi phòng thuê, hợp đồng và hóa đơn.
          </p>
          <p className="tabular-nums [font-family:var(--type-metric-md-family)] [font-size:var(--type-metric-md-size)]">
            12.345.678 ₫
          </p>
        </header>
        <ul aria-label="Màu trạng thái" className="grid gap-(--layout-card-gap-mobile) sm:grid-cols-2 lg:grid-cols-4">
          {statusColors.map(([label, colors]) => (
            <li key={label} className={"rounded-(--radius-control) px-3 py-2 " + colors}>{label}</li>
          ))}
        </ul>
        <button
          type="button"
          className="min-h-(--size-control-touch-target) rounded-(--radius-control) bg-gk-accent-solid px-4 text-gk-text-on-accent transition-colors duration-(--motion-duration-state) hover:bg-gk-accent-solid-hover focus-visible:outline-(--focus-ring-width) focus-visible:outline-offset-(--focus-ring-offset) focus-visible:outline-gk-focus-ring"
        >
          Xem phòng trống
        </button>
      </section>
    </main>
  ),
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Xem phòng trống' })
    const styles = button.ownerDocument.defaultView.getComputedStyle(button)
    await expect(styles.minHeight).toBe('44px')
    await expect(styles.backgroundColor).toBe('rgb(3, 84, 166)')
  },
})

const headingSample = 'Quản lý nhà trọ — Hợp đồng'
const bodySample = 'Theo dõi phòng thuê, hóa đơn và người thuê.'
const weights = [400, 500, 600, 700, 800]

export const TypographyAndIcons = meta.story({
  name: 'Typography & Icons',
  render: () => (
    <main lang="vi" className="bg-gk-bg-canvas text-gk-text-primary p-(--layout-margin-mobile) sm:p-(--layout-margin-tablet) lg:p-(--layout-margin-desktop) [font-family:var(--type-body-md-family)]">
      <section aria-labelledby="verification-heading" className="mx-auto max-w-(--layout-container-form) space-y-(--spacing-section-gap) rounded-(--radius-overlay) bg-gk-bg-surface p-(--spacing-card-padding)">
        <header className="space-y-(--spacing-icon-gap)">
          <h1 id="verification-heading" className="[font-family:var(--type-heading-1-family)] [font-size:var(--type-heading-1-size)] [font-weight:var(--type-heading-1-weight)] [line-height:var(--type-heading-1-line-height)]">{headingSample}</h1>
          <p className="[font-size:var(--type-body-md-size)] [line-height:var(--type-body-md-line-height)]">{bodySample}</p>
        </header>
        <section aria-labelledby="font-weights" className="space-y-(--spacing-icon-gap)">
          <h2 id="font-weights" className="[font-size:var(--type-heading-3-size)] [font-weight:var(--type-heading-3-weight)]">Plus Jakarta Sans</h2>
          {weights.map(weight => <p key={weight} style={{ fontWeight: weight }}>{weight} — {bodySample}</p>)}
          <h2 className="[font-size:var(--type-heading-3-size)] [font-weight:var(--type-heading-3-weight)]">Space Grotesk</h2>
          {weights.filter(weight => weight <= 700).map(weight => <p key={weight} style={{ fontFamily: 'var(--type-heading-1-family)', fontWeight: weight }}>{weight} — {headingSample}</p>)}
          <p className="tabular-nums [font-family:var(--type-metric-md-family)] [font-size:var(--type-metric-md-size)] [font-weight:var(--type-metric-md-weight)]">12.345.678 ₫</p>
          <p className="tabular-nums [font-weight:var(--type-numeric-weight)]"><span>11111111</span> · <span>88888888</span></p>
        </section>
        <section aria-labelledby="icon-verification" className="space-y-(--spacing-icon-gap)">
          <h2 id="icon-verification" className="[font-size:var(--type-heading-3-size)] [font-weight:var(--type-heading-3-weight)]">Phosphor Icons</h2>
          <ul aria-label="Kích thước icon" className="flex flex-wrap items-center gap-(--spacing-field-gap)">
            {['sm', 'md', 'lg'].map((size, i) => (
              <li key={size} className="flex items-center gap-(--spacing-icon-gap)">
                <HouseIcon aria-hidden="true" weight="regular" color="currentColor" size={'var(--icon-size-' + size + ')'} />
                {16 + i * 4}px
              </li>
            ))}
          </ul>
          <p className="flex items-center gap-(--spacing-icon-gap) text-gk-success-text"><CheckCircleIcon aria-hidden="true" weight="regular" size="var(--icon-size-md)" /> Thành công</p>
          <p className="flex items-center gap-(--spacing-icon-gap) text-gk-text-error"><WarningCircleIcon aria-hidden="true" weight="regular" size="var(--icon-size-md)" /> Vui lòng nhập thông tin hợp lệ.</p>
        </section>
        <section aria-labelledby="token-verification" className="space-y-(--spacing-icon-gap)">
          <h2 id="token-verification" className="[font-size:var(--type-heading-3-size)] [font-weight:var(--type-heading-3-weight)]">Foundation additions</h2>
          <div className="flex flex-wrap items-center gap-(--spacing-icon-gap)">
            <span className="rounded-(--radius-control) bg-gk-badge-primary-light-bg px-(--spacing-control-gap) py-(--spacing-icon-gap) text-gk-accent-text">Primary Light</span>
            <span className="rounded-(--radius-control) bg-gk-badge-neutral-strong-bg px-(--spacing-control-gap) py-(--spacing-icon-gap) text-gk-text-inverse">Neutral Strong</span>
            <span className="[font-weight:var(--type-control-weight)]">Control weight 600</span>
          </div>
        </section>
      </section>
    </main>
  ),
  play: async ({ canvas }) => {
    const heading = canvas.getByRole('heading', { name: headingSample })
    const body = canvas.getByText(bodySample, { exact: true })
    const doc = heading.ownerDocument
    const styles = (element) => doc.defaultView.getComputedStyle(element)
    for (const [family, sample, supported] of [
      ['Space Grotesk', headingSample, weights.filter(weight => weight <= 700)],
      ['Plus Jakarta Sans', bodySample, weights],
    ]) {
      for (const weight of supported) {
        const faces = await doc.fonts.load(weight + ' 16px "' + family + '"', sample)
        await expect(faces.length).toBeGreaterThan(0)
        await expect(faces.every(face => face.status === 'loaded')).toBe(true)
      }
    }
    await expect(styles(heading).fontFamily).toContain('Space Grotesk')
    await expect(styles(body).fontFamily).toContain('Plus Jakarta Sans')
    const digitsOne = canvas.getByText('11111111', { exact: true })
    const digitsEight = canvas.getByText('88888888', { exact: true })
    await expect(styles(digitsOne).fontVariantNumeric).toContain('tabular-nums')
    await expect(Math.abs(digitsOne.getBoundingClientRect().width - digitsEight.getBoundingClientRect().width)).toBeLessThan(0.1)
    const icons = canvas.getByRole('list', { name: 'Kích thước icon' }).querySelectorAll('svg')
    await expect(icons.length).toBe(3)
    for (let i = 0; i < icons.length; i++) {
      await expect(styles(icons[i]).width).toBe((16 + i * 4) + 'px')
      await expect(icons[i]).toHaveAttribute('aria-hidden', 'true')
    }
    await expect(styles(canvas.getByText('Vui lòng nhập thông tin hợp lệ.')).color).toBe('rgb(187, 37, 26)')
    await expect(styles(canvas.getByText('Primary Light')).backgroundColor).toBe('rgb(220, 235, 255)')
    await expect(styles(canvas.getByText('Neutral Strong')).backgroundColor).toBe('rgb(82, 88, 99)')
    await expect(styles(canvas.getByText('Control weight 600')).fontWeight).toBe('600')
  },
})

const spacingRoles = [
  ['Micro','--semantic-spacing-0-5','2px'],['Helper','--semantic-spacing-1','4px'],
  ['Icon / label','--spacing-icon-gap','8px'],['Control','--spacing-control-gap','12px'],
  ['Field','--spacing-field-gap','16px'],['Card','--spacing-card-padding','20px'],
  ['Dialog / group','--spacing-dialog-padding','24px'],['Section','--spacing-section-gap','32px'],
  ['Desktop margin','--semantic-spacing-10','40px'],['Large region','--semantic-spacing-12','48px'],
  ['Large region','--semantic-spacing-16','64px'],
];
const radiusRoles = [
  ['None','--radius-none','0px'],['Small','--radius-small','4px'],['Compact control','--radius-control-compact','6px'],
  ['Control','--radius-control','8px'],['Container','--radius-container','12px'],['Overlay','--radius-overlay','16px'],['Pill','--radius-full','Full'],
];
export const SpacingAndRadius = meta.story({
  name:'Spacing & Radius',
  render:()=> <main lang="vi" style={{fontFamily:'var(--type-body-md-family)',color:'var(--color-text-primary)',padding:'var(--layout-margin-mobile)',maxWidth:1000,margin:'auto',display:'grid',gap:'var(--spacing-section-gap)'}}>
    <section><h1 style={{fontSize:'var(--type-heading-2-size)',marginBottom:8}}>Spacing & Radius</h1><p style={{color:'var(--color-text-secondary)'}}>Foundation hiện tại · Giá trị lấy trực tiếp từ semantic tokens.</p></section>
    <section><h2 style={{fontSize:'var(--type-heading-3-size)',marginBottom:16}}>Spacing</h2>
      <div style={{display:'grid',gap:'var(--spacing-icon-gap)'}}>{spacingRoles.map(([role,token,value])=><div key={token} style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(72px,1fr) auto',alignItems:'center',gap:'var(--spacing-icon-gap)',borderBottom:'1px solid var(--color-separator)',paddingBlock:8}}><div><strong>{role}</strong><div style={{fontSize:12,color:'var(--color-text-secondary)',overflowWrap:'anywhere'}}>{token}</div></div><div style={{width:'var('+token+')',height:20,background:'var(--color-accent-solid)',borderRadius:2,maxWidth:'100%'}}/><span style={{fontVariantNumeric:'tabular-nums'}}>{value}</span></div>)}</div>
    </section>
    <section><h2 style={{fontSize:'var(--type-heading-3-size)',marginBottom:16}}>Radius</h2>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,150px),1fr))',gap:'var(--spacing-card-gap)'}}>{radiusRoles.map(([role,token,value])=><div key={token} style={{display:'grid',gap:8,minWidth:0}}><div style={{width:'100%',height:64,border:'1px solid var(--color-border-control)',background:'var(--color-bg-subtle)',borderRadius:'var('+token+')',display:'grid',placeItems:'center'}}><strong>{value}</strong></div><strong>{role}</strong><span style={{fontSize:12,color:'var(--color-text-secondary)',overflowWrap:'anywhere'}}>{token}</span></div>)}</div>
      <p style={{marginTop:'var(--spacing-field-gap)',color:'var(--color-text-secondary)'}}>Dùng radius theo vai trò; bề mặt sát mép màn hình không bo ở cạnh tiếp giáp. Không dùng pill cho card lớn.</p>
    </section>
  </main>
})
