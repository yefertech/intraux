import { useMemo, useEffect } from 'react'
import { RoundedBox } from '@react-three/drei'
import type { ReactNode } from 'react'
import { DoubleSide, Shape, Path, Vector2, CanvasTexture, SRGBColorSpace } from 'three'
import type { Texture } from 'three'
import { photoDisplayVertex, photoDisplayFragment } from './simulator/captureColor'
import { AssemblyPart } from '../../engine/assembly/AssemblyPart'
import { cameraParts } from './manifest'
import { apertureRadius } from './optics'
import type { Vec3 } from '../../engine/assembly/math'

const dark = '#45494a'
const rubber = '#292d2e'
const silver = '#b7bdbe'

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
function Dial({ at, radius = 0.27, angle=0, onTurn, modeLabels=false }: { at: Vec3; radius?: number; angle?:number; onTurn?:()=>void; modeLabels?:boolean }) {
  return <group position={at} rotation={[0,angle,0]} onClick={onTurn?e=>{e.stopPropagation();onTurn()}:undefined}>
    <mesh><cylinderGeometry args={[radius,radius,0.14,48]} /><meshStandardMaterial color={rubber} metalness={0.35} roughness={0.52}/></mesh>
    {Array.from({length:24}, (_, i) => {
      const a = i * Math.PI / 12
      return <mesh key={i} position={[Math.cos(a)*radius,0,Math.sin(a)*radius]} rotation={[0,-a,0]}>
        <boxGeometry args={[0.025,0.12,0.028]}/><meshStandardMaterial color="#424a49" roughness={0.6}/>
      </mesh>
    })}
    <Block size={[0.045,0.012,0.08]} at={[0,0.078,-radius*0.77]} color="#d5ded4" radius={0.003}/>
    {modeLabels&&['M','A','S','P'].map((mode,i)=><Marking key={mode} text={mode} at={[Math.sin(i*Math.PI/2)*radius*.51,.083,-Math.cos(i*Math.PI/2)*radius*.51]} width={.22} rotation={[-Math.PI/2,0,i*Math.PI/2]}/>)}
  </group>
}
function Marking({text,at,width=0.75,color='#e2e1d8',rotation=[0,0,0]}: {text:string;at:Vec3;width?:number;color?:string;rotation?:Vec3}) {
  const texture=useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=128
    const ctx=canvas.getContext('2d')
    if(ctx){ctx.clearRect(0,0,512,128);ctx.fillStyle=color;ctx.font='600 54px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64,490)}
    const tex=new CanvasTexture(canvas);tex.colorSpace=SRGBColorSpace;return tex
  },[text,color])
  useEffect(()=>()=>texture.dispose(),[texture])
  return <mesh position={at} rotation={rotation}><planeGeometry args={[width,width/4]}/><meshBasicMaterial map={texture} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1}/></mesh>
}
function Face({z,back=false}: {z:number;back?:boolean}) {
  const shape=useMemo(()=>{
    const s=new Shape(), w=1.76,h=1.04,r=0.17
    s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h)
    if(!back){const hole=new Path();hole.absarc(0,0,0.79,0,Math.PI*2,true);s.holes.push(hole)}
    return s
  },[back])
  return <mesh position={[0,0,z]}><extrudeGeometry args={[shape,{depth:0.12,bevelEnabled:true,bevelSize:0.035,bevelThickness:0.035,bevelSegments:3,curveSegments:48,steps:1}]}/><meshStandardMaterial color={dark} metalness={0.48} roughness={0.42}/></mesh>
}
function Body({actions}: {actions?:PhysicalCameraActions}) {
  return <>
    <Face z={0.44}/><Face z={-0.64} back/>
    <Block size={[3.54,0.27,1.20]} at={[0,-0.91,-0.03]} radius={0.12}/>
    <Block size={[3.54,0.27,1.20]} at={[0,0.91,-0.03]} radius={0.12} color="#53585a" metal={0.55}/>
    <Block size={[0.32,1.88,1.17]} at={[-1.62,0,-0.03]} radius={0.13}/>
    <Block size={[0.76,1.96,1.5]} at={[1.42,-0.02,0.12]} color={rubber} radius={0.24}/>
    <Block size={[0.51,1.74,0.65]} at={[1.50,-0.05,0.67]} color={rubber} radius={0.25}/>
    <Block size={[0.62,1.42,0.05]} at={[-1.34,-0.08,0.61]} radius={0.08} color={rubber}/>
    <Block size={[0.84,0.44,0.83]} at={[-0.18,1.16,-0.13]} radius={0.15} color="#4d5355" metal={0.5}/>
    <Block size={[0.52,0.29,0.15]} at={[-0.18,1.17,-0.62]} color="#171c20" radius={0.07}/>
    <Block size={[0.31,0.16,0.035]} at={[-0.18,1.17,-0.71]} color="#586e82" radius={0.03}/>
    <Block size={[0.39,0.045,0.37]} at={[-0.18,1.39,-0.13]} color="#242829" metal={0.7}/>
    {[-0.17,0.17].map(x=><Block key={x} size={[0.045,0.045,0.35]} at={[x-0.18,1.42,-0.13]} color={silver} radius={0.008}/>)}
    <Ring inner={0.78} outer={0.99} at={[0,0,0.60]} color="#202526"/>
    {Array.from({length:6},(_,i)=>{
      const a=i*Math.PI/3+0.2
      return <mesh key={i} position={[Math.cos(a)*0.91,Math.sin(a)*0.91,0.613]} rotation={[Math.PI/2,0,0]}>
        <cylinderGeometry args={[0.032,0.032,0.024,12]}/><meshStandardMaterial color={silver} metalness={0.7} roughness={0.4}/>
      </mesh>
    })}
    <mesh position={[-1.27,0.64,0.626]}><sphereGeometry args={[0.055,16,12]}/><meshStandardMaterial color="#a7c9a2" emissive="#526847" emissiveIntensity={0.25}/></mesh>
    <Marking text="INTRA" at={[-1.24,0.77,0.65]} width={0.65}/>
    <Marking text="M–01" at={[-1.35,-0.77,0.65]} width={0.43}/>
    {Array.from({length:15},(_,i)=><Block key={i} size={[0.32,0.014,0.018]} at={[1.47,-0.73+i*0.098,0.987]} radius={0.004} color="#393e3e"/>)}
    {actions?<>
      <RearButton at={[1.47,.51,-.72]} label="MENU" action={actions.menu}/>
      <RearButton at={[1.47,.13,-.72]} label="OK" action={actions.confirm}/>
      <RearButton at={[1.47,-.25,-.72]} label="PLAY" action={actions.playback}/>
      <RearButton at={[1.47,-.63,-.72]} label="DISP" action={actions.display}/>
    </>:[-0.18,0.15,0.48].map(y=><mesh key={y} position={[1.47,y,-0.65]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[0.072,0.072,0.07,24]}/><meshStandardMaterial color="#343839" roughness={0.56}/></mesh>)}
    <Block size={[0.68,0.055,0.77]} at={[1.35,-1.045,-0.03]} color="#272c2d" radius={0.025}/>
    <Ring inner={0.08} outer={0.18} at={[0,-1.04,0.12]} color={silver}/>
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
function Shutter({opened=false}:{opened?:boolean}) {
  return <>
    <Block size={[1.65,0.12,0.11]} at={[0,0.55,0]} color="#676e72"/>
    <Block size={[1.65,0.12,0.11]} at={[0,-0.55,0]} color="#676e72"/>
    {[-0.77,0.77].map(x=><Block key={x} size={[0.12,1.1,0.1]} at={[x,0,0]} color="#6a7374"/>)}
    {Array.from({length:5},(_,i)=><Block key={i} size={[1.42,0.16,0.045]} at={[0,-0.40+i*0.16+(opened?.97:0),0.015]} color={i%2?'#3b4347':'#303639'} radius={0.009}/>)}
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
function Profile({points,color=dark,metal=0.5,rough=0.37}: {points:[number,number][];color?:string;metal?:number;rough?:number}) {
  const profile=useMemo(()=>points.map(([r,z])=>new Vector2(r,z)),[points])
  return <mesh rotation={[Math.PI/2,0,0]}><latheGeometry args={[profile,80]}/><meshStandardMaterial color={color} metalness={metal} roughness={rough} side={DoubleSide}/></mesh>
}
function Barrel({label='35 mm  /  1:1.4',onFocus}: {label?:string;onFocus?:()=>void}) {
  return <group onClick={onFocus?e=>{e.stopPropagation();onFocus()}:undefined}>
    <Profile points={[[0.70,-0.77],[0.84,-0.77],[0.88,-0.70],[0.88,-0.54],[0.98,-0.47],[0.98,0.47],[0.94,0.55],[0.94,0.77],[0.78,0.77],[0.70,0.66],[0.70,-0.77]]}/>
    <Tube radius={0.99} length={0.55} at={[0,0,0.12]} color={rubber}/>
    <Tube radius={0.965} length={0.23} at={[0,0,-0.37]} color={rubber}/>
    {Array.from({length:84},(_,i)=>{
      const a=i*Math.PI/42
      return <group key={i} rotation={[0,0,a]}><mesh position={[0.992,0,0.12]}><boxGeometry args={[0.025,0.028,0.53]}/><meshStandardMaterial color="#45494a" roughness={0.78}/></mesh><mesh position={[0.966,0,-0.37]}><boxGeometry args={[0.02,0.024,0.20]}/><meshStandardMaterial color="#4b4f50" roughness={0.7}/></mesh></group>
    })}
    {[-0.69,-0.52,-0.23,0.43,0.65].map(z=><Ring key={z} inner={0.72} outer={0.955} at={[0,0,z]} color="#53585a"/>)}
    <Tube radius={0.957} length={0.028} at={[0,0,0.57]} color="#b5bbaa"/>
    <Marking text={label} at={[0,0.986,0.12]} width={0.92} rotation={[-Math.PI/2,0,0]}/>
    <Marking text="MF   AF" at={[0.97,0,-0.57]} width={0.3} rotation={[0,Math.PI/2,0]}/>
  </group>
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
function Glass({label='35 mm'}:{label?:string}) {
  return <>
    <Profile points={[[0.65,-0.23],[0.79,-0.23],[0.86,-0.16],[0.86,0.19],[0.81,0.24],[0.72,0.24],[0.67,0.13],[0.65,-0.23]]} color="#303638" metal={0.65}/>
    {[[-0.16,0.51,0.13],[-0.01,0.59,0.17],[0.13,0.67,0.19]].map(([z,r,d],i)=><mesh key={i} position={[0,0,z]} scale={[1,1,d]}>
      <sphereGeometry args={[r,64,32]}/>
      <meshPhysicalMaterial color={i===2?'#253c40':'#40565e'} metalness={0.42} roughness={0.075} transparent opacity={i===2?0.86:0.49} clearcoat={1} iridescence={0.85} iridescenceIOR={1.45}/>
    </mesh>)}
    <Ring inner={0.68} outer={0.84} at={[0,0,0.25]} color="#32383a"/>
    <Ring inner={0.685} outer={0.704} at={[0,0,0.255]} color="#929d9b"/>
    {Array.from({length:4},(_,i)=>{
      const a=i*Math.PI/2
      return <mesh key={i} position={[Math.cos(a)*0.79,Math.sin(a)*0.79,0.256]} rotation={[0,0,a]}>
        <planeGeometry args={[0.056,0.012]}/><meshBasicMaterial color="#d3d4c8"/>
      </mesh>
    })}
    <Marking text="INTRA OPTICS" at={[0,0.755,0.259]} width={0.65}/>
    <Marking text={label} at={[0,-0.755,0.259]} width={0.38}/>
  </>
}
function Battery() {
  return <>
    <Block size={[0.65,1.02,0.68]} color="#464d4c" radius={0.09}/>
    <Block size={[0.57,0.52,0.015]} at={[0,0,0.35]} color="#c3c8bc" radius={0.015}/>
    {Array.from({length:3},(_,i)=><Block key={i} size={[0.10,0.025,0.10]} at={[-0.18+i*0.18,0.52,0]} color="#bd9e5d" radius={0.005}/>)}
  </>
}
function Display({texture,overlay,onClick}: {texture?:Texture;overlay?:Texture;onClick?:(u:number,v:number)=>void}) {
  return <>
    <Block size={[2.83,1.62,0.17]} color={rubber} radius={0.08}/>
    <Block size={[2.61,1.39,0.04]} at={[0,0,-0.1]} color="#151f24" radius={0.025}/>
    <Block size={[2.46,1.23,0.016]} at={[0,0,-0.127]} color="#141b1e" radius={0.02}/>
    {texture&&<mesh position={[0,0,-0.14]} rotation={[0,Math.PI,0]} onClick={onClick?e=>{e.stopPropagation();if(e.uv)onClick(e.uv.x,1-e.uv.y)}:undefined}><planeGeometry args={[1.845,1.23]}/><shaderMaterial vertexShader={photoDisplayVertex} fragmentShader={photoDisplayFragment} uniforms={{photo:{value:texture}}} toneMapped={false}/></mesh>}
    {overlay&&<mesh position={[0,0,-0.142]} rotation={[0,Math.PI,0]} onClick={onClick?e=>{e.stopPropagation();if(e.uv)onClick(e.uv.x,1-e.uv.y)}:undefined}><planeGeometry args={[1.845,1.23]}/><meshBasicMaterial map={overlay} transparent depthWrite={false} toneMapped={false}/></mesh>}
    <Marking text="INTRA" at={[0,-0.66,-0.143]} width={0.37} rotation={[0,Math.PI,0]}/>
  </>
}
export interface PhysicalCameraActions {
  shutter:()=>void; mode:()=>void; dial:()=>void; power:()=>void;
  menu:()=>void; confirm:()=>void; playback:()=>void; display:()=>void; focus:()=>void; screen:(u:number,v:number)=>void;
}
function RearButton({at,label,action}:{at:Vec3;label:string;action:()=>void}){
  return <group position={at} onClick={e=>{e.stopPropagation();action()}}>
    <mesh rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.105,.105,.065,28]}/><meshStandardMaterial color="#292f30" roughness={.52}/></mesh>
    <Marking text={label} at={[0,0,-.037]} width={.20} rotation={[0,Math.PI,0]}/>
  </group>
}
function Controls({actions,modeAngle=0,dialAngle=0,pressed=false,powered=true}: {actions?:PhysicalCameraActions;modeAngle?:number;dialAngle?:number;pressed?:boolean;powered?:boolean}) {
  return <>
    <Dial at={[-1.13,0.03,0]} radius={0.3} angle={modeAngle} onTurn={actions?.mode} modeLabels={!!actions}/>
    <Dial at={[1.28,0.03,-0.12]} radius={0.29} angle={dialAngle} onTurn={actions?.dial}/>
    <mesh position={[1.52,pressed?.035:.07,.42]} onClick={actions?e=>{e.stopPropagation();actions.shutter()}:undefined}><cylinderGeometry args={[.16,.16,.09,32]}/><meshStandardMaterial color="#a1abaa" metalness={.7} roughness={.3}/></mesh>
    <group onClick={actions?e=>{e.stopPropagation();actions.power()}:undefined}>
      <Block size={[.38,.065,.21]} at={[.37,0,0]} color="#535d5d"/>
      {actions&&<><Block size={[.14,.07,.16]} at={[powered?.48:.27,.055,0]} color={powered?'#a4bc8c':'#777f7c'}/><Marking text="ON / OFF" at={[.37,.07,.18]} width={.36} rotation={[-Math.PI/2,0,0]}/></>}
    </group>
  </>
}
export interface CameraModelProps {
  progress: number
  selected: string | null
  isolated?: boolean
  fNumber?: number
  onSelect?: (id: string) => void
  screenTexture?: Texture
  screenOverlay?: Texture
  actions?: PhysicalCameraActions
  lensLabel?: string
  lensLength?: number
  modeAngle?: number
  dialAngle?: number
  pressed?: boolean
  powered?: boolean
}
export function CameraModel({progress,selected,isolated=false,fNumber=2.8,onSelect,screenTexture,screenOverlay,actions,lensLabel,lensLength=1,modeAngle,dialAngle,pressed,powered}: CameraModelProps) {
  const models: Record<string, ReactNode> = {
    body:<Body actions={actions}/>, board:<Board/>, sensor:<Sensor/>, shutter:<Shutter opened={pressed}/>, mount:<Mount/>, barrel:<group scale={[1,1,lensLength]}><Barrel label={lensLabel} onFocus={actions?.focus}/></group>,
    aperture:<Aperture fNumber={fNumber}/>, glass:<Glass label={lensLabel?.split(' f/')[0]}/>, battery:<Battery/>, display:<Display texture={screenTexture} overlay={screenOverlay} onClick={actions?.screen}/>, controls:<Controls actions={actions} modeAngle={modeAngle} dialAngle={dialAngle} pressed={pressed} powered={powered}/>,
  }
  return <group position={[0,0,-0.65]}>
    {cameraParts.filter(part=>!isolated || !selected || part.id===selected).map(part=><AssemblyPart key={part.id}
      id={part.id} base={isolated?[0,0,0.9]:actions&&part.id==='glass'?[0,0,2.12+.77*(lensLength-1)]:actions&&part.id==='barrel'?[0,0,1.43+.77*(lensLength-1)]:part.base} offset={part.offset} progress={isolated?0:progress} selected={selected===part.id}
      onSelect={onSelect}>{models[part.id]}</AssemblyPart>)}
  </group>
}
