import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, ArrowRight, Layers, Orbit, Aperture, Box } from 'lucide-react'
import { Scene } from './engine/rendering/Scene'
import { CameraModel } from './experiences/camera/CameraModel'
import { CameraLab } from './experiences/camera/CameraLab'

function Brand() {
  return <Link className="brand" to="/" aria-label="IntraUX, inicio">
    <img src="/branding/mark.svg" alt="" width="36" height="36" />
    <span>Intra<b>UX</b></span>
  </Link>
}
function Home() {
  const reduced = useReducedMotion()
  return <main className="home">
    <header className="home-nav"><Brand/><a href="#catalogue" className="nav-link">Experiencias <ArrowUpRight size={16}/></a></header>
    <section className="hero">
      <motion.div className="hero-copy" initial={reduced ? false : {opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:0.7}}>
        <span className="eyebrow"><i/> Un museo de cosas que funcionan</span>
        <h1>Todo tiene<br/>algo <em>dentro.</em></h1>
        <p>Desarma lo cotidiano. Explora sus mecanismos y descubre cómo cada pieza transforma el mundo que conoces.</p>
        <Link className="primary" to="/experience/camera">Entrar al laboratorio <ArrowRight size={20}/></Link>
      </motion.div>
      <div className="hero-model">
        <div className="orbit-decoration" aria-hidden="true"/>
        <Scene autoRotate={!reduced}><CameraModel progress={0.6} selected={null}/></Scene>
        <div className="model-note"><span>FIG. 01</span><span>Óptica / Captura digital</span></div>
      </div>
    </section>
    <section className="catalogue" id="catalogue">
      <div className="section-head"><h2>El mundo, pieza por pieza.</h2><span>01 experiencia disponible</span></div>
      <Link to="/experience/camera" className="exhibit">
        <div className="exhibit-art"><img src="/branding/camera-diagram.svg" alt="Esquema de una cámara y sus componentes"/></div>
        <div className="exhibit-copy"><span className="eyebrow">001 / Óptica y tecnología</span><h3>La cámara fotográfica</h3><p>Del objetivo al sensor. Comprende cómo la luz se convierte en una imagen.</p><span className="exhibit-link">Explorar <ArrowUpRight size={19}/></span></div>
      </Link>
      <div className="principles">
        <div><Orbit/><h3>Observa</h3><p>Recorre el objeto desde cualquier perspectiva.</p></div>
        <div><Layers/><h3>Desensambla</h3><p>Encuentra lo que permanece oculto.</p></div>
        <div><Aperture/><h3>Experimenta</h3><p>Cambia parámetros y observa sus efectos.</p></div>
        <div><Box/><h3>Comprende</h3><p>Relaciona la forma con la función.</p></div>
      </div>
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
