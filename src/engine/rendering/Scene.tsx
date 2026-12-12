import { Component, Suspense } from 'react'
import type { ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows, Environment, Lightformer } from '@react-three/drei'

class SceneBoundary extends Component<{children: ReactNode}, {failed: boolean}> {
  state = {failed: false}
  static getDerivedStateFromError() { return {failed: true} }
  render() {
    return this.state.failed ? <div className="scene-error" role="alert">No se pudo iniciar el visor 3D. Comprueba WebGL y la aceleración gráfica del navegador.</div> : this.props.children
  }
}

interface Props {
  children: ReactNode
  autoRotate?: boolean
  resetKey?: number
  onMiss?: () => void
}
export function Scene({children,autoRotate=false,resetKey=0,onMiss}: Props) {
  return <SceneBoundary>
    <Canvas key={resetKey} dpr={[1,1.6]} camera={{position:[7.6,4.7,10.3],fov:39,near:0.1,far:70}}
      gl={{antialias:true,alpha:true}} onPointerMissed={onMiss}
      fallback={<div className="scene-error">Este navegador no admite WebGL.</div>}>
      <ambientLight intensity={0.72}/>
      <directionalLight position={[4,7,5]} intensity={2.1} color="#fff4df"/>
      <directionalLight position={[-5,1,-3]} intensity={1.6} color="#b8d8d6"/>
      <Suspense fallback={null}>
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={2} color="#ffffff" scale={[8,3,1]} position={[0,6,3]} rotation={[Math.PI/2,0,0]}/>
          <Lightformer form="rect" intensity={3} color="#b5d8dd" scale={[3,7,1]} position={[-5,1,0]} rotation={[0,Math.PI/2,0]}/>
          <Lightformer form="rect" intensity={1.5} color="#dfe7d1" scale={[5,3,1]} position={[4,0,-4]} rotation={[0,-Math.PI/3,0]}/>
        </Environment>
        {children}
        <ContactShadows position={[0,-1.35,0]} opacity={0.27} scale={12} blur={2.5} far={4} resolution={256}/>
      </Suspense>
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={3.5} maxDistance={22} target={[0,0,0.5]}
        autoRotate={autoRotate} autoRotateSpeed={0.65}/>
    </Canvas>
  </SceneBoundary>
}
