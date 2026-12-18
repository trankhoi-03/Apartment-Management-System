import { useState, useRef, useLayoutEffect } from 'react';
import { SquaresFourIcon, BuildingsIcon, UsersIcon, ReceiptIcon, WarningIcon, UserIcon, ArrowsLeftRightIcon, ChartBarIcon, HouseIcon, CaretUpDownIcon, GearIcon, SignOutIcon } from '@phosphor-icons/react';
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

/* White-only interaction study. No product routing or account actions. */
function WhiteMotionSidebar({collapsed,active,onSelect}) {
  const [open,setOpen]=useState(false);
  const [notice,setNotice]=useState('');
  const [offset,setOffset]=useState(0);
  const group=useRef(null);
  const trigger=useRef(null);
  useLayoutEffect(()=>{
    const el=group.current;
    if(!el)return;
    const measure=()=>{const row=el.children[active];if(row)setOffset(row.offsetTop+(row.offsetHeight-24)/2);};
    measure();
    const observer=new ResizeObserver(measure);observer.observe(el);
    return ()=>observer.disconnect();
  },[active]);
  return <div className="gk-white-study" data-collapsed={collapsed} style={{width:collapsed?64:240}}>
    <div className="gk-white-brand"><HouseIcon size={28} aria-hidden="true"/>{!collapsed&&'GK Rentkit'}</div>
    <div className="gk-white-divider"/>
    <div className="gk-white-items" ref={group} role="group" aria-label={collapsed?'Collapsed navigation':'Expanded navigation'}>
      {items.map(([label,Icon],i)=><button key={label} type="button" className="gk-white-item" aria-label={label} title={collapsed?label:undefined} aria-pressed={active===i} onClick={()=>onSelect(i)}>
        <Icon className="gk-white-icon" size={20} weight="regular" aria-hidden="true"/>{!collapsed&&<span>{label}</span>}
      </button>)}
      <span className="gk-white-indicator" aria-hidden="true" style={{transform:'translateY('+offset+'px)'}}/>
    </div>
    <div className="gk-white-spacer"/>
    <div className="gk-white-account" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus();}}}>
      <button ref={trigger} className="gk-white-account-trigger" type="button" aria-label="Tài khoản quản lý" aria-expanded={open} onClick={()=>{setOpen(!open);setNotice('');}}>
        <span className="gk-white-avatar"><UserIcon size={20} weight="regular" aria-hidden="true"/></span>
        {!collapsed&&<><span className="gk-white-account-label"><strong>Quản lý</strong><small>GK Rentkit</small></span><CaretUpDownIcon size={16} aria-hidden="true"/></>}
      </button>
      {open&&<div className="gk-white-account-panel" role="group" aria-label="Thao tác tài khoản">
        <button type="button" onClick={()=>{setNotice('Cài đặt — thao tác minh họa');setOpen(false);trigger.current?.focus();}}><GearIcon size={20} aria-hidden="true"/>Cài đặt</button>
        <button type="button" onClick={()=>{setNotice('Đăng xuất — thao tác minh họa');setOpen(false);trigger.current?.focus();}}><SignOutIcon size={20} aria-hidden="true"/>Đăng xuất</button>
      </div>}
      <span role="status" className="gk-white-sr">{notice}</span>
    </div>
  </div>;
}
function WhiteMotion() {
  const [active,setActive]=useState(0);
  return <section lang="vi" style={{padding:24,background:'var(--color-bg-canvas)',minHeight:'100vh',fontFamily:'var(--type-body-md-family)',color:'var(--color-text-primary)'}}>
    <style>{`
      .gk-white-study{position:relative;display:flex;flex-direction:column;min-height:600px;max-width:100%;background:var(--color-bg-surface);border:1px solid var(--color-border-subtle);border-radius:12px;isolation:isolate}
      .gk-white-study:before{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:0 4px 16px rgb(0 0 0 / .08);opacity:0;pointer-events:none;transition:opacity 150ms ease;z-index:-1}
      .gk-white-brand{display:flex;align-items:center;gap:12px;padding:20px;color:var(--color-accent-solid);font-size:18px;font-weight:600}
      .gk-white-divider{border-top:1px solid var(--color-border-subtle);margin:0 20px 24px}
      .gk-white-items{position:relative}
      .gk-white-item{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:12px 20px;text-align:left;font:inherit;font-size:14px;line-height:20px;font-weight:500;color:var(--color-text-secondary);border:0;background:transparent;cursor:pointer;position:relative;isolation:isolate}
      .gk-white-item:before{content:"";position:absolute;inset:2px 8px;border:1px solid var(--color-border-subtle);border-radius:8px;background:var(--color-bg-subtle);opacity:0;transition:opacity 150ms ease;z-index:-1}
      .gk-white-item[aria-pressed=true]{color:var(--color-accent-solid);font-weight:600}
      .gk-white-item[aria-pressed=true]:before{background:color-mix(in srgb,var(--primitive-color-brand-250) 30%,var(--color-bg-surface));opacity:1}
      .gk-white-icon{flex-shrink:0;opacity:.6;transition:transform 150ms ease}
      .gk-white-indicator{position:absolute;right:0;top:0;width:3px;height:24px;border-radius:2px;background:var(--color-accent-solid);transition:transform 180ms cubic-bezier(.77,0,.175,1);pointer-events:none}
      .gk-white-spacer{flex:1;min-height:48px}
      .gk-white-account{position:relative;margin:8px}
      .gk-white-account-trigger{display:flex;align-items:center;gap:8px;width:100%;padding:8px;min-height:44px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--color-text-secondary);text-align:left;cursor:pointer;font:inherit}
      .gk-white-account-trigger[aria-expanded=true]{border-color:var(--color-border-subtle);background:var(--color-bg-surface-hover)}
      .gk-white-avatar{display:grid;place-items:center;width:32px;height:32px;flex-shrink:0;border:1px solid var(--color-border-subtle);border-radius:50%;background:var(--color-bg-subtle)}
      .gk-white-account-label{display:flex;flex-direction:column;flex:1;font-size:14px;line-height:20px}.gk-white-account-label strong{font-weight:600;color:var(--color-text-primary)}.gk-white-account-label small{font-size:12px}
      .gk-white-account-panel{position:absolute;bottom:calc(100% + 8px);left:0;width:200px;max-width:calc(100vw - 48px);padding:4px;border:1px solid var(--color-border-subtle);border-radius:8px;background:var(--color-bg-surface);box-shadow:0 4px 16px rgb(0 0 0 / .08);z-index:3;transform-origin:bottom left;animation:gk-white-enter 180ms cubic-bezier(.23,1,.32,1)}
      .gk-white-account-panel button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:8px;border:0;border-radius:4px;background:transparent;color:var(--color-text-primary);font:inherit;font-size:14px;cursor:pointer}
      .gk-white-study button:focus-visible{outline:2px solid var(--color-focus-ring);outline-offset:-2px}
      .gk-white-study[data-collapsed=true] .gk-white-brand,.gk-white-study[data-collapsed=true] .gk-white-item,.gk-white-study[data-collapsed=true] .gk-white-account-trigger{justify-content:center;padding-inline:0}
      .gk-white-study[data-collapsed=true] .gk-white-icon{opacity:1}
      .gk-white-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      @keyframes gk-white-enter{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:scale(1)}}
      @media(hover:hover) and (pointer:fine){.gk-white-study:hover:before{opacity:1}.gk-white-item:not([aria-pressed=true]):hover:before{opacity:1}.gk-white-item:not([aria-pressed=true]):hover .gk-white-icon{transform:scale(1.1)}.gk-white-account-trigger:hover{border-color:var(--color-border-subtle)}.gk-white-account-panel button:hover{background:var(--color-bg-surface-hover)}}
      @media(prefers-reduced-motion:reduce){.gk-white-study *, .gk-white-study:before,.gk-white-item:before{transition:none!important;animation:none!important}.gk-white-icon{transform:none!important}}
    `}</style>
    <h2 style={{fontSize:24,fontWeight:600}}>White — Interaction study</h2>
    <p style={{marginBlock:'8px 24px'}}>Expanded 60% · Collapsed 100% · Tài khoản chỉ minh họa, không đăng xuất thật.</p>
    <div style={{display:'flex',flexWrap:'wrap',gap:20,alignItems:'flex-start'}}><WhiteMotionSidebar active={active} onSelect={setActive} collapsed={false}/><WhiteMotionSidebar active={active} onSelect={setActive} collapsed/></div>
  </section>;
}
export const WhiteInteraction = meta.story({name:'White Interaction',render:()=> <WhiteMotion/>});
