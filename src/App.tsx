import { useState } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, ArrowRight, Pause, Play, RotateCcw, X } from 'lucide-react'
import { Scene } from './engine/rendering/Scene'
import { CameraModel } from './experiences/camera/CameraModel'
import { CatalogueSnapshot } from './experiences/camera/CatalogueSnapshot'
import { CameraLab } from './experiences/camera/CameraLab'
import { cameraParts } from './experiences/camera/manifest'
import './exhibition.css'

function Brand() {
  return <Link className="brand" to="/" aria-label="IntraUX, inicio">
    <img src="/branding/mark.svg" alt="" width="36" height="36" />
    <span>Intra<b>UX</b></span>
  </Link>
}

function Registration({className=''}: {className?:string}) {
  return <svg className={className} width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 0v8m0 8v8M0 12h8m8 0h8" stroke="currentColor"/><circle cx="12" cy="12" r="3" stroke="currentColor"/></svg>
}

function Home() {
  const reduced = useReducedMotion()
  const [spread,setSpread]=useState(0)
  const [turn,setTurn]=useState(false)
  const [reset,setReset]=useState(0)
  const [selected,setSelected]=useState<string|null>(null)
  const [catalogueImage,setCatalogueImage]=useState<string|null>(null)
  const detail=cameraParts.find(part=>part.id===selected)
  const exploded=spread>0
  return <main className="exhibition">
    <header className="exhibition-nav"><Brand/><span className="nav-description">Museo interactivo de los objetos</span><a href="#catalogue" className="index-link">Índice <span>01</span> <ArrowUpRight size={17}/></a></header>
    <section className="gallery" aria-label="Exposición interactiva de la cámara">
      <div className="gallery-spine"><span>IntraUX / Colección de estudio</span><span>01 — ÓPTICA</span></div>
      <div className="gallery-intro">
        <motion.div initial={reduced?false:{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{duration:.55}}>
          <span className="specimen-code">Objeto nº 01 <span> / </span> Tecnología</span>
          <h1>La cámara<span>.</span></h1>
          <p>Un instante, once grupos de piezas trabajando juntos. Descubre qué ocurre detrás del objetivo.</p>
        </motion.div>
        <div className="edition-number" aria-hidden="true">01<span>/</span></div>
      </div>
      <div className="gallery-stage">
        <div className="stage-visual">
        <div className="stage-paper" aria-hidden="true"/>
        <div className="stage-corner top-left"><Registration/></div><div className="stage-corner top-right"><Registration/></div>
        <div className="stage-corner bottom-left"><Registration/></div><div className="stage-corner bottom-right"><Registration/></div>
        <div className="stage-inscription" aria-hidden="true">M—01</div>
        <div className="stage-ruler" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div>
        <div className="stage-model">
          <Scene presentation progress={spread} autoRotate={turn&&!reduced} resetKey={reset} onMiss={()=>setSelected(null)}>
            <CameraModel progress={spread} selected={selected} onSelect={setSelected}/>
            <CatalogueSnapshot enabled={!catalogueImage && spread===0 && !selected} onCapture={setCatalogueImage}/>
          </Scene>
        </div>
        <div className="stage-state"><span className="status-led"/><AnimatePresence mode="wait"><motion.span key={exploded?'inside':'outside'} initial={reduced?false:{opacity:0,y:4}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0}}>{exploded?'Vista de despiece':'Vista exterior'}</motion.span></AnimatePresence></div>
        <div className="stage-count"><strong>{String(cameraParts.length).padStart(2,'0')}</strong><span>grupos<br/>funcionales</span></div>
        <div className="stage-hint">Arrastra para girar · rueda o pellizca para acercar</div>
        </div>
        <div className="specimen-annotation" aria-live="polite">
          <AnimatePresence mode="wait">{detail&&<motion.div key={detail.id} className="specimen-note" initial={reduced?false:{opacity:0,y:7}} animate={{opacity:1,y:0}} exit={reduced?undefined:{opacity:0,y:4}} transition={{duration:0.2}}>
            <div className="specimen-note-meta"><span className="specimen-note-number">{String(cameraParts.indexOf(detail)+1).padStart(2,'0')}</span><span>{detail.system}</span><button type="button" aria-label="Cerrar información del componente" onClick={()=>setSelected(null)}><X size={17}/></button></div>
            <strong>{detail.name}</strong><p>{detail.description}</p>
          </motion.div>}</AnimatePresence>
        </div>
      </div>
      <div className="gallery-console">
        <div className="gallery-toggle" aria-label="Estado del modelo">
          <button type="button" aria-pressed={!exploded} onClick={()=>{setSpread(0);setSelected(null)}}><span>01</span> Ensamblada</button>
          <button type="button" aria-pressed={exploded} onClick={()=>{setSpread(1);setSelected(null)}}><span>02</span> Despiece</button>
        </div>
        <div className="gallery-slide"><label htmlFor="preview-spread">Separación <strong>{Math.round(spread*100)}%</strong></label><input id="preview-spread" type="range" min={0} max={100} value={Math.round(spread*100)} onChange={e=>setSpread(Number(e.target.value)/100)}/></div>
        <div className="gallery-tools">
          <button type="button" aria-label={turn?'Pausar giro':'Girar modelo'} title={turn?'Pausar giro':'Girar modelo'} aria-pressed={turn} disabled={!!reduced} onClick={()=>setTurn(v=>!v)}>{turn?<Pause size={17}/>:<Play size={17}/>}</button>
          <button type="button" aria-label="Restablecer modelo" title="Restablecer modelo" onClick={()=>{setSpread(0);setTurn(false);setSelected(null);setReset(v=>v+1)}}><RotateCcw size={17}/></button>
        </div>
        <Link className="gallery-enter" to="/experience/camera">Abrir la experiencia <ArrowUpRight size={23}/></Link>
      </div>
    </section>
    <section className="collection-index" id="catalogue">
      <div className="collection-heading"><h2>Archivo de objetos<span>.</span></h2><span>Vol. 01 / Colección abierta</span></div>
      <Link className="index-entry" to="/experience/camera">
        <span className="entry-number">01</span>
        <div className="entry-art" aria-hidden="true"><img src={catalogueImage ?? "/branding/camera-specimen.svg"} data-preview={catalogueImage ? "render" : "fallback"} alt="" width="640" height="360" loading="lazy" decoding="async"/></div>
        <div className="entry-copy"><span className="entry-category">Óptica y tecnología</span><h3>Cámara fotográfica</h3><p>Explora una cámara digital sin espejo y descubre cómo convierte la luz en imágenes.</p></div>
        <span className="entry-type">{cameraParts.length} componentes<br/>3 modos de estudio</span><ArrowRight size={27}/>
      </Link>
      <div className="collection-note"><Registration/><p>Un archivo en construcción. Cada objeto es una invitación a investigar su interior.</p></div>
    </section>
  </main>
}
function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/experience/camera" element={<CameraLab brand={<Brand/>}/>}/>
    <Route path="*" element={<main className="not-found"><Brand/><h1>Esta experiencia aún no existe.</h1><Link className="primary" to="/">Volver al inicio</Link></main>}/>
  </Routes></BrowserRouter>
}
export default App
