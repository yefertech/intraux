import { useEffect, useMemo } from 'react'
import { BackSide, CanvasTexture, Color, Float32BufferAttribute, BufferGeometry, RepeatWrapping, SRGBColorSpace, ShaderMaterial, PlaneGeometry, DoubleSide } from 'three'
import type { SceneId } from './photography'

function rng(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function useSurface(kind:'sand'|'grass'|'road'|'studio'|'moon'){
  const texture=useMemo(()=>{
    const c=document.createElement('canvas');c.width=512;c.height=256
    const ctx=c.getContext('2d')!
    const rand=rng(739)
    const base={sand:[193,170,125],grass:[99,111,76],road:[84,91,92],studio:[120,125,119],moon:[173,178,181]}[kind]
    const pixels=ctx.createImageData(c.width,c.height)
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const i=(y*c.width+x)*4
      const v=(rand()-.5)*(kind==='moon'?24:35)+Math.sin(x*.13+Math.sin(y*.17)*3)*5+Math.sin(y*.033+x*.019)*7
      for(let k=0;k<3;k++)pixels.data[i+k]=Math.max(0,Math.min(255,base[k]+v))
      pixels.data[i+3]=255
    }
    ctx.putImageData(pixels,0,0)
    if(kind==='moon'){
      for(let i=0;i<58;i++){
        const x=rand()*512,y=rand()*256,r=3+rand()**2*29
        const g=ctx.createRadialGradient(x-r*.2,y-r*.2,0,x,y,r)
        g.addColorStop(0,'#535a6260');g.addColorStop(.65,'#60656a50');g.addColorStop(.83,'#e3e4e18a');g.addColorStop(1,'#a5aaaf00')
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
      }
      for(const [x,y,r] of [[164,81,52],[251,118,45],[92,148,38],[341,65,33]]){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#58616a8a');g.addColorStop(1,'#58616a00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
    }
    const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=4
    if(kind!=='moon'){t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(40,40)}
    return t
  },[kind])
  useEffect(()=>()=>texture.dispose(),[texture])
  return texture
}
export function Ground({kind,size=180,y=-.025}:{kind:'sand'|'grass'|'road'|'studio';size?:number;y?:number}){
  const map=useSurface(kind)
  return <mesh rotation={[-Math.PI/2,0,0]} position={[0,y,0]}><planeGeometry args={[size,size]}/><meshStandardMaterial map={map} roughness={.94}/></mesh>
}
export function SkyDome({id}:{id:SceneId}){
  const palette:Record<SceneId,[string,string,string]>={sunset:['#604b79','#eea173','#cbd0c7'],beach:['#428ec5','#c5e5eb','#d6ddd5'],street:['#7ba8cb','#c0d4de','#abb5b0'],night:['#0b1432','#394660','#202633'],studio:['#3c4745','#6c7570','#666c67'],astro:['#030714','#111c37','#202b40']}
  const material=useMemo(()=>{const colors=palette[id];return new ShaderMaterial({side:BackSide,depthWrite:false,fog:false,toneMapped:false,
    uniforms:{zenith:{value:new Color(colors[0])},horizon:{value:new Color(colors[1])},ground:{value:new Color(colors[2])},sunset:{value:id==='sunset'?1:0},clouds:{value:id==='sunset'||id==='beach'||id==='street'?1:0}},
    vertexShader:'varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`varying vec3 vDir;uniform vec3 zenith;uniform vec3 horizon;uniform vec3 ground;uniform float sunset;uniform float clouds;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 d=normalize(vDir);float y=d.y;vec3 c=mix(horizon,zenith,smoothstep(0.0,.9,y));c=mix(c,ground,smoothstep(0.0,.35,-y));float glow=pow(max(0.,dot(d,normalize(vec3(-.25,.09,-1.)))),12.);c+=vec3(.42,.19,.055)*glow*sunset;vec2 p=d.xz/max(.10,y)*2.7;float v=n(p)*.55+n(p*2.2)*.28+n(p*4.7)*.12+n(p*9.2)*.05;float cloud=smoothstep(.52,.72,v)*smoothstep(.035,.15,y)*(1.-smoothstep(.70,1.,y))*clouds;c=mix(c,mix(vec3(.76,.84,.87),vec3(.82,.44,.26),sunset),cloud*.65);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`})},[id])
  useEffect(()=>()=>material.dispose(),[material])
  return <mesh name="sky-dome" renderOrder={-10} material={material}><sphereGeometry args={[180,40,24]}/></mesh>
}
export function Celestial({stars=true}:{stars?:boolean}){
  const geometry=useMemo(()=>{
    const r=rng(2026), positions:number[]=[], colors:number[]=[]
    const c=new Color()
    for(let i=0;i<2300;i++){
      const a=r()*Math.PI*2,y=.025+r()*.975,b=Math.sqrt(1-y*y)
      positions.push(Math.cos(a)*155*b,y*155,Math.sin(a)*155*b)
      const brightness=.10+r()**3*.95
      c.setRGB(brightness*(.85+r()*.25),brightness,brightness*(.84+r()*.35))
      colors.push(c.r,c.g,c.b)
    }
    const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(positions,3));g.setAttribute('color',new Float32BufferAttribute(colors,3));return g
  },[])
  const moon=useSurface('moon')
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <>
    {stars&&<points geometry={geometry} renderOrder={-8}><pointsMaterial vertexColors size={.15} sizeAttenuation transparent opacity={.92} depthWrite={false} fog={false} toneMapped={false}/></points>}
    <mesh position={[15,24,-133]} rotation={[.2,-.35,.1]} renderOrder={-7}><sphereGeometry args={[.94,48,32]}/><meshBasicMaterial map={moon} color="#e2e6ed" fog={false} toneMapped={false} depthWrite={false}/></mesh>
  </>
}
export function Water({beach}:{beach:boolean}){
  const material=useMemo(()=>new ShaderMaterial({side:DoubleSide,uniforms:{time:{value:0},tint:{value:new Color(beach?'#2b899a':'#556c83')},foam:{value:new Color(beach?'#c7ebe1':'#e5b98c')},sunset:{value:beach?0:1}},
    vertexShader:`varying vec2 vUv;uniform float time;void main(){vUv=uv;vec3 p=position;p.z=.035*sin(p.y*.6+time*1.3)*sin(p.x*.35-time*.7);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform float time;uniform vec3 tint;uniform vec3 foam;uniform float sunset;
    void main(){float wave=sin(vUv.y*170.+sin(vUv.x*43.+time*.5)*1.7-time*1.4);float fine=sin(vUv.x*310.+vUv.y*220.+time*2.);float crest=smoothstep(.84,1.,wave)*(.32+.22*fine);float shore=exp(-vUv.y*45.);vec3 c=mix(tint*.8,tint*1.4,.5+.22*wave+.07*fine);c=mix(c,foam,crest*.48+shore*.22);float path=exp(-pow((vUv.x-.43+sin(vUv.y*135.+time)*.008)*26.,2.));c+=vec3(.55,.23,.055)*path*sunset*(.3+.7*max(0.,wave));gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`}),[beach])
  useEffect(()=>()=>material.dispose(),[material])
  return <mesh name="water-surface" material={material} position={[0,.018,-32]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[180,56,70,30]}/></mesh>
}
export function Ridge({night=false,layer=0}:{night?:boolean;layer?:number}){
  const geometry=useMemo(()=>{
    const g=new PlaneGeometry(180,26,80,12);g.rotateX(-Math.PI/2)
    const a=g.attributes.position
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),z=a.getZ(i)
      const ridge=Math.max(0,1-Math.abs(z)/13)
      const h=3+Math.sin(x*.16+layer*2)**2*7+Math.sin(x*.39+layer)**2*3+Math.sin(x*.08+1.5)*2
      a.setY(i,ridge*h*(1+layer*.20))
    }
    g.computeVertexNormals();return g
  },[layer])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <mesh geometry={geometry} position={[0,-.2,-38-layer*23]}><meshStandardMaterial color={night?['#26394a','#253246','#202b40'][layer%3]:['#65766b','#84908b','#a0a3a2'][layer%3]} roughness={1}/></mesh>
}
export function Rocks({night=false,beach=false}:{night?:boolean;beach?:boolean}){
  const rocks=useMemo(()=>{const r=rng(731);return Array.from({length:46},(_,i)=>({x:(r()-.5)*42,z:2-r()*26,s:.14+r()*.55,rot:r()*6.28,shade:i%3}))},[])
  return <group>{rocks.map((r,i)=><mesh key={i} position={[r.x,r.s*.22,r.z]} rotation={[.2,r.rot,.1]} scale={[r.s*1.5,r.s*.68,r.s]}><dodecahedronGeometry args={[1,0]}/><meshStandardMaterial color={night?['#30383d','#3b454a','#484b4d'][r.shade]:beach?['#a99879','#bbaa8e','#c6bca4'][r.shade]:['#73776b','#96907c','#5c655e'][r.shade]} roughness={1}/></mesh>)}</group>
}
export function StudioLights(){
  return <group>{[-1,1].map((side,i)=><group key={side} position={[side*4.5,0,-3.8-i*2]}>
    <mesh position={[0,1.35,0]}><cylinderGeometry args={[.035,.055,2.7,12]}/><meshStandardMaterial color="#242a2a" metalness={.6}/></mesh>
    {[0,1,2].map(j=><mesh key={j} position={[0,.08,0]} rotation={[0,j*Math.PI*2/3,0]}><boxGeometry args={[1.3,.06,.06]}/><meshStandardMaterial color="#242a2a"/></mesh>)}
    <group position={[0,2.8,0]} rotation={[0,side*.5,side*.1]}>
      <mesh><boxGeometry args={[1.2,1.6,.28]}/><meshStandardMaterial color="#313536"/></mesh>
      <mesh position={[0,0,.15]}><planeGeometry args={[1.1,1.5]}/><meshBasicMaterial color="#fff2d9" toneMapped={false}/></mesh>
    </group>
  </group>)}</group>
}
