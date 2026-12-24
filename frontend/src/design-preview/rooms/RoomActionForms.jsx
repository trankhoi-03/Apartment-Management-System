import {useId,useRef,useState} from 'react';
import {DownloadSimpleIcon,WarningCircleIcon} from '@phosphor-icons/react';
import {Button} from '../../components/ui/Button';
import {Input} from '../../components/ui/Input';
import {Dialog, DialogBody,DialogFooter} from '../../components/ui/Dialog';
import {InlineFeedback} from '../../components/ui/Feedback';
import {Badge} from '../../components/ui/Badge';
import {makeIncident,contractFilename,contractSampleDocx} from './roomActionsPreview';
import './ContractForm.css';
import './BillingForm.css';
import './RoomActionForms.css';

export function IncidentForm({room,house,onClose,onReport,returnFocusRef}){
  const [description,setDescription]=useState(''),[handler,setHandler]=useState(''),[error,setError]=useState(''),[failure,setFailure]=useState(''),[saving,setSaving]=useState(false),[reported,setReported]=useState(false),[discard,setDiscard]=useState(false);
  const id=useId(),descriptionRef=useRef(null),busy=useRef(false);
  const close=()=>{if(busy.current)return;if(reported||(!description.trim()&&!handler.trim()))onClose();else setDiscard(true);};
  async function submit(e){
    e.preventDefault();if(busy.current)return;
    let incident;
    try{incident=makeIncident(room,description,handler);}
    catch(err){setError(err.message);descriptionRef.current?.focus();return;}
    busy.current=true;setSaving(true);setError('');setFailure('');
    try{await onReport(incident);setReported(true);}
    catch(err){setFailure(err.message||'Không thể báo cáo sự cố. Vui lòng thử lại.');}
    finally{busy.current=false;setSaving(false);}
  }
  return <Dialog size="md" layout="form" title={reported?'Đã báo cáo sự cố':'Báo cáo sự cố'} className="contract-form-dialog room-action-form" closeSize="md" onClose={close} returnFocusRef={returnFocusRef}
    headerDetails={<p className="contract-form-context">Phòng {room.name} · {house.name}</p>}>
    {reported?<><DialogBody className="contract-form-scroll"><InlineFeedback variant="success" title="Báo cáo thành công">Sự cố đã được ghi nhận và đang chờ xử lý.</InlineFeedback><section className="contract-form-section"><div className="billing-section-head"><h3>Thông tin sự cố</h3><Badge variant="info">Đã tiếp nhận</Badge></div><p className="room-action-description">{description.trim()}</p>{handler.trim()&&<p className="contract-hint">Bên xử lý: {handler.trim()}</p>}</section></DialogBody><DialogFooter variant="single" className="contract-form-footer billing-summary-footer"><Button fullWidth onClick={onClose}>Đóng</Button></DialogFooter></>:
    <form className="contract-form" noValidate onSubmit={submit} aria-busy={saving}>
      <DialogBody className="contract-form-scroll">
        <div className="gk-input contract-notes">
          <label className="gk-input__label" htmlFor={id}>Mô tả sự cố / hư hỏng <span aria-hidden="true">*</span></label>
          <textarea ref={descriptionRef} id={id} name="description" required rows={4} value={description} disabled={saving} aria-invalid={Boolean(error)} aria-describedby={error?id+'-error':undefined}
            onChange={e=>{setDescription(e.target.value);if(e.target.value.trim())setError('');setFailure('');}} placeholder="Ví dụ: Vỡ ống nước nhà vệ sinh, hỏng bóng đèn…"/>
          {error&&<div id={id+'-error'} className="gk-input__error" role="alert"><WarningCircleIcon aria-hidden="true"/>{error}</div>}
        </div>
        <Input name="handler_info" label="Thông tin bên xử lý (tùy chọn)" value={handler} onChange={e=>{setHandler(e.target.value);setFailure('');}} placeholder="Ví dụ: Thợ điện bên A, thợ nước bên B…" disabled={saving}/>
        {failure&&<div role="alert"><InlineFeedback variant="error" title="Không thể báo cáo sự cố">{failure}</InlineFeedback></div>}
      </DialogBody>
      <DialogFooter variant="split" className="contract-form-footer"><Button fullWidth variant="outline-neutral" onClick={close} disabled={saving}>Hủy</Button><Button fullWidth type="submit" loading={saving} reserveLoadingSpace>Báo cáo</Button></DialogFooter>
    </form>}
    {discard&&<Dialog size="sm" title="Hủy thay đổi?" className="contract-confirm-dialog" closeSize="md" onClose={()=>setDiscard(false)}><p className="contract-form-context">Thông tin sự cố chưa được lưu. Thoát sẽ mất nội dung đã nhập.</p><DialogFooter variant="destructive"><Button variant="outline-neutral" onClick={()=>setDiscard(false)}>Tiếp tục chỉnh sửa</Button><Button variant="danger" onClick={onClose}>Hủy thay đổi</Button></DialogFooter></Dialog>}
  </Dialog>;
}

export function ContractExportForm({room,house,contract,onClose,returnFocusRef}){
  const [downloading,setDownloading]=useState(false),[ready,setReady]=useState(false),[error,setError]=useState('');
  const busy=useRef(false);
  const filename=contractFilename(room);
  async function download(){
    if(busy.current)return;busy.current=true;setDownloading(true);setError('');
    try{
      const blob=contractSampleDocx(room,house,contract);
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=filename;document.body.appendChild(link);
      try{link.click();setReady(true);}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
    }catch(err){setError(err.message||'Không thể tải file hợp đồng. Vui lòng thử lại.');}
    finally{busy.current=false;setDownloading(false);}
  }
  return <Dialog size="md" layout="form" title="Xuất hợp đồng" className="contract-form-dialog room-action-form" closeSize="md" onClose={()=>{if(!busy.current)onClose();}} returnFocusRef={returnFocusRef}
    headerDetails={<p className="contract-form-context">Phòng {room.name} · {house.name}</p>}>
    <DialogBody className="contract-form-scroll">
      {ready&&<div role="status"><InlineFeedback variant="success" title="Đã tạo file Word">Kiểm tra mục tải xuống của trình duyệt. Bạn có thể tải lại nếu cần.</InlineFeedback></div>}
      <section className="contract-form-section">
        <h3>Thông tin xuất</h3>
        <dl className="billing-rows"><div><dt>Khách thuê</dt><dd>{contract.name||'Chưa có thông tin'}</dd></div><div><dt>Định dạng</dt><dd>Word (.docx)</dd></div><div className="export-filename"><dt>Tên file</dt><dd>{filename}</dd></div></dl>
      </section>
      <InlineFeedback title="File Word mẫu">Bản xem trước dùng dữ liệu minh họa. Sản phẩm sẽ xuất theo mẫu hợp đồng được cấu hình cho nhà này.</InlineFeedback>
      {error&&<div role="alert"><InlineFeedback variant="error" title="Không thể xuất hợp đồng">{error}</InlineFeedback></div>}
    </DialogBody>
    <DialogFooter variant="end" className="contract-form-footer"><Button fullWidth variant="outline-neutral" onClick={onClose} disabled={downloading}>{ready?'Đóng':'Hủy'}</Button><Button fullWidth leadingIcon={<DownloadSimpleIcon/>} loading={downloading} reserveLoadingSpace onClick={download}>{ready?'Tải lại':'Tải file Word'}</Button></DialogFooter>
  </Dialog>;
}
