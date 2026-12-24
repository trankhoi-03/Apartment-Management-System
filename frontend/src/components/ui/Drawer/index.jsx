import {useLayoutEffect, useRef} from 'react';
import {Dialog} from '../Dialog';
import './Drawer.css';

/** Right-side modal. Mount while open; Dialog owns keyboard dismissal and focus. */
export function Drawer({size='sm', className='', children, ...props}){
  return <Dialog {...props} className={`gk-drawer gk-motion-drawer gk-drawer--${size} ${className}`.trim()} closeSize="md">{children}</Dialog>;
}

/** Single scrolling content column; account for the actual native scrollbar. */
export function DrawerBody({className='', children, compact=false}){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const body=ref.current;
    const sync=()=>body.style.setProperty('--drawer-scrollbar-width',Math.max(0,body.offsetWidth-body.clientWidth)+'px');
    sync();
    const observer=new ResizeObserver(sync);
    observer.observe(body);
    return ()=>observer.disconnect();
  },[]);
  return <div ref={ref} className={`gk-drawer__scroll ${className}`.trim()} data-compact={compact||undefined}>{children}</div>;
}

export function DrawerFooter({className='', children}){
  return <footer className={`gk-drawer__footer ${className}`.trim()}>{children}</footer>;
}
