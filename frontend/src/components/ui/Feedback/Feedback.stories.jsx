import preview from '../../../../.storybook/preview';
import { InlineFeedback } from './index';
import { Button } from '../Button';
import { expect, fn } from 'storybook/test';
const meta=preview.meta({
  title:'Components/Status & Messages/Inline Message',component:InlineFeedback,tags:['autodocs'],
  parameters:{docs:{description:{component:'Inline Message hiển thị thông tin ngay tại khu vực liên quan. 5 trạng thái: Neutral, Info, Warning, Error và Success. Tiêu đề nêu kết quả hoặc vấn đề; nội dung giải thích hoặc hướng dẫn bước tiếp theo. Hành động là tùy chọn. Action mặc định dùng Button outline-neutral: nền trắng, viền và chữ cùng màu semantic. Tối đa hai action, tự xuống dòng; chỉ dùng Button primary (Status Fill) khi một action cần ưu tiên rõ rệt. Khi dữ liệu thay đổi, màn hình chịu trách nhiệm thông báo qua live region để tránh đọc lặp.'}}},
});
export const States=meta.story({render:()=><div lang="vi" style={{display:'grid',gap:16,width:'min(560px,100%)'}}>
  <InlineFeedback title="Không có hóa đơn cần theo dõi">Dữ liệu đã tải.</InlineFeedback>
  <InlineFeedback variant="info" title="Chưa có kỳ so sánh">Không tính được mức thay đổi.</InlineFeedback>
  <InlineFeedback variant="warning" title="Chưa đủ dữ liệu phân loại">Chưa tính tỷ lệ lấp đầy.</InlineFeedback>
  <InlineFeedback variant="error" title="Chưa tải được dữ liệu">Kết nối chưa phản hồi.</InlineFeedback>
  <InlineFeedback variant="success" title="Đã tải dữ liệu">Số liệu đã cập nhật.</InlineFeedback>
</div>});


export const EdgeCases=meta.story({
  args:{onRetry:fn(),onPrimary:fn(),onSecondary:fn()},
  render:args=><div lang="vi" style={{display:'grid',gap:16,width:'min(320px,100%)'}}>
    <InlineFeedback variant="info" title="Thông tin đơn giá đã được cập nhật cho nhà đang chọn"/>
    <InlineFeedback variant="warning" title="Chưa đủ dữ liệu để tính tỷ lệ lấp đầy"><p>Hãy bổ sung thông tin hợp đồng và trạng thái phòng trước khi xem báo cáo.</p></InlineFeedback>
    <InlineFeedback variant="error" title="Chưa tải được dữ liệu" action={<Button size="sm" variant="outline-neutral" onClick={args.onRetry}>Thử lại</Button>}>Kiểm tra kết nối rồi thử lại.</InlineFeedback>
    <InlineFeedback variant="warning" title="Cần chú ý · 2 vấn đề" action={<><Button size="sm" variant="outline-neutral" onClick={args.onPrimary}>Xem sự cố</Button><Button size="sm" variant="outline-neutral" onClick={args.onSecondary}>Đăng ký tạm trú</Button></>}>Có sự cố chưa xử lý và chưa đăng ký tạm trú.</InlineFeedback>
    <InlineFeedback variant="warning" title="Hợp đồng sắp hết hạn" action={<><Button size="sm" variant="primary">Gia hạn hợp đồng</Button><Button size="sm" variant="outline-neutral">Xem thông tin hợp đồng hiện tại</Button></>}>Hành động chính được ưu tiên.</InlineFeedback>
    <InlineFeedback variant="info" title="Đang cập nhật" action={<><Button size="sm" variant="outline-neutral" loading>Đang cập nhật…</Button><Button size="sm" variant="outline-neutral" disabled>Xem thông tin</Button></>}/>
  </div>,
  play:async({canvas,canvasElement,userEvent,args})=>{
    for(const message of canvasElement.querySelectorAll('.gk-feedback')) {
      await expect(message.scrollWidth).toBeLessThanOrEqual(message.clientWidth+1);
      const styles=getComputedStyle(message);
      for(const side of ['paddingTop','paddingRight','paddingBottom','paddingLeft']) await expect(styles[side]).toBe('16px');
      await expect(message.querySelector('svg')).toHaveAttribute('aria-hidden','true');
      const description=message.querySelector('.gk-feedback__description');
      const title=message.querySelector('strong');
      if(description) {
        await expect(Math.round(description.getBoundingClientRect().top-title.getBoundingClientRect().bottom)).toBe(4);
        if(description.querySelector('p')) await expect(getComputedStyle(description.querySelector('p')).marginTop).toBe('0px');
      } else if(!message.querySelector('.gk-feedback__action')) {
        await expect(message.querySelector('.gk-feedback__body').getBoundingClientRect().height).toBe(title.getBoundingClientRect().height);
      }
    }
    await userEvent.tab();
    await expect(canvas.getByRole('button',{name:'Thử lại'})).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
    for(const group of canvasElement.querySelectorAll('.gk-feedback__action')){
      const outer=group.getBoundingClientRect();
      const buttons=[...group.querySelectorAll('button')];
      for(const b of buttons){const r=b.getBoundingClientRect();await expect(r.right).toBeLessThanOrEqual(outer.right+1);await expect(r.bottom).toBeLessThanOrEqual(outer.bottom+1);}
      if(buttons.length===2){const [a,b]=buttons.map(x=>x.getBoundingClientRect());await expect(b.top>=a.bottom+7||b.left>=a.right+7).toBe(true);}
    }
    await userEvent.click(canvas.getByRole('button',{name:'Xem sự cố'}));
    await userEvent.click(canvas.getByRole('button',{name:'Đăng ký tạm trú'}));
    await expect(args.onPrimary).toHaveBeenCalledTimes(1);
    await expect(args.onSecondary).toHaveBeenCalledTimes(1);
    const filled=canvas.getByRole('button',{name:'Gia hạn hợp đồng'});
    await expect(getComputedStyle(filled).backgroundColor).toBe(getComputedStyle(filled.closest('.gk-feedback').querySelector('strong')).color);

  }
});

