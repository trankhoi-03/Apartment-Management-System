import { useState, useRef, useLayoutEffect } from 'react';
import { SquaresFourIcon, BuildingsIcon, UsersIcon, ReceiptIcon, WarningIcon, UserIcon, ArrowsLeftRightIcon, ChartBarIcon, HouseIcon, CaretUpDownIcon, GearIcon, SignOutIcon, CaretLeftIcon, CaretRightIcon, CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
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
function CompareSidebar({collapsed:initialCollapsed,active,onSelect,theme,opacity}) {
  const [collapsed,setCollapsed]=useState(initialCollapsed);
  const [name,bg,fg,selected,overlay]=theme;
  const [collapsed,setCollapsed]=useState(initialCollapsed);
  const light=name==="White"||name==="Light Neutral";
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
  },[active,collapsed]);
  return <div className="gk-nav-study" data-collapsed={collapsed} style={{width:collapsed?64:240,"--nav-bg":palette(bg),"--nav-fg":palette(fg),"--nav-selected":palette(selected),"--nav-border":palette(name==="Brand"?"brand-300":name==="Dark Neutral"?"neutral-700":"neutral-200"),"--nav-hover":name==="White"?palette("neutral-100"):light?palette("neutral-200"):"color-mix(in srgb, "+palette(overlay)+" 15%, "+palette(bg)+")","--nav-active":"color-mix(in srgb, "+palette(overlay)+" "+opacity+"%, "+palette(bg)+")","--nav-primary":light?"var(--color-text-primary)":palette(selected),"--nav-hover-shadow":light?"0 4px 16px rgb(0 0 0 / .08)":"0 8px 24px rgb(0 0 0 / .32), 0 2px 8px rgb(0 0 0 / .20)"}}>
    <div className="gk-nav-brand"><HouseIcon size={28} aria-hidden="true"/>{!collapsed&&<span>GK Rentkit</span>}<button type="button" className="gk-nav-toggle" aria-expanded={!collapsed} aria-label={collapsed?'Mở rộng sidebar':'Thu gọn sidebar'} title={collapsed?'Mở rộng sidebar':'Thu gọn sidebar'} onClick={()=>{setOpen(false);setCollapsed(v=>!v);}}>{collapsed?<CaretRightIcon size={20} weight="regular" aria-hidden="true"/>:<CaretLeftIcon size={20} weight="regular" aria-hidden="true"/>}</button></div>
    <div className="gk-nav-divider"/>
    <div className="gk-nav-items" ref={group} role="group" aria-label={name+(collapsed?' Collapsed':' Expanded')}>
      {items.map(([label,Icon],i)=><button key={label} type="button" className="gk-nav-item" aria-label={label} title={collapsed?label:undefined} aria-pressed={active===i} onClick={()=>onSelect(i)}>
        <Icon className="gk-nav-icon" size={20} weight="regular" aria-hidden="true"/>{!collapsed&&<span>{label}</span>}
      </button>)}
      <span className="gk-nav-indicator" aria-hidden="true" style={{transform:'translateY('+offset+'px)'}}/>
    </div>
    <div className="gk-nav-spacer"/>
    <div className="gk-nav-account" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus();}}}>
      <button ref={trigger} className="gk-nav-account-trigger" type="button" aria-label="Tài khoản quản lý" aria-expanded={open} onClick={()=>{setOpen(!open);setNotice('');}}>
        <span className="gk-nav-avatar"><UserIcon size={20} weight="regular" aria-hidden="true"/></span>
        {!collapsed&&<><span className="gk-nav-account-label"><strong>Quản lý</strong><small>GK Rentkit</small></span><CaretUpDownIcon size={16} aria-hidden="true"/></>}
      </button>
      {open&&<div className="gk-nav-account-panel" role="group" aria-label="Thao tác tài khoản">
        <button type="button" onClick={()=>{setNotice('Cài đặt — thao tác minh họa');setOpen(false);trigger.current?.focus();}}><GearIcon size={20} aria-hidden="true"/>Cài đặt</button>
        <button type="button" onClick={()=>{setNotice('Đăng xuất — thao tác minh họa');setOpen(false);trigger.current?.focus();}}><SignOutIcon size={20} aria-hidden="true"/>Đăng xuất</button>
      </div>}
      <span role="status" className="gk-nav-sr">{notice}</span>
    </div>
  </div>;
}
function Exploration() {
  const [active,setActive]=useState(0);
  const [opacity,setOpacity]=useState(30);
  return <section lang="vi" style={{padding:24,background:'var(--color-bg-canvas)',minHeight:'100vh',fontFamily:'var(--type-body-md-family)',color:'var(--color-text-primary)'}}>
    <style>{`
      .gk-nav-study{position:relative;display:flex;flex-direction:column;min-height:600px;max-width:100%;background:var(--nav-bg);border:1px solid var(--nav-border);border-radius:12px;isolation:isolate}
      .gk-nav-study:before{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:var(--nav-hover-shadow);opacity:0;pointer-events:none;transition:opacity 150ms ease;z-index:-1}
      .gk-nav-brand{display:flex;align-items:center;gap:12px;padding:20px;color:var(--nav-selected);font-size:18px;font-weight:600}
      .gk-nav-brand>svg{flex-shrink:0}.gk-nav-brand>span{flex:1;white-space:nowrap}.gk-nav-toggle{display:grid;place-items:center;flex-shrink:0;width:32px;height:32px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--nav-selected);cursor:pointer}.gk-nav-study[data-collapsed=true] .gk-nav-brand{flex-direction:column;gap:8px;padding-block:8px}.gk-nav-study:not([data-collapsed=true]) .gk-nav-brand{gap:8px;padding-inline:12px}.gk-nav-toggle{display:grid;place-items:center;flex-shrink:0;width:32px;height:32px;margin-left:auto;border:1px solid var(--nav-border);border-radius:8px;background:var(--nav-bg);color:var(--nav-selected);cursor:pointer}
      .gk-nav-study[data-collapsed=true] .gk-nav-toggle{position:absolute;left:calc(100% + 4px);top:18px;margin:0;z-index:4}
      @media(hover:hover) and (pointer:fine){.gk-nav-toggle:hover{background:var(--nav-hover)}}
      .gk-nav-divider{border-top:1px solid var(--nav-border);margin:0 20px 24px}
      .gk-nav-items{position:relative}
      .gk-nav-item{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:12px 20px;text-align:left;font:inherit;font-size:14px;line-height:20px;font-weight:500;color:var(--nav-fg);border:0;background:transparent;cursor:pointer;position:relative;isolation:isolate}
      .gk-nav-item:before{content:"";position:absolute;inset:2px 8px;border:1px solid var(--nav-border);border-radius:8px;background:var(--nav-hover);opacity:0;transition:opacity 150ms ease;z-index:-1}
      .gk-nav-item[aria-pressed=true]{color:var(--nav-selected);font-weight:600}
      .gk-nav-item[aria-pressed=true]:before{background:var(--nav-active);opacity:1}
      .gk-nav-icon{flex-shrink:0;opacity:.6;transition:transform 150ms ease}
      .gk-nav-indicator{position:absolute;right:0;top:0;width:3px;height:24px;border-radius:2px;background:var(--nav-selected);transition:transform 180ms cubic-bezier(.77,0,.175,1);pointer-events:none}
      .gk-nav-spacer{flex:1;min-height:48px}
      .gk-nav-account{position:relative;margin:8px}
      .gk-nav-account-trigger{display:flex;align-items:center;gap:8px;width:100%;padding:8px;min-height:44px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--nav-fg);text-align:left;cursor:pointer;font:inherit}
      .gk-nav-account-trigger[aria-expanded=true]{border-color:var(--nav-border);background:var(--nav-hover)}
      .gk-nav-avatar{display:grid;place-items:center;width:32px;height:32px;flex-shrink:0;border:1px solid var(--nav-border);border-radius:50%;background:var(--nav-hover)}
      .gk-nav-account-label{display:flex;flex-direction:column;flex:1;font-size:14px;line-height:20px}.gk-nav-account-label strong{font-weight:600;color:var(--nav-primary)}.gk-nav-account-label small{font-size:12px}
      .gk-nav-account-panel{position:absolute;bottom:calc(100% + 8px);left:0;width:200px;max-width:calc(100vw - 48px);padding:4px;border:1px solid var(--nav-border);border-radius:8px;background:var(--nav-bg);box-shadow:0 4px 16px rgb(0 0 0 / .08);z-index:3;transform-origin:bottom left;animation:gk-nav-enter 180ms cubic-bezier(.23,1,.32,1)}
      .gk-nav-account-panel button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:8px;border:0;border-radius:4px;background:transparent;color:var(--nav-primary);font:inherit;font-size:14px;cursor:pointer}
      .gk-nav-study button:focus-visible{outline:2px solid var(--nav-selected);outline-offset:-2px}
      .gk-nav-study[data-collapsed=true] .gk-nav-brand,.gk-nav-study[data-collapsed=true] .gk-nav-item,.gk-nav-study[data-collapsed=true] .gk-nav-account-trigger{justify-content:center;padding-inline:0}
      .gk-nav-study[data-collapsed=true] .gk-nav-icon{opacity:1}
      .gk-nav-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      @keyframes gk-nav-enter{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:scale(1)}}
      @media(hover:hover) and (pointer:fine){.gk-nav-study:hover:before{opacity:1}.gk-nav-toggle:hover{border-color:var(--nav-border);background:var(--nav-hover)}.gk-nav-item:not([aria-pressed=true]):hover:before{opacity:1}.gk-nav-item:not([aria-pressed=true]):hover .gk-nav-icon{transform:scale(1.1)}.gk-nav-account-trigger:hover{border-color:var(--nav-border)}.gk-nav-account-panel button:hover{background:var(--nav-hover)}}
      @media(prefers-reduced-motion:reduce){.gk-nav-study *, .gk-nav-study:before,.gk-nav-item:before{transition:none!important;animation:none!important}.gk-nav-icon{transform:none!important}}
    `}</style>
    <h2 style={{fontSize:24,fontWeight:600}}>Navigation — Color Exploration</h2>
    <p style={{marginBlock:'8px 24px'}}>Expanded 60% · Collapsed 100% · Tài khoản chỉ minh họa, không đăng xuất thật.</p>
    <label style={{display:'flex',alignItems:'center',gap:12,marginBlock:20}}>Active opacity: {opacity}% <input type="range" min="0" max="60" step="5" value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/></label>
    <div style={{display:'flex',flexWrap:'wrap',gap:24,alignItems:'flex-start'}}>{themes.map(theme=><article key={theme[0]} style={{maxWidth:'100%'}}><h3 style={{fontSize:14,fontWeight:600,marginBottom:8}}>{theme[0]}</h3><div style={{display:'flex',flexWrap:'wrap',gap:44,alignItems:'flex-start'}}>{[false,true].map(collapsed=><CompareSidebar key={String(collapsed)} theme={theme} opacity={opacity} active={active} onSelect={setActive} collapsed={collapsed}/>)}</div></article>)}</div>
  </section>;
}
export const Compare = meta.story({name:'Compare',render:()=> <Exploration/>});
