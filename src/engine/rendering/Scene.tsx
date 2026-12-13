import { Component, Suspense } from 'react'
import type { ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { MathUtils, PerspectiveCamera } from 'three'

class SceneBoundary extends Component<{children: ReactNode}, {failed: boolean}> {
  state = {failed: false}
  static getDerivedStateFromError() { return {failed: true} }
  render() {
    return this.state.failed ? <div className="scene-error" role="alert">No se pudo iniciar el visor 3D. Comprueba WebGL y la aceleración gráfica del navegador.</div> : this.props.children
  }
}

// Change the lens field of view, not the orbit distance, so manual zoom remains intact.
function Framing({progress, isolated, presentation}: {progress: number; isolated: boolean; presentation: boolean}) {
  const {camera,size}=useThree()
  useFrame((_,dt)=>{
    if (!(camera instanceof PerspectiveCamera)) return
    const spread=isolated?0:MathUtils.clamp(progress,0,1)
    const aspect=Math.max(0.25,size.width/Math.max(size.height,1))
    const width=isolated?3.1:4.7+spread*4.6
    const height=isolated?2.6:2.75+spread*2.65
    const visible=Math.max(height,width/aspect)*(presentation?1:1.12)
    const target= MathUtils.clamp(MathUtils.radToDeg(2*Math.atan(visible/(2*9.1))),17,75)
    const next=MathUtils.damp(camera.fov,target,6,dt)
    if(Math.abs(next-camera.fov)>0.001){camera.fov=next;camera.updateProjectionMatrix()}
  })
  return null
}
interface Props {
  children: ReactNode
  autoRotate?: boolean
  resetKey?: number
  onMiss?: () => void
  progress?: number
  isolated?: boolean
  presentation?: boolean
  rearView?: boolean
  controlsEnabled?: boolean
}
export function Scene({children,autoRotate=false,resetKey=0,onMiss,progress=0,isolated=false,presentation=false,rearView=false,controlsEnabled=true}: Props) {
  return <SceneBoundary>
    <Canvas key={resetKey} dpr={[1,1.75]} camera={{position:rearView?[-3.8,2.1,-8.2]:[4.6,2.2,7.9],fov:25,near:0.05,far:80}}
      gl={{antialias:true,alpha:true}} onPointerMissed={onMiss}
      fallback={<div className="scene-error">Este navegador no admite WebGL.</div>}>
      <Framing progress={progress} isolated={isolated} presentation={presentation}/>
      <ambientLight intensity={1.0}/>
      <hemisphereLight args={['#f6f3e9','#827c70',1.1]}/>
      <directionalLight position={[3,6,6]} intensity={3.1} color="#fff8e9"/>
      <directionalLight position={[-5,2,3]} intensity={2.1} color="#e0ebf4"/>
      <directionalLight position={[1,4,-5]} intensity={3.3} color="#ffffff"/>
      <Suspense fallback={null}>
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={3} color="#ffffff" scale={[8,4,1]} position={[0,6,3]} rotation={[Math.PI/2,0,0]}/>
          <Lightformer form="rect" intensity={4} color="#d4e5f0" scale={[3,7,1]} position={[-5,1,0]} rotation={[0,Math.PI/2,0]}/>
          <Lightformer form="rect" intensity={3} color="#ffffff" scale={[5,3,1]} position={[4,0,-4]} rotation={[0,-Math.PI/3,0]}/>
          <Lightformer form="rect" intensity={1.4} color="#f4eee0" scale={[3,4,1]} position={[1,0,5]}/>
        </Environment>
        {children}
        {!isolated&&!rearView&&progress===0&&<ContactShadows frames={1} position={[0,-1.28,0]} opacity={presentation?0.32:0.2} scale={13} blur={2.8} far={5} resolution={256}/>}
      </Suspense>
      <OrbitControls enabled={controlsEnabled} makeDefault enableDamping dampingFactor={0.09} minDistance={2.7} maxDistance={25} target={[0,0.12,0.3]}
        autoRotate={autoRotate} autoRotateSpeed={0.7} enablePan={!presentation}/>
    </Canvas>
  </SceneBoundary>
}
