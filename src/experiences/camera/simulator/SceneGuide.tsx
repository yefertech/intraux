import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, useReducedMotion } from 'motion/react'
import { InstrumentIcon } from './InstrumentIcons'
import type { GuideStep, Recipe } from './presets'
type Rect={left:number;top:number;width:number;height:number}
export function SceneGuide({recipe,steps,index,onClose,onPrevious,onNext,onApply}:{recipe:Recipe;steps:GuideStep[];index:number;onClose:()=>void;onPrevious:()=>void;onNext:()=>void;onApply:()=>void}){
  const step=steps[index],reduced=useReducedMotion()
  const [rect,setRect]=useState<Rect|null>(null)
  const [viewport,setViewport]=useState({w:window.innerWidth,h:window.innerHeight})
  const dialog=useRef<HTMLDivElement>(null)
  const [height,setHeight]=useState(295)
  useLayoutEffect(()=>{
    const target=document.querySelector<HTMLElement>(step.target)
    if(!target){setRect(null);return}
    target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
    const measure=()=>{
      const r=target.getBoundingClientRect(),panel=target.closest('.sim-panel-reading')?.getBoundingClientRect()
      const left=Math.max(0,r.left-5,panel?panel.left:0),top=Math.max(0,r.top-5,panel?panel.top:0)
      const right=Math.min(window.innerWidth,r.right+5,panel?panel.right:window.innerWidth),bottom=Math.min(window.innerHeight,r.bottom+5,panel?panel.bottom:window.innerHeight)
      setRect(right>left&&bottom>top?{left,top,width:right-left,height:bottom-top}:null)
      setViewport({w:window.innerWidth,h:window.innerHeight})
    }
    measure()
    const observer=new ResizeObserver(measure);observer.observe(target)
    window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true)
    return ()=>{observer.disconnect();window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true)}
  },[index,step.target])
  useLayoutEffect(()=>{if(!dialog.current)return;const node=dialog.current;const ro=new ResizeObserver(()=>setHeight(node.getBoundingClientRect().height));ro.observe(node);return()=>ro.disconnect()},[])
  useEffect(()=>{dialog.current?.focus({preventScroll:true})},[index])
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();onClose()}};window.addEventListener('keydown',key,true);return()=>window.removeEventListener('keydown',key,true)},[onClose])
  const width=Math.min(345,viewport.w-24)
  const left=rect?Math.max(12,Math.min(viewport.w-width-12,rect.left>=width+24?rect.left-width-14:rect.left+rect.width+14<=viewport.w-width-12?rect.left+rect.width+14:rect.left)):12
  const horizontal=rect&&(left+width<=rect.left-4||left>=rect.left+rect.width+4)
  const top=rect?Math.max(12,Math.min(viewport.h-height-12,horizontal?rect.top:rect.top+rect.height+12+height<=viewport.h?rect.top+rect.height+12:rect.top-height-12)):Math.max(12,(viewport.h-height)/2)
  return createPortal(<div className="scene-guide-root">
    {rect?<div className="scene-guide-spot" style={rect}/>:<div className="scene-guide-dim"/>}
    <motion.div ref={dialog} tabIndex={-1} role="dialog" aria-label="Guía fotográfica" className="scene-guide-dialog" style={{left,top,width}} initial={reduced?false:{opacity:0,scale:.98}} animate={{opacity:1,scale:1}} transition={{duration:.16}}>
      <header><span><InstrumentIcon name={recipe.scene} size={19}/>{recipe.title}</span><button type="button" aria-label="Cerrar guía" onClick={onClose}>×</button></header>
      <div className="scene-guide-progress" aria-label={'Paso '+(index+1)+' de '+steps.length}>{steps.map((_,i)=><i key={i} data-done={i<=index}/>)}</div>
      <small className="scene-guide-count">PASO {index+1} / {steps.length}</small>
      <h2><InstrumentIcon name={step.icon} size={22}/>{step.title}</h2>
      <strong className="scene-guide-value">{step.value}</strong>
      <p>{step.why}</p>
      {step.patch&&<button type="button" className="scene-guide-apply" onClick={onApply}><InstrumentIcon name="check" size={17}/> Aplicar este ajuste</button>}
      <footer><button type="button" onClick={onPrevious} disabled={index===0}>Anterior</button><button type="button" onClick={onNext}>{index===steps.length-1?'Finalizar':'Siguiente'} <InstrumentIcon name="arrow" size={15}/></button></footer>
    </motion.div>
  </div>,document.body)
}
