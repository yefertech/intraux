import { useId, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { InstrumentIcon } from './InstrumentIcons'
import type { Glyph } from './InstrumentIcons'
export interface Choice<T extends string|number>{value:T;label:string;icon?:Glyph;detail?:string}
export function InstrumentPicker<T extends string|number>({label,icon,value,options,onChange,disabled=false,wide=false}:{label:string;icon:Glyph;value:T;options:readonly Choice<T>[];onChange:(value:T)=>void;disabled?:boolean;wide?:boolean}){
  const [open,setOpen]=useState(false),id=useId(),reduced=useReducedMotion()
  const current=options.find(item=>item.value===value)
  return <div className={'instrument-picker'+(wide?' instrument-wide':'')} onKeyDown={e=>{if(e.key==='Escape'&&open){e.stopPropagation();setOpen(false);document.getElementById(id)?.focus()}}}>
    <button id={id} type="button" className="instrument-trigger" aria-label={label} aria-expanded={open&&!disabled} aria-controls={id+'-options'} disabled={disabled} onClick={()=>setOpen(v=>!v)}>
      <InstrumentIcon name={current?.icon??icon}/><span><small>{label}</small><strong>{current?.label??String(value)}</strong></span><InstrumentIcon name="arrow" size={13}/>
    </button>
    <AnimatePresence initial={false}>{open&&!disabled&&<motion.div id={id+'-options'} className="instrument-options" role="group" aria-label={'Opciones de '+label} initial={reduced?false:{opacity:0,y:-4}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.16}}>
      {options.map(item=><button type="button" key={item.value} aria-pressed={item.value===value} aria-label={item.label} onClick={()=>{onChange(item.value);setOpen(false);document.getElementById(id)?.focus()}}>
        <InstrumentIcon name={item.icon??icon} size={21}/><span>{item.label}{item.detail&&<small>{item.detail}</small>}</span>{item.value===value&&<InstrumentIcon name="check" size={13}/>}
      </button>)}
    </motion.div>}</AnimatePresence>
  </div>
}
