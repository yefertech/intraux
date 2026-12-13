import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Aperture, Box, Layers, RotateCcw, Focus, Orbit, X, ChevronLeft, ChevronRight, ArrowUpRight, Camera } from 'lucide-react'
import { Scene } from '../../engine/rendering/Scene'
import { CameraModel } from './CameraModel'
import { cameraParts } from './manifest'
import { apertureValues, relativeLight } from './optics'
import { partLessons, lightPath } from './learning'
import './workbench.css'
import { CameraSimulator } from './simulator/CameraSimulator'

type Mode = 'explore' | 'anatomy' | 'optics'
type LessonTab = 'function' | 'mechanism' | 'practice'
const modeGuides: Record<Mode, string> = {
  explore: 'Gira la cámara y toca una pieza visible para conocer su función.',
  anatomy: 'Separa las piezas con el deslizador y examina cada componente.',
  optics: 'Cambia el número f y compara la apertura y la entrada de luz.',
}

export function CameraLab({brand}: {brand: ReactNode}) {
  const reduced = useReducedMotion()
  const [mode,setMode] = useState<Mode>('explore')
  const [trying,setTrying]=useState(false)
  const [progress,setProgress] = useState(0)
  const [selected,setSelected] = useState<string|null>(null)
  const [isolated,setIsolated] = useState(false)
  const [rotation,setRotation] = useState(false)
  const [resetKey,setResetKey] = useState(0)
  const [fNumber,setFNumber] = useState(2.8)
  const [tab,setTab] = useState<LessonTab>('function')
  const readingRef=useRef<HTMLDivElement>(null)
  useEffect(()=>{readingRef.current?.scrollTo({top:0})},[selected,tab,mode])
  const part = cameraParts.find(p=>p.id===selected)
  const lesson = part ? partLessons[part.id] : undefined
  const partIndex = cameraParts.findIndex(p=>p.id===selected)
  function select(id: string) {
    setSelected(id)
    setTab('function')
    setIsolated(false)
  }
  function inspect(id: string) {
    select(id)
    if(mode==='explore'){setMode('anatomy');setProgress(1)}
  }
  function stepPart(direction: number) {
    const next=cameraParts[(partIndex+direction+cameraParts.length)%cameraParts.length]
    inspect(next.id)
  }
  function changeMode(next: Mode) {
    setTab('function')
    setMode(next)
    setIsolated(false)
    setSelected(next==='optics'?'aperture':null)
    setProgress(next==='explore'?0:next==='anatomy'?1:0.85)
  }
  function reset() {
    changeMode('explore')
    setRotation(false)
    setFNumber(2.8)
    setResetKey(key=>key+1)
  }
  const light=relativeLight(fNumber)
  if(trying)return <CameraSimulator brand={brand} onExit={next=>{changeMode(next);setTrying(false)}}/>
  return <main className="lab lab-workbench">
    <header className="lab-nav">{brand}<div className="lab-title"><span>EXPERIENCIA 001</span><strong>La cámara fotográfica</strong></div><Link to="/" className="back-link" aria-label="Volver al catálogo"><ArrowLeft size={17}/> <span>Catálogo</span></Link></header>
    <div className="lab-grid">
      <aside className="parts-panel">
        <div className="panel-heading"><h2>Bandeja de piezas <small> / {cameraParts.length}</small></h2><span className="tray-hint">Selecciona una pieza para examinarla</span></div>
        <div className="part-list" aria-label="Componentes de la cámara">{cameraParts.map((p,i)=><button key={p.id} type="button" className={selected===p.id?'part active':'part'} aria-pressed={selected===p.id} onClick={()=>inspect(p.id)}>
          <span className="part-index">{String(i+1).padStart(2,'0')}</span><span><strong>{p.name}</strong><small>{p.system}</small></span><span className="part-dot"/>
        </button>)}</div>
      </aside>
      <section className="viewport" aria-label="Visor tridimensional de la cámara">
        <div className="view-top"><div><span className="eyebrow"><i/> Modelo interactivo</span><h1>{mode==='explore'?'Exploración libre':mode==='anatomy'?'Anatomía de la cámara':'Laboratorio óptico'}</h1></div><span className="view-tag">M—01</span></div>
        <div className="scene-wrap"><Scene resetKey={resetKey} progress={progress} isolated={isolated} autoRotate={rotation&&!reduced} onMiss={()=>{setSelected(null);setIsolated(false)}}>
          <CameraModel progress={progress} selected={selected} isolated={isolated} fNumber={fNumber} onSelect={select}/>
        </Scene></div>
        <svg className="lab-mark" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="#e5ebdf" strokeWidth="1"><path d="M24 2v12m0 20v12M2 24h12m20 0h12"/><circle cx="24" cy="24" r="8"/><circle cx="24" cy="24" r="16" strokeDasharray="2 4"/></g></svg><div className="viewport-tools">
          <button type="button" title="Rotación automática" aria-label="Rotación automática" aria-pressed={rotation} onClick={()=>setRotation(!rotation)}><Orbit size={20}/></button>
          <button type="button" title="Aislar pieza" aria-label="Aislar pieza" aria-pressed={isolated} disabled={!part} onClick={()=>setIsolated(!isolated)}><Focus size={20}/></button>
          <button type="button" title="Restablecer vista" aria-label="Restablecer vista" onClick={reset}><RotateCcw size={20}/></button>
        </div>
        <div className="view-bottom"><span>{modeGuides[mode]}</span><span>{Math.round(progress*100)}% desensamblado</span></div>
      </section>
      <aside className="info-panel" aria-label="Cuaderno de campo">
        <div className="panel-heading notebook-heading"><div><span className="eyebrow">Cuaderno de campo</span><h2>{mode==='optics'?'La entrada de luz':'Forma y función'}</h2></div>{part&&<button className="notebook-close" type="button" aria-label="Cerrar información" onClick={()=>{setSelected(null);setIsolated(false)}}><X size={18}/></button>}</div>
        {mode==='optics'&&<div className="optics optics-instrument">
          <div className="optics-head"><div><span className="eyebrow">Apertura relativa</span><div className="optics-value">f/{fNumber}</div></div><div className="optics-select"><label htmlFor="aperture">Número f</label><select id="aperture" value={fNumber} onChange={e=>{setFNumber(Number(e.target.value));if(selected!=='aperture'){setSelected('aperture');setIsolated(false);setTab('function')}}}>{apertureValues.map(f=><option key={f} value={f}>f/{f}</option>)}</select></div></div>
          <div className="light-meter"><div style={{width:light*100+'%'}}/></div><p>{(light*100).toFixed(1)}% de luz relativa a f/1.4</p><small>Estimación ideal; iluminación, distancia focal y obturación constantes.</small>
        </div>}
        {part&&lesson&&<div className="notebook-part">
          <span className="lesson-number">{String(partIndex+1).padStart(2,'0')} / {part.system}</span>
          <h3>{part.name}</h3>
          <div className="lesson-tabs" aria-label="Información del componente">
            {([{id:'function',name:'Función'},{id:'mechanism',name:'Mecanismo'},{id:'practice',name:'En práctica'}] as const).map(t=><button type="button" key={t.id} aria-pressed={tab===t.id} onClick={()=>setTab(t.id)}>{t.name}</button>)}
          </div>
        </div>}
        <div className="notebook-reading" ref={readingRef} tabIndex={0} aria-label="Explicación del componente">
          <AnimatePresence mode="wait" initial={false}>
          {part&&lesson?<motion.div key={part.id+'-'+tab} initial={reduced?false:{opacity:0,y:5}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0}} transition={{duration:.16}} className="part-detail">
            {tab==='function'&&<><p>{part.description}</p><div className="lesson-section"><span>Por qué importa</span><p>{part.fact}</p></div><div className="lesson-section related-parts"><span>Se relaciona con</span>{lesson.related.map(id=>{const related=cameraParts.find(p=>p.id===id);return related?<button type="button" key={id} onClick={()=>inspect(id)}>{related.name}<ArrowUpRight size={13}/></button>:null})}</div></>}
            {tab==='mechanism'&&<><div className="lesson-section"><span>Cómo funciona</span><p>{lesson.mechanism}</p></div><div className="lesson-section"><span>Observa en el modelo</span><p>{lesson.observation}</p></div></>}
            {tab==='practice'&&<><div className="lesson-section"><span>Ejemplo fotográfico</span><p>{lesson.example}</p></div><div className="lesson-section"><span>Prueba en IntraUX</span><p>{lesson.observation}</p></div>{part.id==='aperture'&&mode!=='optics'&&<button className="outline" type="button" onClick={()=>changeMode('optics')}>Abrir laboratorio óptico <ArrowUpRight size={14}/></button>}</>}
          </motion.div>:<motion.div key="intro" initial={false} animate={{opacity:1}} className="part-detail overview-lesson"><h3>De la luz a la imagen</h3><p>Explora el recorrido de la luz y descubre cómo colaboran las piezas. Selecciona una etapa para examinarla en 3D.</p><div className="light-path">{lightPath.map((item,i)=><button key={item.id} type="button" onClick={()=>inspect(item.id)}><span>{String(i+1).padStart(2,'0')}</span><span><strong>{item.title}</strong><small>{item.text}</small></span><ChevronRight size={15}/></button>)}</div><p className="muted">Modelo didáctico de cámara sin espejo. Los ejemplos explican mecanismos reales; no todos están simulados.</p></motion.div>}
          </AnimatePresence>
        </div>
        {part&&<div className="notebook-actions"><button className="outline" type="button" aria-pressed={isolated} onClick={()=>setIsolated(!isolated)}><Focus size={16}/>{isolated?'Mostrar todas las piezas':'Aislar componente'}</button><div className="lesson-navigation"><button type="button" aria-label="Componente anterior" onClick={()=>stepPart(-1)}><ChevronLeft size={17}/> Anterior</button><span>{partIndex+1} de {cameraParts.length}</span><button type="button" aria-label="Componente siguiente" onClick={()=>stepPart(1)}>Siguiente <ChevronRight size={17}/></button></div></div>}
      </aside>
    </div>
    <section className="lab-controls" aria-label="Controles del laboratorio">
      <div className="mode-switch">
        {([{id:'explore',name:'Explorar',Icon:Box},{id:'anatomy',name:'Desensamblar',Icon:Layers},{id:'optics',name:'Óptica',Icon:Aperture}] as const).map(({id,name,Icon})=><button key={id} type="button" title={modeGuides[id]} aria-pressed={mode===id} onClick={()=>changeMode(id)}><Icon size={20}/><span>{name}</span></button>)}
        <button type="button" className="sim-mode-entry" aria-pressed={false} title="Usa la cámara en escenarios 3D y toma fotografías" onClick={()=>setTrying(true)}><Camera size={20}/><span>Probar</span></button>
      </div>
      <div className="assembly-control"><label htmlFor="assembly">Desensamblaje <strong>{Math.round(progress*100)}%</strong></label><input id="assembly" type="range" min={0} max={100} value={Math.round(progress*100)} onChange={e=>{const value=Number(e.target.value)/100;setProgress(value);setIsolated(false);if(mode==='explore'&&value>0)setMode('anatomy')}}/><div><span>Ensamblado</span><span>Separado</span></div></div>
    </section>
  </main>
}