export const Actions=meta.story({
  args:{onAction:fn()},
  render:args=><div lang="vi" style={{display:'grid',gap:16,width:'min(560px,100%)'}}>
    {[
      ['neutral','Không có hóa đơn cần theo dõi','Xem danh sách'],
      ['info','Thông tin kỳ so sánh','Xem chi tiết'],
      ['warning','Chưa đủ dữ liệu phân loại','Bổ sung dữ liệu'],
      ['error','Chưa tải được dữ liệu','Thử lại'],
      ['success','Đã tải dữ liệu','Xem kết quả']
    ].map(([variant,title,label])=><InlineFeedback key={variant} variant={variant} title={title}
      action={<Button size="sm" variant="outline-neutral" onClick={args.onAction}>{label}</Button>}>Thông tin và hành động liên quan.</InlineFeedback>)}
    <InlineFeedback variant="error" title="Đang tải lại" action={<Button size="sm" variant="outline-neutral" loading>Đang tải lại…</Button>}>Vui lòng đợi.</InlineFeedback>
    <InlineFeedback variant="error" title="Chưa thể thử lại" action={<Button size="sm" variant="outline-neutral" disabled>Thử lại sau</Button>}>Hành động chưa khả dụng.</InlineFeedback>
  </div>,
  play:async({canvas,canvasElement,userEvent,args})=>{
    const examples=[...canvasElement.querySelectorAll('.gk-feedback')].slice(0,5);
    for(const message of examples){
      const button=message.querySelector('button');
      const styles=getComputedStyle(button);
      await expect(styles.color).toBe(getComputedStyle(message.querySelector('strong')).color);
      await expect(styles.backgroundColor).toBe('rgb(255, 255, 255)');
      await expect(styles.borderTopColor).toBe(styles.color);
      await expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(36);
    }
    const retry=canvas.getByRole('button',{name:'Thử lại',exact:true});
    await userEvent.click(retry);
    await expect(args.onAction).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole('button',{name:'Thử lại sau'})).toBeDisabled();
    await expect(canvas.getByRole('button',{name:'Đang tải lại…'})).toHaveAttribute('aria-busy','true');
  }
});
