import { RoundedBox } from '@react-three/drei'
import type { ReactNode } from 'react'
import { DoubleSide } from 'three'
import { AssemblyPart } from '../../engine/assembly/AssemblyPart'
import { cameraParts } from './manifest'
import { apertureRadius } from './optics'
import type { Vec3 } from '../../engine/assembly/math'

const dark = '#242a2c'
const rubber = '#171c1c'
const silver = '#8b9798'

function Block({ size, at = [0,0,0], color = dark, radius = 0.05, metal = 0.2 }: {
  size: Vec3; at?: Vec3; color?: string; radius?: number; metal?: number
}) {
  return <RoundedBox args={size} position={at} radius={radius} smoothness={3}>
    <meshStandardMaterial color={color} metalness={metal} roughness={0.43} />
  </RoundedBox>
}
function Ring({ inner, outer, at = [0,0,0], color = dark }: {
  inner: number; outer: number; at?: Vec3; color?: string
}) {
  return <mesh position={at}>
    <ringGeometry args={[inner, outer, 64]} />
    <meshStandardMaterial color={color} metalness={0.55} roughness={0.34} side={DoubleSide} />
  </mesh>
}
function Tube({ radius, length, at = [0,0,0], color = dark }: {
  radius: number; length: number; at?: Vec3; color?: string
}) {
  return <mesh position={at} rotation={[Math.PI/2,0,0]}>
    <cylinderGeometry args={[radius,radius,length,64,1,true]} />
    <meshStandardMaterial color={color} metalness={0.45} roughness={0.34} side={DoubleSide} />
  </mesh>
}
function Dial({ at, radius = 0.27 }: { at: Vec3; radius?: number }) {
  return <group position={at}>
    <mesh><cylinderGeometry args={[radius,radius,0.14,48]} /><meshStandardMaterial color={rubber} metalness={0.35} roughness={0.52}/></mesh>
    {Array.from({length:24}, (_, i) => {
      const a = i * Math.PI / 12
      return <mesh key={i} position={[Math.cos(a)*radius,0,Math.sin(a)*radius]} rotation={[0,-a,0]}>
        <boxGeometry args={[0.025,0.12,0.028]}/><meshStandardMaterial color="#424a49" roughness={0.6}/>
      </mesh>
    })}
    <Block size={[0.045,0.012,0.11]} at={[0,0.078,-radius*0.56]} color="#d5ded4" radius={0.003}/>
  </group>
}
function Body() {
  return <>
    <Block size={[3.6,0.38,1.26]} at={[0,-0.89,0]}/>
    <Block size={[3.6,0.34,1.26]} at={[0,0.91,0]}/>
    <Block size={[0.55,1.66,1.26]} at={[-1.51,0,0]}/>
    <Block size={[0.85,1.66,1.35]} at={[1.44,0,0.04]} color={rubber} radius={0.19}/>
    <Block size={[0.47,1.55,0.52]} at={[1.57,-0.02,0.64]} color={rubber} radius={0.2}/>
    <Block size={[0.82,0.43,0.88]} at={[-0.22,1.17,-0.1]} radius={0.14}/>
    <Block size={[0.45,0.24,0.09]} at={[-0.22,1.18,-0.57]} color="#0b1112"/>
    <Block size={[0.28,0.13,0.01]} at={[-0.22,1.18,-0.62]} color="#566978"/>
    <Ring inner={0.74} outer={1.00} at={[0,0,0.62]} color="#393f40"/>
    {[-0.87,0.87].flatMap(x => [-0.70,0.70].map(y => <mesh key={x+':'+y} position={[x,y,0.65]}>
      <cylinderGeometry args={[0.045,0.045,0.022,12]} /><meshStandardMaterial color={silver} metalness={0.75}/>
    </mesh>))}
    {Array.from({length:12},(_,i)=><Block key={i} size={[0.32,0.022,0.022]} at={[1.61,-0.58+i*0.10,0.88]} radius={0.004} color="#323938"/>)}
  </>
}
function Board() {
  return <>
    <Block size={[2.88,1.52,0.065]} color="#315549" radius={0.03}/>
    <Block size={[0.72,0.60,0.09]} at={[0.05,0,0.07]} color="#10191b" metal={0.6}/>
    <Block size={[0.39,0.26,0.08]} at={[-0.91,0.32,0.07]} color="#222b30"/>
    <Block size={[0.38,0.44,0.08]} at={[0.91,-0.32,0.07]} color="#222b30"/>
    {Array.from({length:16},(_,i)=><Block key={i} size={[0.045,0.15,0.025]} at={[-1.17+i*0.145,0.57,0.06]} color="#c6a661" radius={0.006}/>)}
    {Array.from({length:9},(_,i)=><Block key={i} size={[0.48,0.011,0.012]} at={[-0.86,-0.64+i*0.11,0.052]} color="#a68b4f" radius={0.002}/>)}
  </>
}
function Sensor() {
  return <>
    <Block size={[1.46,1.03,0.12]} color="#b4a57f" metal={0.6}/>
    <Block size={[1.28,0.85,0.09]} at={[0,0,0.07]} color="#3f5467" metal={0.65}/>
    <mesh position={[0,0,0.122]}>
      <planeGeometry args={[1.14,0.72]}/><meshPhysicalMaterial color="#688c9c" metalness={0.45} roughness={0.15} clearcoat={1} iridescence={0.75} iridescenceIOR={1.45}/>
    </mesh>
    {[-0.65,0.65].map(x=><Block key={x} size={[0.08,0.7,0.02]} at={[x,0,0.12]} color="#cbbd96" radius={0.004}/>)}
  </>
}
function Shutter() {
  return <>
    <Block size={[1.65,0.12,0.11]} at={[0,0.55,0]} color="#676e72"/>
    <Block size={[1.65,0.12,0.11]} at={[0,-0.55,0]} color="#676e72"/>
    {[-0.77,0.77].map(x=><Block key={x} size={[0.12,1.1,0.1]} at={[x,0,0]} color="#6a7374"/>)}
    {Array.from({length:5},(_,i)=><Block key={i} size={[1.42,0.16,0.045]} at={[0,-0.40+i*0.16,0.015]} color={i%2?'#3b4347':'#303639'} radius={0.009}/>)}
  </>
}
function Mount() {
  return <>
    <Tube radius={0.87} length={0.18} color={silver}/>
    <Ring inner={0.67} outer={0.91} at={[0,0,0.10]} color={silver}/>
    <Ring inner={0.67} outer={0.87} at={[0,0,-0.10]} color="#434c4e"/>
    {Array.from({length:8},(_,i)=><mesh key={i} position={[Math.cos(i*0.18+3.9)*0.77,Math.sin(i*0.18+3.9)*0.77,0.113]}>
      <sphereGeometry args={[0.026,10,8]}/><meshStandardMaterial color="#d3b66d" metalness={0.75} roughness={0.3}/>
    </mesh>)}
  </>
}
function Barrel() {
  return <>
    <Tube radius={0.86} length={1.28} color={rubber}/>
    <Tube radius={0.9} length={0.55} at={[0,0,0.06]}/>
    {[-0.63,-0.29,0.38,0.63].map(z=><Ring key={z} inner={0.71} outer={0.91} at={[0,0,z]} color="#3c4545"/>)}
    {Array.from({length:64},(_,i)=>{
      const a=i*Math.PI/32
      return <mesh key={i} position={[Math.cos(a)*0.907,Math.sin(a)*0.907,0.06]} rotation={[0,0,a]}>
        <boxGeometry args={[0.026,0.033,0.52]}/><meshStandardMaterial color="#414746" roughness={0.65}/>
      </mesh>
    })}
    <Tube radius={0.88} length={0.045} at={[0,0,-0.43]} color="#9cb979"/>
  </>
}
function Aperture({ fNumber }: { fNumber: number }) {
  const r = apertureRadius(fNumber)
  return <>
    <Tube radius={0.71} length={0.11} color={silver}/>
    <Ring inner={0.55} outer={0.73} at={[0,0,0.06]} color="#727b7b"/>
    {Array.from({length:9},(_,i)=>{
      const angle=i*Math.PI*2/9
      const width=0.63-r
      return <mesh key={i} position={[Math.cos(angle)*(r+width/2),Math.sin(angle)*(r+width/2),i*0.0015]} rotation={[0,0,angle]}>
        <planeGeometry args={[width,0.54]}/><meshStandardMaterial color="#343c40" side={DoubleSide} metalness={0.65} roughness={0.43}/>
      </mesh>
    })}
    <Ring inner={0.55} outer={0.73} at={[0,0,0.08]} color="#4f595b"/>
  </>
}
function Glass() {
  return <>
    <Tube radius={0.78} length={0.24} color={dark}/>
    <Ring inner={0.67} outer={0.8} at={[0,0,0.13]} color="#677171"/>
    <mesh scale={[1,1,0.22]}>
      <sphereGeometry args={[0.67,48,28]}/>
      <meshPhysicalMaterial color="#668e9e" metalness={0.25} roughness={0.1} transparent opacity={0.72} clearcoat={1} iridescence={0.4}/>
    </mesh>
    <Ring inner={0.62} outer={0.65} at={[0,0,0.14]} color="#a5c1c1"/>
  </>
}
function Battery() {
  return <>
    <Block size={[0.65,1.02,0.68]} color="#464d4c" radius={0.09}/>
    <Block size={[0.57,0.52,0.015]} at={[0,0,0.35]} color="#c3c8bc" radius={0.015}/>
    {Array.from({length:3},(_,i)=><Block key={i} size={[0.10,0.025,0.10]} at={[-0.18+i*0.18,0.52,0]} color="#bd9e5d" radius={0.005}/>)}
  </>
}
function Display() {
  return <>
    <Block size={[2.83,1.62,0.17]} color={rubber} radius={0.08}/>
    <Block size={[2.61,1.39,0.04]} at={[0,0,-0.1]} color="#151f24" radius={0.025}/>
    <Block size={[2.46,1.23,0.016]} at={[0,0,-0.127]} color="#4c676d" radius={0.02}/>
    <Block size={[0.21,0.023,0.006]} at={[0,-0.51,-0.139]} color="#d1e2d5" radius={0.003}/>
  </>
}
function Controls() {
  return <>
    <Dial at={[-1.13,0.03,0]} radius={0.3}/>
    <Dial at={[1.28,0.03,-0.12]} radius={0.29}/>
    <mesh position={[1.52,0.07,0.42]}><cylinderGeometry args={[0.16,0.16,0.09,32]}/><meshStandardMaterial color="#a1abaa" metalness={0.7} roughness={0.3}/></mesh>
    <Block size={[0.38,0.065,0.21]} at={[0.37,0,0]} color="#535d5d"/>
  </>
}

export interface CameraModelProps {
  progress: number
  selected: string | null
  isolated?: boolean
  fNumber?: number
  onSelect?: (id: string) => void
}
export function CameraModel({progress,selected,isolated=false,fNumber=2.8,onSelect}: CameraModelProps) {
  const models: Record<string, ReactNode> = {
    body:<Body/>, board:<Board/>, sensor:<Sensor/>, shutter:<Shutter/>, mount:<Mount/>, barrel:<Barrel/>,
    aperture:<Aperture fNumber={fNumber}/>, glass:<Glass/>, battery:<Battery/>, display:<Display/>, controls:<Controls/>,
  }
  return <group position={[0,0,-0.8]}>
    {cameraParts.filter(part=>!isolated || !selected || part.id===selected).map(part=><AssemblyPart key={part.id}
      id={part.id} base={part.base} offset={part.offset} progress={progress} selected={selected===part.id}
      onSelect={onSelect}>{models[part.id]}</AssemblyPart>)}
  </group>
}
