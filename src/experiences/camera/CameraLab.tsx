import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Aperture, Box, Layers, RotateCcw, Focus, Orbit, X } from 'lucide-react'
import { Scene } from '../../engine/rendering/Scene'
import { CameraModel } from './CameraModel'
import { cameraParts } from './manifest'
import { apertureValues, relativeLight } from './optics'
import './workbench.css'

type Mode = 'explore' | 'anatomy' | 'optics'

export function CameraLab({brand}: {brand: ReactNode}) {
  const reduced = useReducedMotion()
  const [mode,setMode] = useState<Mode>('explore')
  const [progress,setProgress] = useState(0)
  const [selected,setSelected] = useState<string|null>(null)
  const [isolated,setIsolated] = useState(false)
  const [rotation,setRotation] = useState(false)
  const [resetKey,setResetKey] = useState(0)
  const [fNumber,setFNumber] = useState(2.8)
  const part = cameraParts.find(p=>p.id===selected)
  function select(id: string) {
    setSelected(id)
    setIsolated(false)
  }
  function changeMode(next: Mode) {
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
  return <main className="lab">
    <header className="lab-nav">{brand}<div className="lab-title"><span>EXPERIENCIA 001</span><strong>La cámara fotográfica</strong></div><Link to="/" className="back-link" aria-label="Volver al catálogo"><ArrowLeft size={17}/> <span>Catálogo</span></Link></header>
    <div className="lab-grid">
      <aside className="parts-panel">
        <div className="panel-heading"><h2>Bandeja de piezas <small> / {cameraParts.length}</small></h2><span className="tray-hint">Selecciona una pieza para examinarla</span></div>
        <div className="part-list">{cameraParts.map((p,i)=><button key={p.id} type="button" className={selected===p.id?'part active':'part'} aria-pressed={selected===p.id} onClick={()=>{select(p.id); if(mode==='explore'){setMode('anatomy');setProgress(1)}}}>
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
        <div className="view-bottom"><span>Arrastra para girar · rueda o pellizca para acercar</span><span>{Math.round(progress*100)}% desensamblado</span></div>
      </section>
      <aside className="info-panel">
        <div className="panel-heading"><span className="eyebrow">Cuaderno de campo</span><h2>{mode==='optics'?'La entrada de luz':'Forma y función'}</h2></div>
        <AnimatePresence mode="wait">
        {part?<motion.div key={part.id} initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0}} className="part-detail">
          <div className="detail-line"><span>{part.system}</span><button type="button" aria-label="Cerrar información" onClick={()=>{setSelected(null);setIsolated(false)}}><X size={17}/></button></div>
          <h3>{part.name}</h3><p>{part.description}</p><div className="fact"><span>En detalle</span><p>{part.fact}</p></div>
          <button className="outline" type="button" aria-pressed={isolated} onClick={()=>setIsolated(!isolated)}>{isolated?'Mostrar todas las piezas':'Aislar componente'}</button>
        </motion.div>:<motion.div key="intro" initial={false} animate={{opacity:1}} className="part-detail"><h3>La luz se convierte en imagen.</h3><p>Selecciona cualquier componente del modelo o del inventario para conocer su función. Separa la cámara para descubrir su interior.</p><p className="muted">Modelo didáctico genérico de una cámara sin espejo; no representa un fabricante específico.</p></motion.div>}
        </AnimatePresence>
        {mode==='optics'&&<div className="optics"><span className="eyebrow">Apertura relativa</span><div className="optics-value">f/{fNumber}</div>
          <label htmlFor="aperture">Número f</label><select id="aperture" value={fNumber} onChange={e=>{setFNumber(Number(e.target.value));setSelected('aperture')}}>{apertureValues.map(f=><option key={f} value={f}>f/{f}</option>)}</select>
          <div className="light-meter"><div style={{width:light*100+'%'}}/></div><p>{(light*100).toFixed(1)}% de luz relativa a f/1.4</p><small>Estimación ideal con distancia focal, obturación e iluminación constantes. La geometría del iris es ilustrativa.</small>
        </div>}
      </aside>
    </div>
    <section className="lab-controls" aria-label="Controles del laboratorio">
      <div className="mode-switch">
        {([{id:'explore',name:'Explorar',Icon:Box},{id:'anatomy',name:'Desensamblar',Icon:Layers},{id:'optics',name:'Óptica',Icon:Aperture}] as const).map(({id,name,Icon})=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>changeMode(id)}><Icon size={20}/><span>{name}</span></button>)}
      </div>
      <div className="assembly-control"><label htmlFor="assembly">Desensamblaje <strong>{Math.round(progress*100)}%</strong></label><input id="assembly" type="range" min={0} max={100} value={Math.round(progress*100)} onChange={e=>{setProgress(Number(e.target.value)/100);if(mode==='explore')setMode('anatomy')}}/><div><span>Ensamblado</span><span>Separado</span></div></div>
    </section>
  </main>
}
