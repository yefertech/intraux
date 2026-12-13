import { useEffect, useMemo } from 'react'
import { BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, MathUtils, Mesh, ShaderMaterial, SRGBColorSpace } from 'three'
import { Ground, SkyDome, Celestial, Water, Ridge, Rocks, StudioLights } from './EnvironmentDetails'
import type { SceneId } from './photography'
import { scenarios } from './photography'

function Box({p,size,color,roughness=.8}: {p:[number,number,number];size:[number,number,number];color:string;roughness?:number}){
  return <mesh position={p}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={roughness}/></mesh>
}
function Sphere({p,r,color,emissive=false}: {p:[number,number,number];r:number;color:string;emissive?:boolean}){
  return <mesh position={p}><sphereGeometry args={[r,24,16]}/><meshStandardMaterial color={color} emissive={emissive?color:'#000000'} emissiveIntensity={emissive?2:0}/></mesh>
}
function Tree({x,z,scale=1,palm=false}:{x:number;z:number;scale?:number;palm?:boolean}){
  const leaf=useMemo(()=>{
    const vertices:number[]=[],uv:number[]=[]
    for(let j=0;j<12;j++){
      const t=j/12,u=(j+1)/12
      const pt=(v:number,side:number)=>[v*1.9,-.48*v*v+.20*Math.sin(v*Math.PI),side*.26*Math.sin(v*Math.PI)*(.8+.2*Math.cos(v*45))]
      const a=pt(t,-1),b=pt(t,1),c=pt(u,-1),d=pt(u,1)
      vertices.push(...a,...b,...c,...b,...d,...c);uv.push(t,0,t,1,u,0,t,1,u,1,u,0)
    }
    const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(vertices,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
  },[])
  useEffect(()=>()=>leaf.dispose(),[leaf])
  return <group position={[x,0,z]} scale={scale}>
    {Array.from({length:7},(_,i)=><mesh key={i} position={[palm?i*.025:0,.22+i*.44,0]} rotation={[0,0,palm?-.055:0]}><cylinderGeometry args={[.13-i*.006,.17-i*.006,.47,10]}/><meshStandardMaterial color={palm?(i%2?'#8a745a':'#ac9071'):(i%2?'#67503e':'#755d46')} roughness={.98}/></mesh>)}
    {palm?<>
      <mesh position={[.17,3.13,0]}><sphereGeometry args={[.23,12,8]}/><meshStandardMaterial color="#54633c"/></mesh>
      {Array.from({length:12},(_,i)=><group key={i} position={[.17,3.05+(i%2)*.13,0]} rotation={[0,i*Math.PI*2/12,(i%3-1)*.14]}>
        <mesh geometry={leaf}><meshStandardMaterial color={i%3===0?'#8a9c4e':i%2?'#567d42':'#3b633a'} roughness={.85} side={2}/></mesh>
        <mesh position={[.85,-.06,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.013,.022,1.65,5]}/><meshStandardMaterial color="#94a666"/></mesh>
      </group>)}
      {[-.16,.12,.31].map((a,i)=><mesh key={a} position={[a,2.93,(i%2-.5)*.3]}><sphereGeometry args={[.12,10,8]}/><meshStandardMaterial color="#7a6545"/></mesh>)}
    </>:<>
      {[0,1,2,3].map(i=><mesh key={i} position={[0,1.45+i*.62,0]}><coneGeometry args={[1.20-i*.23,1.8-i*.14,12]}/><meshStandardMaterial color={['#345744','#3d644e','#4d7458','#628468'][i]} roughness={.95}/></mesh>)}
      {Array.from({length:7},(_,i)=><mesh key={i} position={[Math.cos(i*2.4)*.62,1.65+(i%3)*.39,Math.sin(i*2.4)*.62]} rotation={[0,i,Math.cos(i)*.28]} scale={[.52,.8,.52]}><coneGeometry args={[1,1.7,8]}/><meshStandardMaterial color={i%2?'#416a50':'#526f4e'}/></mesh>)}
    </>}
  </group>
}
function Boat({x,z,color}:{x:number;z:number;color:string}){
  const sail=useMemo(()=>{
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute([.04,.38,0,.04,1.8,0,.97,.38,.03],3))
    g.computeVertexNormals();return g
  },[])
  useEffect(()=>()=>sail.dispose(),[sail])
  return <group position={[x,.14,z]}>
    <mesh scale={[1.2,.25,.42]}><sphereGeometry args={[1,32,16]}/><meshStandardMaterial color={color} roughness={.43}/></mesh>
    <mesh position={[0,.12,0]} scale={[1.04,.12,.36]}><sphereGeometry args={[1,24,12]}/><meshStandardMaterial color="#d9c7a2" roughness={.8}/></mesh>
    <Box p={[0,.93,0]} size={[.045,1.85,.045]} color="#e6d9bb"/>
    <mesh geometry={sail}><meshStandardMaterial color="#eee1c6" roughness={.9} side={2}/></mesh>
    <mesh geometry={sail} rotation={[0,Math.PI,0]} scale={[.59,.80,1]}><meshStandardMaterial color="#f1e8d5" roughness={.9} side={2}/></mesh>
    <Box p={[.47,.38,0]} size={[.95,.027,.027]} color="#b49b76"/>
  </group>
}
function Car({color}:{color:string}){
  return <><Box p={[0,.48,0]} size={[2.35,.62,1.12]} color={color} roughness={.28}/><Box p={[.05,.91,0]} size={[1.15,.36,1]} color="#344957" roughness={.2}/>{[-.73,.73].flatMap(x=>[-.57,.57].map(z=><mesh key={x+':'+z} position={[x,.27,z]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.27,.27,.19,20]}/><meshStandardMaterial color="#1a2022"/></mesh>))}{[-.38,.38].map(z=><mesh key={z} position={[1.19,.52,z]}><boxGeometry args={[.05,.14,.22]}/><meshStandardMaterial color="#fff4c3" emissive="#fff4c3" emissiveIntensity={1.5}/></mesh>)}</>
}
function Building({x,z,h,w,night}:{x:number;z:number;h:number;w:number;night:boolean}){
  // Una fachada texturizada evita centenares de geometrías de ventana.
  const facade=useMemo(()=>{
    const c=document.createElement('canvas');c.width=256;c.height=512
    const ctx=c.getContext('2d')!
    ctx.fillStyle=night?'#344255':'#87948f';ctx.fillRect(0,0,256,512)
    const floors=Math.max(3,Math.floor(h/1.1)),columns=Math.max(3,Math.floor(w/.7))
    const cw=256/columns,ch=512/floors
    for(let row=0;row<floors;row++){
      ctx.fillStyle=night?'#2a3444':'#6f7b77';ctx.fillRect(0,row*ch,256,3)
      for(let col=0;col<columns;col++){
        const lx=col*cw+cw*.18,ly=row*ch+ch*.16,ww=cw*.64,wh=ch*.64
        ctx.fillStyle=night?'#172131':'#657674';ctx.fillRect(lx-3,ly-3,ww+6,wh+6)
        const lit=(row*13+col*7+Math.round(x*3))%5!==0
        ctx.fillStyle=night?(lit?'#eac58b':'#24334c'):'#46616c';ctx.fillRect(lx,ly,ww,wh)
        ctx.fillStyle=night?(lit?'#b18b64':'#394a5b'):'#94adb1';ctx.fillRect(lx,ly,ww*.17,wh)
        ctx.fillStyle=night?'#5d6370':'#a9b2a8';ctx.fillRect(lx+ww*.5,ly,2,wh);ctx.fillRect(lx,ly+wh*.47,ww,2)
      }
    }
    ctx.fillStyle=night?'#232c38':'#b5b4a2';ctx.fillRect(0,0,256,8)
    const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t
  },[h,w,night,x])
  useEffect(()=>()=>facade.dispose(),[facade])
  return <group position={[x,0,z]}>
    <Box p={[0,h/2,0]} size={[w,h,3]} color={night?'#344255':'#87948f'}/>
    <mesh position={[0,h/2,1.512]}><planeGeometry args={[w,h]}/><meshStandardMaterial map={facade} emissiveMap={night?facade:undefined} emissive={night?'#8d8067':'#000000'} emissiveIntensity={night?.65:0} roughness={.72}/></mesh>
    <Box p={[0,h+.08,0]} size={[w+.18,.16,3.15]} color={night?'#273544':'#a3a89f'}/>
    <Box p={[-w*.27,h+.3,-.4]} size={[w*.25,.55,.82]} color={night?'#344453':'#7f8c89'}/>
    <Box p={[0,.65,1.54]} size={[w*.32,1.3,.06]} color={night?'#1e2a3b':'#536966'}/>
  </group>
}
function Landscape({beach}:{beach:boolean}){
  return <>
    <Ground kind={beach?'sand':'grass'}/>
    <Water beach={beach}/>
    {!beach&&[0,1,2].map(layer=><Ridge key={layer} layer={layer}/>)}
    <Rocks beach={beach}/>
    {[-11,-7,7,11].map((x,i)=><Tree key={x} x={x} z={5+i%2*4} scale={1+i*.12} palm={beach}/>)}
    {[-9,-5,6,10].map((x,i)=><Tree key={x} x={x} z={-16-i*2} scale={1.2} palm={beach}/>)}
    {[-6,-3.4,4.7,8].map((x,i)=><Tree key={x} x={x} z={-2-i*.8} scale={.85+i%2*.3} palm={beach}/>)}
    <group position={[-1.8,0,-3.4]}><Box p={[0,.32,0]} size={[1.35,.12,.5]} color="#a28b6d"/>{[-.52,.52].map(x=><Box key={x} p={[x,.15,0]} size={[.11,.3,.42]} color="#5e6357"/>)}</group>
    {beach&&<group position={[2.1,0,-3]}><mesh position={[0,1.4,0]}><cylinderGeometry args={[.035,.045,2.8,12]}/><meshStandardMaterial color="#b2a58c"/></mesh><mesh position={[0,2.6,0]}><coneGeometry args={[1.15,.46,12]}/><meshStandardMaterial color="#b85c43"/></mesh></group>}
    <group name="moving-subject" position={[0,0,-11]}><Boat x={0} z={0} color={beach?'#c66d45':'#e4cda5'}/></group>
    <Sphere p={[-14,beach?17:5,-50]} r={beach?1.5:2.6} color={beach?'#fff3d0':'#ffd58f'} emissive/>
  </>
}
function City({night}:{night:boolean}){
  return <>
    <Ground kind="road"/>
    <Box p={[0,.01,-8]} size={[100,.025,5]} color="#3f474b"/>
    {Array.from({length:30},(_,i)=><Box key={i} p={[(i-15)*2.4,.032,-8]} size={[1.15,.018,.07]} color="#d8cbaa"/>)}
    <Box p={[0,.12,-11.3]} size={[100,.24,1.7]} color="#a1a29a"/>
    {Array.from({length:12},(_,i)=><Building key={i} x={(i-5.5)*4.2} z={-15-(i%2)*1.3} h={5+(i*7%8)} w={3.6} night={night}/>)}
    {[-8,-3,4,9].map(x=><group key={x} position={[x,0,-10.9]}><Box p={[0,2,0]} size={[.07,4,.07]} color="#4b5558"/><Box p={[.45,3.98,0]} size={[.9,.08,.08]} color="#4b5558"/><Sphere p={[.86,3.9,0]} r={.13} color="#ffe4ab" emissive={night}/>{night&&<pointLight position={[.86,3.65,0]} color="#ffbd72" intensity={20} distance={8}/>}</group>)}
    {[0,1].map(side=><group key={side} position={[side?15:-15,0,2]} rotation={[0,side?Math.PI/2:-Math.PI/2,0]}>{[-8,-3,3,8].map((x,i)=><Building key={x} x={x} z={-4} h={4+i%3*2} w={4} night={night}/>)}</group>)}
    <group position={[0,0,18]} rotation={[0,Math.PI,0]}>{[-10,-5,0,5,10].map((x,i)=><Building key={x} x={x} z={-2} h={5+i%3*2} w={4.3} night={night}/>)}</group>
    {[-6,-1.2,5.7].map((x,i)=><group key={x} position={[x,0,-12.7]}><Box p={[0,.48,0]} size={[1,.95,.62]} color={['#74654e','#496567','#835c4e'][i]}/><Box p={[0,1.02,0]} size={[1.2,.12,.76]} color="#c7b58e"/></group>)}
    <group name="moving-subject" position={[0,0,-7.4]}><Car color="#bd5141"/></group>
    <group position={[-4.4,0,-5]}><Box p={[0,.44,0]} size={[1,.13,.42]} color="#b19a76"/><Box p={[0,.8,-.22]} size={[1,.53,.1]} color="#8e765c"/></group>
  </>
}
function Studio(){
  return <>
    <Ground kind="studio" size={80}/><StudioLights/>
    <Box p={[0,3,-12]} size={[24,6,.1]} color="#495d59"/><Box p={[-12,3,0]} size={[.1,6,24]} color="#68736e"/><Box p={[12,3,0]} size={[.1,6,24]} color="#68736e"/><Box p={[0,3,12]} size={[24,6,.1]} color="#626d67"/>
    {[-3,3].map((x,i)=><group key={x} position={[x,0,-5.5-i*3]}><Box p={[0,.55,0]} size={[.85,1.1,.85]} color={i?'#a89070':'#d6c7a2'}/><Sphere p={[0,1.45,0]} r={.35} color={i?'#b76b4f':'#6c8e8b'}/></group>)}
    <group position={[0,0,-5]}><Box p={[0,.4,0]} size={[1.5,.8,1.1]} color="#b5aa90"/><mesh position={[0,1.25,0]} scale={[.47,.65,.33]}><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color="#bd967a"/></mesh><mesh position={[0,1.95,0]}><sphereGeometry args={[.38,32,24]}/><meshStandardMaterial color="#cfa78a"/></mesh><mesh position={[0,2.14,-.06]} scale={[1,.5,1]}><sphereGeometry args={[.4,24,16]}/><meshStandardMaterial color="#51453e"/></mesh><mesh position={[0,1.25,.015]} scale={[.49,.57,.35]}><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color="#526b63" roughness={.85}/></mesh><mesh position={[0,1.61,0]}><cylinderGeometry args={[.15,.17,.26,20]}/><meshStandardMaterial color="#bd967a"/></mesh>{[-1,1].map(side=><group key={side} position={[side*.15,1.99,.33]}><mesh><sphereGeometry args={[.035,12,10]}/><meshStandardMaterial color="#3b3531"/></mesh><mesh position={[0,.075,0]} scale={[1.4,.3,.35]}><sphereGeometry args={[.05,12,8]}/><meshStandardMaterial color="#51453e"/></mesh></group>)}<mesh position={[0,1.89,.355]} scale={[.55,1,.7]}><sphereGeometry args={[.075,16,12]}/><meshStandardMaterial color="#cfa78a"/></mesh></group>
    <group name="moving-subject" position={[0,0,-9]}><Sphere p={[0,1.1,0]} r={.35} color="#c5b086"/></group>
    <spotLight position={[-4,5,0]} angle={.55} penumbra={.8} intensity={90} color="#ffdfbb"/><pointLight position={[3,3,-4]} intensity={22} color="#b9dce5" distance={12}/>
  </>
}
function Astro(){
  return <>
    <Ground kind="grass"/>
    {[0,1,2].map(layer=><Ridge key={layer} layer={layer} night/>)}
    <Rocks night/>
    {[-15,-10,-6,5,10,15].map((x,i)=><Tree key={x} x={x} z={-9-i%3*4} scale={1.2+i%2*.35}/>)}
    {[-11,8].map((x,i)=><Tree key={x} x={x} z={9+i*2} scale={1.4}/>)}
    <group position={[-2,0,-5]}><Box p={[0,.16,0]} size={[1.6,.32,.55]} color="#424b4d"/><Box p={[0,.46,-.21]} size={[1.6,.28,.13]} color="#52605e"/></group>
  </>
}
export function World({id}:{id:SceneId}){
  const scene=scenarios.find(s=>s.id===id)??scenarios[0]
  return <>
    <color attach="background" args={[scene.sky]}/>
    <fog attach="fog" args={[scene.fog,32,id==='astro'?145:100]}/>
    <group name="celestial-sky"><SkyDome id={id}/>{(id==='night'||id==='astro')&&<Celestial stars/>}</group>
    <hemisphereLight args={[new Color(scene.sky),new Color('#77756a'),id==='astro'?.26:id==='night'?.65:1.15]}/>
    <directionalLight position={[-8,id==='sunset'?5:12,-10]} color={scene.sun} intensity={scene.intensity}/>
    {id==='sunset'||id==='beach'?<Landscape beach={id==='beach'}/>:id==='studio'?<Studio/>:id==='astro'?<Astro/>:<City night={id==='night'}/>}
  </>
}
export function animateWorld(world:Group|import('three').Scene,id:SceneId,time:number){
  const water=world.getObjectByName('water-surface')
  if(water instanceof Mesh&&water.material instanceof ShaderMaterial)water.material.uniforms.time.value=time
  const subject=world.getObjectByName('moving-subject')
  if(subject)subject.position.x=id==='street'||id==='night'?MathUtils.euclideanModulo(time*5+9,18)-9:Math.sin(time*(id==='studio'?.7:.24))*(id==='studio'?2.3:5)
}
