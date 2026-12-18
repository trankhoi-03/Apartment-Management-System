import { useState } from 'react';
import { SquaresFourIcon, BuildingsIcon, UsersIcon, ReceiptIcon, WarningIcon, UserIcon, ArrowsLeftRightIcon, ChartBarIcon, HouseIcon } from '@phosphor-icons/react';
import preview from '../../../../.storybook/preview';

const meta = preview.meta({ title: 'Components/Navigation/Color Exploration', parameters: { layout: 'fullscreen', controls: { disable: true } } });
const palette = name => 'var(--primitive-color-' + name + ')';
const themes = [
  ['Brand','brand-400','brand-100','neutral-white','brand-300'],
  ['Dark Neutral','neutral-900','neutral-300','neutral-white','neutral-500'],
  ['White','neutral-white','neutral-600','brand-400','brand-250'],
  ['Light Neutral','neutral-100','neutral-600','brand-500','brand-250'],
];
const items = [
  ['Tổng quan vận hành', SquaresFourIcon], ['Phòng và Hợp đồng', BuildingsIcon],
  ['Khách thuê', UsersIcon], ['Hóa đơn', ReceiptIcon], ['Sự cố', WarningIcon],
  ['Nhân viên', UserIcon], ['Giao dịch', ArrowsLeftRightIcon], ['Phân tích tài chính', ChartBarIcon],
];
// Story-local palette mappings for exploration only; no shared token changes.
function Exploration() {
  const [active, setActive] = useState(0);
  const [opacity, setOpacity] = useState(30);
  return <section lang="vi" style={{padding:20,fontFamily:'var(--type-body-md-family)',color:'var(--color-text-primary)',background:'var(--color-bg-canvas)',minHeight:'100vh'}}>
    <style>{'.gk-nav-explore button:focus-visible{outline:2px solid currentColor;outline-offset:-4px}@media(hover:hover){.gk-nav-explore button:not([aria-pressed=true]):hover{background:var(--explore-hover)!important}}'}</style>
    <h2 style={{fontSize:24,fontWeight:600,marginBottom:8}}>Navigation — Color Exploration</h2>
    <p>Chọn một mục để đồng bộ Active trên cả tám sidebar (Expanded 60%, Collapsed 100%). Đây là prototype, không phải điều hướng sản phẩm.</p>
    <label style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap',marginBlock:20}}>Active opacity: {opacity}% <input type="range" min="0" max="60" step="5" value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/></label>
    <div style={{display:'flex',flexWrap:'wrap',gap:16}}>
      {themes.flatMap(theme => [false, true].map(collapsed => [...theme, collapsed])).map(([name,bg,fg,selected,overlay,collapsed])=>{
        const activeBg = 'color-mix(in srgb, '+palette(overlay)+' '+opacity+'%, '+palette(bg)+')';
        return <article key={name+collapsed} style={{width:collapsed?64:240,maxWidth:'100%'}}>
          <h3 style={{fontSize:14,fontWeight:600,marginBottom:8}}>{collapsed? "64px":name}</h3>
          <div className="gk-nav-explore" style={{background:palette(bg),color:palette(fg),borderRadius:12,overflow:'hidden',border:'1px solid var(--color-border-subtle)',minHeight:600,display:'flex',flexDirection:'column','--explore-hover':'color-mix(in srgb, '+palette(overlay)+' 15%, '+palette(bg)+')'}}>
            <div style={{display:'flex',alignItems:'center',gap:12,padding:collapsed?"20px 0":20,justifyContent:collapsed?"center":"flex-start",color:palette(selected),fontSize:18,fontWeight:600}}><HouseIcon size={28} aria-hidden="true"/>{!collapsed&&"GK Rentkit"}</div>
            <div style={{marginInline:20,borderTop:'1px solid currentColor',opacity:.2,marginBottom:24}}/>
            <div role="group" aria-label={name+(collapsed?' Collapsed':' Expanded')+' — chọn trang'}>
              {items.map(([label,Icon],i)=><button key={label} type="button" aria-pressed={active===i} aria-label={label} title={collapsed?label:undefined} onClick={()=>setActive(i)} style={{width:'100%',display:'flex',alignItems:'center',gap:8,minHeight:44,padding:collapsed?'12px 0':'12px 20px',justifyContent:collapsed?'center':'flex-start',position:'relative',textAlign:'left',fontFamily:'inherit',fontSize:14,lineHeight:1.5,fontWeight:active===i?600:500,color:palette(active===i?selected:fg),background:active===i?activeBg:'transparent',border:0,cursor:'pointer'}}>
                <Icon size={20} weight="regular" aria-hidden="true" style={{flexShrink:0,opacity:collapsed?1:.6}}/>{!collapsed&&<span style={{overflowWrap:'anywhere'}}>{label}</span>}
                {active===i&&<span aria-hidden="true" style={{position:'absolute',right:0,top:'50%',transform:'translateY(-50%)',width:3,height:24,borderRadius:2,background:'currentColor'}}/>}
              </button>)}
            </div>
            <div style={{flex:1,minHeight:48}}/>
            <div style={{marginInline:20,borderTop:'1px solid currentColor',opacity:.2}}/>
            <div style={{display:'flex',alignItems:'center',gap:12,padding:collapsed?"20px 0":20,justifyContent:collapsed?"center":"flex-start"}}><UserIcon size={24} aria-hidden="true"/>{!collapsed&&<div><div style={{fontWeight:600,color:palette(selected)}}>Quản lý</div><div style={{fontSize:12}}>GK Rentkit</div></div>}</div>
          </div>
        </article>;
      })}
    </div>
  </section>;
}
export const Compare = meta.story({ name: 'Compare', render: () => <Exploration/> });
