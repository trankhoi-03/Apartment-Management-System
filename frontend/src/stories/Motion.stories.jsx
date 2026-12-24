import {useState} from 'react';
import preview from '../../.storybook/preview';
import {Button} from '../components/ui/Button';
import {Dialog,DialogFooter} from '../components/ui/Dialog';
import {Drawer,DrawerBody} from '../components/ui/Drawer';
import {DatePicker} from '../components/ui/DatePicker';
import {Accordion} from '../components/ui/Accordion';
import {Checkbox} from '../components/ui/Checkbox';
import {Skeleton} from '../components/ui/Feedback';
import './motion-story.css';

const meta=preview.meta({title:'Stories/Foundation/Motion & Animation',parameters:{layout:'fullscreen'}});
const duration=[
 ['Instant','--motion-duration-instant','0ms','Đổi dữ liệu, chuyển tab'],
 ['Interaction','--motion-duration-interaction','100ms','Hover, feedback màu'],
 ['State / Press','--motion-duration-state','150ms','Caret, trạng thái; press 0.96'],
 ['Popup enter','--motion-duration-enter','250ms','Calendar popup'],
 ['Exit','--motion-duration-exit','150ms','Pattern có lưu trạng thái'],
 ['Dialog enter','--motion-duration-panel-enter','350ms','Dialog'],
 ['Panel exit','--motion-duration-panel-exit','200ms','Pattern có lưu trạng thái'],
 ['Drawer enter','--motion-duration-drawer-enter','450ms','Drawer'],
 ['Spinner','--motion-duration-spinner','800ms','Loading liên tục'],
 ['Skeleton','--motion-duration-skeleton','1600ms','Token dự phòng; skeleton hiện tĩnh'],
];
const other=[
 ['Easing mặc định','--motion-ease-default','cubic-bezier(0.2, 0, 0, 1)'],['Easing liên tục','--motion-ease-continuous','linear'],
 ['Distance small','--motion-distance-small','4px'],['Distance default','--motion-distance-default','8px'],['Distance large','--motion-distance-large','12px'],
 ['Press','--motion-scale-press','0.96'],['Popup enter','--motion-scale-popup-enter','0.97'],['Dialog enter','--motion-scale-dialog-enter','0.98'],['Exit','--motion-scale-exit','0.99']
];
function Shell({title,description,children}) {return <main className="motion-review" lang="vi"><header><h1>{title}</h1><p>{description}</p></header>{children}</main>;}
export const Tokens=meta.story({render:()=> <Shell title="Motion Tokens" description="Thông số đã chốt trong Foundation. Hệ điều hành có thể giảm chuyển động tự động."><section><h2>Duration</h2><div className="motion-token-list">{duration.map(([name,token,value,note])=><div className="motion-token" key={token}><div><strong>{name}</strong><code>{token}</code><span>{note}</span></div><strong>{value}</strong></div>)}</div></section><section><h2>Easing, distance & scale</h2><div className="motion-token-list">{other.map(([name,token,value])=><div className="motion-token" key={token}><div><strong>{name}</strong><code>{token}</code></div><strong>{value}</strong></div>)}</div></section></Shell>});
const patterns=[
 ['fade','Fade','150ms / 150ms','Opacity'],
 ['popup','Popup','250ms / 150ms','Scale 0.97, origin theo trigger'],
 ['dialog','Dialog','350ms / 200ms','Scale 0.98, fade'],
 ['drawer','Drawer','450ms / 200ms','Slide từ phải'],
 ['expand','Expand / Collapse','200ms / 150ms','Chiều cao demo; Accordion thực tế mở tức thì'],
];
function PatternCard({pattern}){const [open,setOpen]=useState(false);const [type,label,timing,note]=pattern;return <section className="motion-demo"><h3>{label}</h3><p>{timing} · {note}</p><div className="motion-stage" data-pattern={type} data-open={open}><div className="motion-object" aria-hidden="true"><div/><div/><div/></div></div><Button size="sm" variant="outline-neutral" onClick={()=>setOpen(v=>!v)} aria-pressed={open}>{open?'Đóng':'Mở'} {label}</Button></section>;}
function Playground({reducedOnly=false}){const [slow,setSlow]=useState(false),[reduce,setReduce]=useState(reducedOnly);return <Shell title={reducedOnly?'Reduced Motion':'Motion Patterns'} description={reducedOnly?'So sánh chế độ giảm chuyển động. Thiết lập hệ điều hành luôn được ưu tiên.':'Mẫu tương tác có thể đảo chiều; dùng các token motion đã chốt.'}><div className="motion-controls"><Checkbox checked={slow} onChange={e=>setSlow(e.target.checked)}>Chậm 10×</Checkbox><Checkbox checked={reduce} onChange={e=>setReduce(e.target.checked)}>Giảm chuyển động</Checkbox></div><div className="motion-demo-grid" data-slow={slow} data-reduced={reduce}><section className="motion-demo"><h3>Press</h3><p>150ms · scale 0.96</p><div className="motion-stage"><button type="button" className="motion-press">Nhấn giữ</button></div></section>{patterns.map(p=><PatternCard key={p[0]} pattern={p}/>)}</div><p className="motion-note">Pattern demo minh họa cả vào và ra. Dialog, Drawer và popup thực tế đóng ngay để giữ nguyên quản lý focus và vòng đời native.</p></Shell>;}
export const Patterns=meta.story({name:'Motion Patterns',render:()=> <Playground/>});
function Examples(){const [dialog,setDialog]=useState(false),[drawer,setDrawer]=useState(false),[date,setDate]=useState(null),[checked,setChecked]=useState(false),[loading,setLoading]=useState(false);return <Shell title="Component Examples" description="Component thực tế đang dùng trong GK Rentkit."><div className="motion-demo-grid"><section className="motion-demo"><h3>Button / Loading</h3><Button onClick={()=>setLoading(v=>!v)}>{loading?'Dừng loading':'Bật loading'}</Button><Button loading={loading}>Lưu thay đổi</Button><Skeleton width="75%"/></section><section className="motion-demo"><h3>Dialog & Drawer</h3><Button onClick={()=>setDialog(true)}>Mở Dialog</Button><Button variant="outline-neutral" onClick={()=>setDrawer(true)}>Mở Drawer</Button></section><section className="motion-demo"><h3>Date Picker</h3><DatePicker label="Ngày bắt đầu" value={date} onChange={setDate}/></section><section className="motion-demo"><h3>Accordion & Checkbox</h3><Accordion title="Thông tin phòng" variant="outline"><p>Phòng Standard</p></Accordion><Checkbox checked={checked} onChange={e=>setChecked(e.target.checked)}>Đã đăng ký</Checkbox></section></div>{dialog&&<Dialog size="sm" title="Dialog" onClose={()=>setDialog(false)}><p>Scale nhẹ, fade và focus vào tiêu đề.</p><DialogFooter><Button onClick={()=>setDialog(false)}>Đóng</Button></DialogFooter></Dialog>}{drawer&&<Drawer title="Drawer" onClose={()=>setDrawer(false)}><DrawerBody><p>Slide vào từ bên phải.</p></DrawerBody></Drawer>}</Shell>;}
export const ComponentExamples=meta.story({name:'Component Examples',render:()=> <Examples/>});
export const ReducedMotion=meta.story({name:'Reduced Motion',render:()=> <Playground reducedOnly/>});
