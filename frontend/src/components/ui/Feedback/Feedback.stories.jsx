import preview from '../../../../.storybook/preview';
import { InlineFeedback, EmptyState, Skeleton } from './index';
import { Card } from '../Card';
const meta=preview.meta({
  title:'Components/Feedback/Feedback',component:InlineFeedback,tags:['autodocs'],
  parameters:{docs:{description:{component:'InlineFeedback hiển thị nguyên nhân và hành động phù hợp; EmptyState là trạng thái không có dữ liệu/quyền; Skeleton giữ vị trí và kích thước nội dung trong khi tải. Phân biệt lỗi, không có dữ liệu và số 0. Màn hình chủ động thông báo cập nhật qua live region.'}}},
});
export const States=meta.story({render:()=><div lang="vi" style={{display:'grid',gap:16,width:'min(560px,100%)'}}>
  <InlineFeedback title="Không có hóa đơn cần theo dõi">Dữ liệu đã tải.</InlineFeedback>
  <InlineFeedback variant="info" title="Chưa có kỳ so sánh">Không tính được mức thay đổi.</InlineFeedback>
  <InlineFeedback variant="warning" title="Chưa đủ dữ liệu phân loại">Chưa tính tỷ lệ lấp đầy.</InlineFeedback>
  <InlineFeedback variant="error" title="Chưa tải được dữ liệu">Kết nối chưa phản hồi.</InlineFeedback>
  <InlineFeedback variant="success" title="Đã tải dữ liệu">Số liệu đã cập nhật.</InlineFeedback>
  <Card><EmptyState title="Chưa có nhà trong phạm vi quản lý">Số liệu xuất hiện khi có nhà được liên kết.</EmptyState></Card>
  <Card aria-label="Đang tải" aria-busy="true"><div style={{display:'grid',gap:8}}><Skeleton width="60%" height={20}/><Skeleton height={36}/><Skeleton width="40%"/></div></Card>
</div>});
