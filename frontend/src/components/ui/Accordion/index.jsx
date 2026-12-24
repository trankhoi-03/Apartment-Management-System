import { useId, useState } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';
import './Accordion.css';

/** Native disclosure button; the custom variant supports composite headers without changing their layout. */
export function AccordionTrigger({ expanded, controls, children, className='', variant='plain', size='sm', ...props }) {
  return <button {...props} type="button" className={`gk-accordion-trigger ${className}`.trim()} data-variant={variant} data-size={size} aria-expanded={expanded} aria-controls={controls}>
    {variant==='custom'?children:<span className="gk-accordion-label">{children}</span>}
    <span className="gk-accordion-caret" aria-hidden="true"><CaretDownIcon weight="regular"/></span>
  </button>;
}
export function AccordionPanel({ expanded, children, className='', ...props }) {
  return <div {...props} className={`gk-accordion-panel ${className}`.trim()} hidden={!expanded}>{children}</div>;
}
/** Independent sections, uncontrolled by default. Children remain mounted to preserve form input state. */
export function Accordion({ title, children, defaultOpen=false, open, onOpenChange, disabled=false, variant='plain', size='sm', headingLevel=3, className='', triggerClassName='', panelClassName='', label }) {
  const id=useId(),[internal,setInternal]=useState(defaultOpen);
  const expanded=open??internal;
  const Heading=headingLevel?`h${headingLevel}`:'div';
  return <section className={`gk-accordion ${className}`.trim()} data-variant={variant} aria-label={label}>
    <Heading className="gk-accordion-heading"><AccordionTrigger size={size} variant={variant} className={triggerClassName} expanded={expanded} controls={id} disabled={disabled} onClick={()=>{setInternal(!expanded);onOpenChange?.(!expanded);}}>{title}</AccordionTrigger></Heading>
    <AccordionPanel id={id} expanded={expanded} className={panelClassName}>{children}</AccordionPanel>
  </section>;
}
