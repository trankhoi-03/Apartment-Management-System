import { expect } from 'storybook/test'
import preview from '../../.storybook/preview'

const statusColors = [
  ['Thành công', 'bg-gk-success-subtle text-gk-success-text'],
  ['Cảnh báo', 'bg-gk-warning-subtle text-gk-warning-text'],
  ['Lỗi', 'bg-gk-danger-subtle text-gk-danger-text'],
  ['Thông tin', 'bg-gk-info-subtle text-gk-info-text'],
]

const meta = preview.meta({ parameters: { layout: 'fullscreen' } })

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
