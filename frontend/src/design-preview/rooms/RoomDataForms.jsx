import {roomWaterLabel} from '../../components/ui/utilityPresentation.js';
import {useId,useRef,useState} from 'react';
import {FileXlsIcon,UploadSimpleIcon,DownloadSimpleIcon,XIcon} from '@phosphor-icons/react';
import {Dialog, DialogBody,DialogFooter} from '../../components/ui/Dialog';
import {Button} from '../../components/ui/Button';
import {Tabs} from '../../components/ui/Tabs';
import {InlineFeedback} from '../../components/ui/Feedback';
import {Badge} from '../../components/ui/Badge';
import {checkFile,readRoomSheet,planImport,workbookBlob,exportRows,downloadWorkbook,templateFilename,exportFilename} from './roomDataPreview';
import './ContractForm.css';
import './BillingForm.css';
import './RoomDataForms.css';
import {fmt} from './roomsModel';

const tabItems=[{value:'template',label:'Tải file mẫu'},{value:'upload',label:'Nhập dữ liệu'}];
const fileSize=bytes=>bytes>=1024*1024?(bytes/1024/1024).toFixed(1)+' MB':Math.max(1,Math.round(bytes/1024))+' KB';
const FeedbackError=({message})=>message?<div role="alert"><InlineFeedback variant="error" title="Không thể xử lý tệp">{message}</InlineFeedback></div>:null;
function IconCircle({Icon}){return <span className="data-icon-circle"><Icon size={24} aria-hidden="true"/></span>;}
export function RoomImportForm({houses,onImport,onClose}){
  const [tab,setTab]=useState('template'),[file,setFile]=useState(null),[error,setError]=useState(''),[stage,setStage]=useState('select'),[plan,setPlan]=useState(null),[busy,setBusy]=useState(false),[drag,setDrag]=useState(false),[discard,setDiscard]=useState(false);
  const input=useRef(null),locked=useRef(false),id=useId();
  const close=()=>{if(locked.current)return;stage!=='success'&&file?setDiscard(true):onClose();};
  const choose=f=>{if(!f)return;setError('');setPlan(null);try{checkFile(f);setFile(f);}catch(e){setFile(null);setError(e.message);}};
  const clear=()=>{setFile(null);setError('');if(input.current)input.current.value='';};
  const sample=()=>{setError('');try{downloadWorkbook(workbookBlob([],[],true),templateFilename);}catch(e){setError('Không thể tạo file mẫu. Vui lòng thử lại.');}};
  async function review(){
    if(!file||locked.current)return;locked.current=true;setBusy(true);setError('');
    try{const rows=await readRoomSheet(file),next=planImport(rows,houses);setPlan(next);setStage('review');}
    catch(e){setError(e.message||'Không thể đọc file Excel.');}
    finally{locked.current=false;setBusy(false);}
  }
  async function commit(){
    if(locked.current||!plan)return;locked.current=true;setBusy(true);setError('');
    try{await onImport(plan);setStage('success');}catch(e){setError(e.message||'Không thể nhập dữ liệu. Vui lòng thử lại.');}
    finally{locked.current=false;setBusy(false);}
  }
  const title=stage==='review'?'Kiểm tra dữ liệu':stage==='success'?'Đã nhập dữ liệu':'Nhập dữ liệu';
  return <Dialog size="md" layout="form" title={title} className="contract-form-dialog room-data-dialog" closeSize="md" onClose={close}
    headerDetails={<p className="contract-form-context">{stage==='select'?'Thêm nhiều phòng nhanh chóng bằng tệp dữ liệu.':file?.name}</p>}>
    {stage==='select'?<>
      <Tabs className="room-data-tabs" id={id} panelId={id+'-panel'} items={tabItems} value={tab} label="Nhập dữ liệu" onChange={v=>{if(!locked.current){setTab(v);setError('');}}}/>
      <DialogBody id={id+'-panel'} role="tabpanel" aria-labelledby={id+'-'+(tab==='template'?0:1)} className="contract-form-scroll room-data-scroll">
        {tab==='template'?<div className="data-template">
          <IconCircle Icon={FileXlsIcon}/>
          <div><h3>Chuẩn bị dữ liệu theo đúng định dạng</h3><p>Tải file mẫu, điền thông tin phòng rồi quay lại tab Nhập dữ liệu. Phòng mới cần nhập giá thuê và chọn phương thức nước; ô trống của phòng cũ giữ nguyên dữ liệu. Nhập 0 nếu giá trị thực bằng 0.</p></div>
          <Button leadingIcon={<DownloadSimpleIcon/>} onClick={sample}>Tải file mẫu .xlsx</Button>
        </div>:<>
          <div className="data-dropzone" data-drag={drag||undefined} onDragOver={e=>{e.preventDefault();if(!busy)setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);if(!busy){if(e.dataTransfer.files.length!==1){setFile(null);setError('Chỉ chọn một tệp mỗi lần nhập.');}else choose(e.dataTransfer.files[0]);}}}>
            <IconCircle Icon={UploadSimpleIcon}/><div><h3>Kéo thả tệp vào đây hoặc chọn từ máy tính</h3><p>Hỗ trợ .xlsx, tối đa 60 MB</p></div>
            <input ref={input} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="data-file-input" tabIndex={-1} aria-label="Tệp Excel" onChange={e=>{choose(e.target.files?.[0]);e.target.value='';}} disabled={busy}/>
            <Button size="sm" variant="outline-neutral" onClick={()=>input.current?.click()} disabled={busy}>Chọn tệp dữ liệu</Button>
          </div>
          {file&&<div className="data-selected-file"><FileXlsIcon size={24} aria-hidden="true"/><div><strong>{file.name}</strong><p>{fileSize(file.size)}</p></div><Button size="sm" iconOnly variant="outline-neutral" aria-label="Bỏ tệp đã chọn" onClick={clear} disabled={busy}><XIcon/></Button></div>}
          <p className="contract-hint">Bản xem trước nhập thông tin phòng từ sheet Phòng; chưa nhập hợp đồng hoặc xử lý ảnh/PDF.</p>
        </>}
        <FeedbackError message={error}/>
      </DialogBody>
      {tab==='upload'&&<DialogFooter variant="end" className="data-footer"><Button variant="outline-neutral" onClick={close} disabled={busy}>Hủy</Button><Button onClick={review} disabled={!file||busy} loading={busy} reserveLoadingSpace>Tiếp tục</Button></DialogFooter>}
    </>:stage==='review'?<>
      <DialogBody className="contract-form-scroll room-data-scroll">
        <div className="data-summary">{[['Thêm mới',plan.added],['Cập nhật',plan.updated],['Nhà mới',plan.newHouses]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        {plan.updated>0&&<InlineFeedback variant="warning" title="Có phòng đã tồn tại">Phòng trùng tên nhà và số phòng chỉ cập nhật ô có dữ liệu; ô trống giữ nguyên.</InlineFeedback>}
        <section className="contract-form-section"><h3>Dữ liệu phòng</h3><div className="data-table-wrap"><table className="data-table"><thead><tr><th>Nhà / Phòng</th><th>Thao tác</th></tr></thead><tbody>{plan.entries.map(r=><tr key={JSON.stringify([r.houseName,r.name])}><td><strong>{r.name}</strong><span>{r.houseName}</span><span>{r.cost==null?'Chưa có giá thuê':fmt(r.cost)+' ₫'} · {r.area==null?'Chưa có diện tích':fmt(r.area)+' m²'} · {roomWaterLabel(r.water)}</span>{r.amenities.length>0&&<span>{r.amenities.join(', ')}</span>}</td><td><Badge variant={r.existing?'info':'success'} appearance="outline">{r.existing?'Cập nhật':'Thêm mới'}</Badge></td></tr>)}</tbody></table></div><p className="contract-hint">{plan.entries.length} phòng · Cuộn để kiểm tra thêm.</p></section>
        <InlineFeedback title="Phạm vi bản xem trước">Phòng mới ở trạng thái Trống; giữ trạng thái và hợp đồng hiện có. Không nhập sheet Hợp đồng.</InlineFeedback>
        <FeedbackError message={error}/>
      </DialogBody>
      <DialogFooter variant="end" className="data-footer"><Button variant="outline-neutral" onClick={()=>{setStage('select');setError('');}} disabled={busy}>Quay lại</Button><Button onClick={commit} loading={busy} reserveLoadingSpace>Nhập dữ liệu</Button></DialogFooter>
    </>:<>
      <DialogBody className="contract-form-scroll"><InlineFeedback variant="success" title="Nhập dữ liệu thành công">Đã thêm {plan.added} phòng, cập nhật {plan.updated} phòng và thêm {plan.newHouses} nhà trong bản xem trước.</InlineFeedback></DialogBody>
      <DialogFooter variant="single" className="data-footer"><Button onClick={onClose}>Đóng</Button></DialogFooter>
    </>}
    {discard&&<Dialog size="sm" title="Hủy nhập dữ liệu?" className="contract-confirm-dialog" onClose={()=>setDiscard(false)}><p className="contract-form-context">Tệp đã chọn chưa được nhập.</p><DialogFooter variant="destructive"><Button variant="outline-neutral" onClick={()=>setDiscard(false)}>Tiếp tục</Button><Button variant="danger" onClick={onClose}>Hủy nhập</Button></DialogFooter></Dialog>}
  </Dialog>;
}

export function RoomExportForm({houses,details,onClose}){
  const [ready,setReady]=useState(false),[error,setError]=useState('');
  const {rooms,contracts}=exportRows(houses,details);
  const download=()=>{setError('');try{downloadWorkbook(workbookBlob(rooms,contracts),exportFilename);setReady(true);}catch(e){setError('Không thể tạo file Excel. Vui lòng thử lại.');}};
  return <Dialog size="md" layout="form" title="Xuất dữ liệu" className="contract-form-dialog room-data-dialog" closeSize="md" onClose={onClose}
    headerDetails={<p className="contract-form-context">Tải danh sách phòng và hợp đồng dưới dạng Excel.</p>}>
    <DialogBody className="contract-form-scroll">
      {ready&&<div role="status"><InlineFeedback variant="success" title="Đã tạo file Excel">Kiểm tra mục tải xuống của trình duyệt.</InlineFeedback></div>}
      <section className="contract-form-section"><h3>Thông tin xuất</h3><dl className="billing-rows"><div><dt>Phạm vi</dt><dd>Tất cả {houses.length} nhà đang quản lý</dd></div><div><dt>Định dạng</dt><dd>Excel (.xlsx)</dd></div><div><dt>Sheet Phòng</dt><dd>{rooms.length} phòng</dd></div><div><dt>Sheet Hợp đồng</dt><dd>{contracts.length} hợp đồng</dd></div><div className="export-filename"><dt>Tên file</dt><dd>{exportFilename}</dd></div></dl></section>
      <InlineFeedback title="Phạm vi dữ liệu">Xuất toàn bộ dữ liệu mẫu của các nhà đang quản lý, không theo bộ lọc hiện tại.</InlineFeedback>
      <FeedbackError message={error}/>
    </DialogBody>
    <DialogFooter variant="end" className="data-footer"><Button variant="outline-neutral" onClick={onClose}>{ready?'Đóng':'Hủy'}</Button><Button leadingIcon={<DownloadSimpleIcon/>} onClick={download}>{ready?'Tải lại':'Xuất dữ liệu'}</Button></DialogFooter>
  </Dialog>;
}
