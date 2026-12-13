import { useMemo } from 'react'
import { Color, Group, MathUtils } from 'three'
import type { SceneId } from './photography'
import { scenarios } from './photography'

function Box({p,size,color,roughness=.8}: {p:[number,number,number];size:[number,number,number];color:string;roughness?:number}){
  return <mesh position={p}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={roughness}/></mesh>
}
function Sphere({p,r,color,emissive=false}: {p:[number,number,number];r:number;color:string;emissive?:boolean}){
  return <mesh position={p}><sphereGeometry args={[r,24,16]}/><meshStandardMaterial color={color} emissive={emissive?color:'#000000'} emissiveIntensity={emissive?2:0}/></mesh>
}
function Tree({x,z,scale=1,palm=false}:{x:number;z:number;scale?:number;palm?:boolean}){
  return <group position={[x,0,z]} scale={scale}>
    <mesh position={[0,1.5,0]} rotation={[0,0,palm?-.12:0]}><cylinderGeometry args={[.12,.22,3,10]}/><meshStandardMaterial color={palm?'#937759':'#5c4937'}/></mesh>
    {palm?Array.from({length:9},(_,i)=><group key={i} position={[.15,3,0]} rotation={[0,i*Math.PI*2/9,0]}><mesh position={[.85,-.15,0]} rotation={[0,0,-.25]} scale={[1.2,.13,.35]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={i%2?'#486f42':'#65834e'}/></mesh></group>):[0,1,2].map(i=><mesh key={i} position={[0,1.7+i*.7,0]}><coneGeometry args={[1.05-i*.22,1.6,9]}/><meshStandardMaterial color={['#36594a','#416957','#527963'][i]}/></mesh>)}
  </group>
}
function Boat({x,z,color}:{x:number;z:number;color:string}){
  return <group position={[x,.14,z]}><mesh scale={[1.2,.25,.42]}><sphereGeometry args={[1,24,12]}/><meshStandardMaterial color={color}/></mesh><Box p={[0,.82,0]} size={[.045,1.65,.045]} color="#e6d9bb"/><mesh position={[.39,.85,0]} rotation={[0,0,-.5]}><coneGeometry args={[.55,1.42,3]}/><meshStandardMaterial color="#eee1c6" side={2}/></mesh></group>
}
function Car({color}:{color:string}){
  return <><Box p={[0,.48,0]} size={[2.35,.62,1.12]} color={color} roughness={.28}/><Box p={[.05,.91,0]} size={[1.15,.36,1]} color="#344957" roughness={.2}/>{[-.73,.73].flatMap(x=>[-.57,.57].map(z=><mesh key={x+':'+z} position={[x,.27,z]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.27,.27,.19,20]}/><meshStandardMaterial color="#1a2022"/></mesh>))}{[-.38,.38].map(z=><mesh key={z} position={[1.19,.52,z]}><boxGeometry args={[.05,.14,.22]}/><meshStandardMaterial color="#fff4c3" emissive="#fff4c3" emissiveIntensity={1.5}/></mesh>)}</>
}
function Building({x,z,h,w,night}:{x:number;z:number;h:number;w:number;night:boolean}){
  return <group position={[x,0,z]}><Box p={[0,h/2,0]} size={[w,h,3]} color={night?'#344255':'#87948f'}/>
    {Array.from({length:Math.floor(h/1.1)},(_,row)=>Array.from({length:Math.max(2,Math.floor(w/.7))},(_,col)=><mesh key={row+':'+col} position={[-w/2+.4+col*.7,.6+row*1.1,1.51]}><planeGeometry args={[.39,.58]}/><meshStandardMaterial color={night?(row+col)%3?'#e1bd83':'#23334e':'#435e6b'} emissive={night&&(row+col)%3?'#e3a85a':'#000000'} emissiveIntensity={night?1.8:0}/></mesh>))}
  </group>
}
function Landscape({beach}:{beach:boolean}){
  const mountains=useMemo(()=>Array.from({length:14},(_,i)=>({x:(i-6.5)*5.3,z:-33-(i%3)*7,h:3+Math.sin(i*1.7)**2*7,r:5+i%3})),[])
  return <>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.04,0]}><planeGeometry args={[160,160]}/><meshStandardMaterial color={beach?'#dccca6':'#7b8a67'}/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.005,-32]}><planeGeometry args={[160,56]}/><meshStandardMaterial color={beach?'#398f9f':'#637f88'} metalness={.18} roughness={.32}/></mesh>
    {Array.from({length:22},(_,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[(i%5-2)*5,.025,-5-i*1.4]} scale={[2+i%4,.055,1]}><planeGeometry args={[2,1]}/><meshBasicMaterial color={beach?'#cbe9df':'#e1ad7b'} transparent opacity={.46}/></mesh>)}
    {!beach&&mountains.map((m,i)=><mesh key={i} position={[m.x,m.h*.32,m.z]}><coneGeometry args={[m.r,m.h,5+i%3]}/><meshStandardMaterial color={['#657268','#748178','#87918a'][i%3]}/></mesh>)}
    {[-6,-3.4,4.7,8].map((x,i)=><Tree key={x} x={x} z={-2-i*.8} scale={.85+i%2*.3} palm={beach}/>)}
    <group position={[-1.8,0,-3.4]}><Box p={[0,.32,0]} size={[1.35,.12,.5]} color="#a28b6d"/>{[-.52,.52].map(x=><Box key={x} p={[x,.15,0]} size={[.11,.3,.42]} color="#5e6357"/>)}</group>
    {beach&&<group position={[2.1,0,-3]}><mesh position={[0,1.4,0]}><cylinderGeometry args={[.035,.045,2.8,12]}/><meshStandardMaterial color="#b2a58c"/></mesh><mesh position={[0,2.6,0]}><coneGeometry args={[1.15,.46,12]}/><meshStandardMaterial color="#b85c43"/></mesh></group>}
    <group name="moving-subject" position={[0,0,-11]}><Boat x={0} z={0} color={beach?'#c66d45':'#e4cda5'}/></group>
    <Sphere p={[-14,beach?17:5,-50]} r={beach?1.5:2.6} color={beach?'#fff3d0':'#ffd58f'} emissive/>
  </>
}
function City({night}:{night:boolean}){
  return <>
    <mesh rotation={[-Math.PI/2,0,0]}><planeGeometry args={[150,150]}/><meshStandardMaterial color={night?'#2b303a':'#777b79'}/></mesh>
    <Box p={[0,.01,-8]} size={[100,.025,5]} color="#3f474b"/>
    {Array.from({length:30},(_,i)=><Box key={i} p={[(i-15)*2.4,.032,-8]} size={[1.15,.018,.07]} color="#d8cbaa"/>)}
    <Box p={[0,.12,-11.3]} size={[100,.24,1.7]} color="#a1a29a"/>
    {Array.from({length:12},(_,i)=><Building key={i} x={(i-5.5)*4.2} z={-15-(i%2)*1.3} h={5+(i*7%8)} w={3.6} night={night}/>)}
    {[-8,-3,4,9].map(x=><group key={x} position={[x,0,-10.9]}><Box p={[0,2,0]} size={[.07,4,.07]} color="#4b5558"/><Box p={[.45,3.98,0]} size={[.9,.08,.08]} color="#4b5558"/><Sphere p={[.86,3.9,0]} r={.13} color="#ffe4ab" emissive={night}/>{night&&<pointLight position={[.86,3.65,0]} color="#ffbd72" intensity={20} distance={8}/>}</group>)}
    <group name="moving-subject" position={[0,0,-7.4]}><Car color="#bd5141"/></group>
    <group position={[-4.4,0,-5]}><Box p={[0,.44,0]} size={[1,.13,.42]} color="#b19a76"/><Box p={[0,.8,-.22]} size={[1,.53,.1]} color="#8e765c"/></group>
  </>
}
function Studio(){
  return <>
    <mesh rotation={[-Math.PI/2,0,0]}><planeGeometry args={[80,80]}/><meshStandardMaterial color="#777d72"/></mesh>
    <Box p={[0,3,-12]} size={[24,6,.1]} color="#495d59"/>
    {[-3,3].map((x,i)=><group key={x} position={[x,0,-5.5-i*3]}><Box p={[0,.55,0]} size={[.85,1.1,.85]} color={i?'#a89070':'#d6c7a2'}/><Sphere p={[0,1.45,0]} r={.35} color={i?'#b76b4f':'#6c8e8b'}/></group>)}
    <group position={[0,0,-5]}><Box p={[0,.4,0]} size={[1.5,.8,1.1]} color="#b5aa90"/><mesh position={[0,1.25,0]} scale={[.47,.65,.33]}><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color="#bd967a"/></mesh><mesh position={[0,1.95,0]}><sphereGeometry args={[.38,32,24]}/><meshStandardMaterial color="#cfa78a"/></mesh><mesh position={[0,2.14,-.06]} scale={[1,.5,1]}><sphereGeometry args={[.4,24,16]}/><meshStandardMaterial color="#51453e"/></mesh></group>
    <group name="moving-subject" position={[0,0,-9]}><Sphere p={[0,1.1,0]} r={.35} color="#c5b086"/></group>
    <spotLight position={[-4,5,0]} angle={.55} penumbra={.8} intensity={90} color="#ffdfbb"/><pointLight position={[3,3,-4]} intensity={22} color="#b9dce5" distance={12}/>
  </>
}
export function World({id}:{id:SceneId}){
  const scene=scenarios.find(s=>s.id===id)??scenarios[0]
  return <>
    <color attach="background" args={[scene.sky]}/>
    <fog attach="fog" args={[scene.fog,22,85]}/>
    <hemisphereLight args={[new Color(scene.sky),new Color('#77756a'),id==='night'?.65:1.15]}/>
    <directionalLight position={[-8,id==='sunset'?5:12,-10]} color={scene.sun} intensity={scene.intensity}/>
    {id==='sunset'||id==='beach'?<Landscape beach={id==='beach'}/>:id==='studio'?<Studio/>:<City night={id==='night'}/>}
  </>
}
export function animateWorld(world:Group|import('three').Scene,id:SceneId,time:number){
  const subject=world.getObjectByName('moving-subject')
  if(subject)subject.position.x=id==='street'||id==='night'?MathUtils.euclideanModulo(time*5+9,18)-9:Math.sin(time*(id==='studio'?.7:.24))*(id==='studio'?2.3:5)
}
