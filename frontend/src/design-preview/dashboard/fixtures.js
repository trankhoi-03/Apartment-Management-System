// Approved Dashboard.html review data. No production calculations or API calls.
export const houses=['Nhà An Phú','Nhà Bình An'], groups=[
 {name:'Hoá đơn chưa thu',unit:'hóa đơn',icon:'bill',rows:[[0,'101','Quá hạn','Kỳ tháng 11 · còn phải thu 3.200.000 ₫',3.2],[1,'202','Quá hạn','Kỳ tháng 11 · còn phải thu 2.800.000 ₫',2.8],[0,'204','Chưa thu','Kỳ tháng 12 · còn phải thu 3.000.000 ₫',3],[1,'102','Chưa thu','Kỳ tháng 12 · còn phải thu 3.400.000 ₫',3.4],[0,'302','Chưa thu','Kỳ tháng 12 · còn phải thu 3.100.000 ₫',3.1],[1,'201','Chưa thu','Kỳ tháng 12 · còn phải thu 2.500.000 ₫',2.5]]},
 {name:'Hợp đồng sắp hết hạn',unit:'hợp đồng',icon:'contract',rows:[[0,'201','Còn 8 ngày','Ngày hết hạn 16/12/2026'],[1,'301','Còn 17 ngày','Ngày hết hạn 25/12/2026'],[0,'102','Còn 24 ngày','Ngày hết hạn 01/01/2027']]},
 {name:'Đăng ký lưu trú',unit:'hồ sơ',icon:'people',rows:[[0,'101','Chưa đăng ký','Hồ sơ tạm trú TT-101'],[0,'203','Sắp hết hạn','Hồ sơ tạm trú TT-203'],[1,'202','Quá hạn','Hồ sơ tạm trú TT-202']]},
 {name:'Chưa ghi điện nước',unit:'phòng',icon:'drop',rows:[[0,'101','Chưa ghi','Kỳ ghi chỉ số tháng 12'],[0,'204','Chưa ghi','Kỳ ghi chỉ số tháng 12'],[1,'301','Chưa ghi','Kỳ ghi chỉ số tháng 12'],[1,'202','Chưa ghi','Kỳ ghi chỉ số tháng 12']]},
 {name:'Sự cố đang theo dõi',unit:'sự cố',icon:'fix',rows:[[0,'203','Đã tiếp nhận','Rò nước dưới chậu rửa'],[1,'201','Đang xử lý','Đèn hành lang chập chờn']]}];
export const roomStats=[[9,2,1],[6,1,1]],cash=[[23,26,28,26,30,29,30,34,32,36,38,35],[15,17,16,17,18,20,19,21,23,21,24,22]],cost=[[4,5,4,5,5,5,5,6,5,7,6,6],[3,3,4,3,4,3,4,3,4,4,4,3]];

export const scenarios = [
  ['normal','Bình thường'], ['partial','Lỗi nguồn hóa đơn'], ['roomfail','Lỗi nguồn phòng'],
  ['empty','Đã tải · không có cảnh báo'], ['zero','Không có phòng hiện tại'],
  ['unknown','Chưa xác định trạng thái phòng'], ['history','Chưa có số liệu biểu đồ'],
  ['loading','Đang tải'], ['nohouse','Chưa có nhà'], ['denied','Thiếu quyền xem'],
  ['missing','Hóa đơn vừa mất quyền truy cập']
];
