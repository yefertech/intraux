import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { CanvasTexture, DepthTexture, HalfFloatType, MathUtils, Mesh, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Raycaster, Scene as ThreeScene, ShaderMaterial, SRGBColorSpace, TextureLoader, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget } from 'three'
import type { Texture } from 'three'
import { CameraModel } from '../CameraModel'
import type { PhysicalCameraActions } from '../CameraModel'
import { World, animateWorld } from './World'
import { lenses, resolveExposure, scenarios, shutterLabel, verticalFov } from './photography'
import type { SceneId, Settings } from './photography'

export interface Pose {x:number;y:number;z:number;yaw:number;pitch:number}
export const initialPose:Pose={x:0,y:1.65,z:3,yaw:0,pitch:0}
export interface FocusRequest {id:number;x:number;y:number}
export type ScreenMode='live'|'menu'|'playback'
interface Props{
  settings:Settings; scenario:SceneId; pose:Pose; view:'finder'|'body'; powered:boolean; screenMode:ScreenMode;
  captureId:number; focusRequest:FocusRequest|null; onFocus:(distance:number)=>void;
  onCapture:(image:string)=>void; onError:(message:string)=>void; actions:PhysicalCameraActions;
  photo?:string; menuText:string[]; dialAngle:number; pressed:boolean;
}

const fragment=`
uniform sampler2D image0;
uniform sampler2D image1;
uniform sampler2D image2;
uniform sampler2D depthMap;
uniform vec2 resolution;
uniform float gain;
uniform float focusDistance;
uniform float focal;
uniform float aperture;
uniform float iso;
uniform float temperature;
uniform float sceneTemperature;
uniform float motion;
uniform float time;
varying vec2 vUv;
float random(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float distanceAt(vec2 uv){
  float depth=texture2D(depthMap,uv).r;
  return (.1*120.0)/(120.0-depth*(120.0-.1));
}
vec3 sampleColor(vec2 uv){
  vec3 center=texture2D(image0,uv).rgb;
  if(motion>.5) center=(center+texture2D(image1,uv).rgb+texture2D(image2,uv).rgb)/3.0;
  return center;
}
void main(){
  float distance=max(.1,distanceAt(vUv))*1000.0;
  float focus=max(focusDistance,.2)*1000.0;
  float coc=abs(focal*focal*(distance-focus)/(max(aperture,.1)*distance*max(focus-focal,1.0)));
  float radius=clamp(coc/36.0*resolution.x*.5,0.0,16.0);
  vec2 offset=vec2(radius)/resolution;
  vec3 c=sampleColor(vUv)*.2;
  for(int i=0;i<8;i++){
    float angle=float(i)*.785398;
    c+=sampleColor(clamp(vUv+vec2(cos(angle),sin(angle))*offset,vec2(0.0),vec2(1.0)))*.1;
  }
  float warmth=clamp((temperature-sceneTemperature)/5000.0,-.65,.65);
  c*=vec3(1.0+warmth*.5,1.0,1.0-warmth*.5)*gain;
  float noise=(random(vUv*resolution+floor(time*24.0))-.5)*sqrt(max(0.0,iso/100.0-1.0))*.018;
  c=clamp(c+vec3(noise),0.0,1.0);
  gl_FragColor=vec4(c,1.0);
}`
const vertex=`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`

function createPipeline(floatTargets:boolean){
  const w=960,h=640
  const raw=new WebGLRenderTarget(w,h,{type:floatTargets?HalfFloatType:UnsignedByteType,depthBuffer:true})
  raw.depthTexture=new DepthTexture(w,h)
  const before=new WebGLRenderTarget(w,h,{type:floatTargets?HalfFloatType:UnsignedByteType})
  const after=new WebGLRenderTarget(w,h,{type:floatTargets?HalfFloatType:UnsignedByteType})
  const output=new WebGLRenderTarget(w,h,{depthBuffer:false})
  const world=new ThreeScene()
  const camera=new PerspectiveCamera(38,w/h,.1,120)
  const quad=new PlaneGeometry(2,2)
  const shader=new ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{
    image0:{value:raw.texture},image1:{value:before.texture},image2:{value:after.texture},depthMap:{value:raw.depthTexture},
    resolution:{value:new Vector2(w,h)},gain:{value:1},focusDistance:{value:8},focal:{value:35},aperture:{value:2.8},iso:{value:100},
    temperature:{value:5500},sceneTemperature:{value:5500},motion:{value:0},time:{value:0},
  }})
  const post=new ThreeScene()
  post.add(new Mesh(quad,shader))
  const ortho=new OrthographicCamera(-1,1,1,-1,.01,10)
  ortho.position.z=1
  const displayScene=new ThreeScene()
  const displayMaterial=new MeshBasicMaterial({map:output.texture,toneMapped:false,depthTest:false})
  const displayQuad=new Mesh(quad,displayMaterial)
  displayScene.add(displayQuad)
  const screenCanvas=document.createElement('canvas');screenCanvas.width=w;screenCanvas.height=h
  const screenTexture=new CanvasTexture(screenCanvas);screenTexture.colorSpace=SRGBColorSpace
  const hudCanvas=document.createElement('canvas');hudCanvas.width=w;hudCanvas.height=h
  const hudTexture=new CanvasTexture(hudCanvas);hudTexture.colorSpace=SRGBColorSpace
  return {w,h,raw,before,after,output,world,camera,quad,shader,post,ortho,displayScene,displayMaterial,displayQuad,screenCanvas,screenTexture,hudCanvas,hudTexture}
}
function pngFromPixels(pixels:Uint8Array,w:number,h:number){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('No se pudo preparar el archivo de fotografía.')
  const image=ctx.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=((h-1-y)*w+x)*4,b=(y*w+x)*4
    for(let c=0;c<3;c++){const linear=pixels[a+c]/255;image.data[b+c]=Math.round(255*(linear<=.0031308?12.92*linear:1.055*Math.pow(linear,1/2.4)-.055))}
    image.data[b+3]=255
  }
  ctx.putImageData(image,0,0)
  return canvas.toDataURL('image/png')
}

export function LiveCapture(props:Props){
  const {gl}=useThree()
  const p=useMemo(()=>createPipeline(gl.extensions.has('EXT_color_buffer_float')),[gl])
  const [reviewTexture,setReviewTexture]=useState<Texture>()
  const lastCapture=useRef(props.captureId)
  const lastFocus=useRef(0)
  const raycaster=useMemo(()=>new Raycaster(),[])
  const direction=useMemo(()=>new Vector3(),[])
  const time=useRef(0)
  const lastRender=useRef(-1)
  const sceneInfo=scenarios.find(s=>s.id===props.scenario)??scenarios[0]
  const lens=lenses.find(l=>l.id===props.settings.lens)??lenses[1]
  const exposure=resolveExposure(props.settings,sceneInfo.ev)
  useEffect(()=>()=>{p.raw.dispose();p.before.dispose();p.after.dispose();p.output.dispose();p.quad.dispose();p.shader.dispose();p.displayMaterial.dispose();p.screenTexture.dispose();p.hudTexture.dispose()},[p])
  useEffect(()=>{
    if(!props.photo)return
    let active=true
    const t=new TextureLoader().load(props.photo,tex=>{if(active){tex.colorSpace=SRGBColorSpace;setReviewTexture(tex)}else tex.dispose()})
    return ()=>{active=false;t.dispose()}
  },[props.photo])
  const menuKey=props.menuText.join('|')
  useEffect(()=>{
    const ctx=p.screenCanvas.getContext('2d');if(!ctx)return
    ctx.fillStyle='#111816';ctx.fillRect(0,0,p.w,p.h)
    if(props.powered){
      ctx.fillStyle='#d2e7c4';ctx.font='600 46px sans-serif';ctx.fillText('INTRA M–01',44,82)
      ctx.fillStyle='#e9efe7';ctx.font='36px sans-serif'
      const lines=menuKey.split('|')
      lines.forEach((line,i)=>ctx.fillText(line,44,158+i*64,p.w-88))
    }
    p.screenTexture.needsUpdate=true
  },[p,props.powered,menuKey])
  useEffect(()=>{
    const ctx=p.hudCanvas.getContext('2d');if(!ctx)return
    ctx.clearRect(0,0,p.w,p.h)
    ctx.fillStyle='#101812bd';ctx.fillRect(0,0,p.w,59);ctx.fillRect(0,p.h-61,p.w,61)
    ctx.font='600 30px sans-serif';ctx.fillStyle='#ecf4e7';ctx.textBaseline='middle'
    ctx.fillText(props.settings.mode+'  '+(props.settings.autofocus?'AF':'MF'),26,30)
    ctx.textAlign='center';ctx.fillText(props.settings.focal+' mm',p.w/2,30)
    ctx.textAlign='right';ctx.fillText('3:2',p.w-26,30)
    ctx.textAlign='left';ctx.fillText(shutterLabel(exposure.shutter)+'    F'+exposure.aperture+'    ISO '+props.settings.iso,26,p.h-30)
    ctx.textAlign='right';ctx.fillText(props.settings.whiteBalance+' K',p.w-26,p.h-30)
    ctx.textAlign='left';ctx.lineWidth=2
    if(props.settings.grid){
      ctx.strokeStyle='#ffffff66'
      for(const f of [1/3,2/3]){ctx.beginPath();ctx.moveTo(p.w*f,59);ctx.lineTo(p.w*f,p.h-61);ctx.stroke();ctx.beginPath();ctx.moveTo(0,p.h*f);ctx.lineTo(p.w,p.h*f);ctx.stroke()}
    }
    ctx.strokeStyle='#c4ed9a';ctx.lineWidth=3
    const x=(props.focusRequest?.x??0)/2+.5,y=.5-(props.focusRequest?.y??0)/2
    ctx.strokeRect(x*p.w-30,y*p.h-23,60,46)
    p.hudTexture.needsUpdate=true
  },[p,props.settings.mode,props.settings.autofocus,props.settings.focal,props.settings.iso,props.settings.whiteBalance,props.settings.grid,props.focusRequest,exposure.aperture,exposure.shutter])
  useFrame((state,delta)=>{
    time.current+=Math.min(delta,.1)
    const {pose,settings,scenario,focusRequest}=props
    p.camera.position.set(pose.x,pose.y,pose.z)
    direction.set(Math.sin(pose.yaw)*Math.cos(pose.pitch),Math.sin(pose.pitch),-Math.cos(pose.yaw)*Math.cos(pose.pitch))
    p.camera.lookAt(direction.add(p.camera.position))
    p.camera.fov=verticalFov(settings.focal)
    p.camera.updateProjectionMatrix();p.camera.updateMatrixWorld(true)
    if(focusRequest&&focusRequest.id!==lastFocus.current){
      lastFocus.current=focusRequest.id
      raycaster.setFromCamera(new Vector2(focusRequest.x,focusRequest.y),p.camera)
      p.world.updateMatrixWorld(true)
      const hit=raycaster.intersectObjects(p.world.children,true).find(h=>h.distance>.2)
      if(hit)props.onFocus(MathUtils.clamp(-p.camera.worldToLocal(hit.point.clone()).z,.5,100))
    }
    const shooting=props.powered&&props.captureId!==lastCapture.current
    const interval=props.view==='body'?1/20:1/30
    if(props.powered&&(shooting||time.current-lastRender.current>=interval)){
      lastRender.current=time.current
      const renderer=state.gl
      const previous=renderer.getRenderTarget()
      try{
        const t=time.current, motion=exposure.shutter>=1/30
        animateWorld(p.world,scenario,t)
        renderer.setRenderTarget(p.raw);renderer.render(p.world,p.camera)
        if(motion){
          animateWorld(p.world,scenario,t-exposure.shutter*.5)
          renderer.setRenderTarget(p.before);renderer.render(p.world,p.camera)
          animateWorld(p.world,scenario,t+exposure.shutter*.5)
          renderer.setRenderTarget(p.after);renderer.render(p.world,p.camera)
          animateWorld(p.world,scenario,t)
        }
        const u=p.shader.uniforms
        u.gain.value=exposure.gain;u.focusDistance.value=settings.focus;u.focal.value=settings.focal;u.aperture.value=exposure.aperture
        u.iso.value=settings.iso;u.temperature.value=settings.whiteBalance;u.sceneTemperature.value=sceneInfo.temperature;u.motion.value=motion?1:0;u.time.value=t
        renderer.setRenderTarget(p.output);renderer.render(p.post,p.ortho)
        if(shooting){
          lastCapture.current=props.captureId
          try{const pixels=new Uint8Array(p.w*p.h*4);renderer.readRenderTargetPixels(p.output,0,0,p.w,p.h,pixels);props.onCapture(pngFromPixels(pixels,p.w,p.h))}
          catch{props.onError('No se pudo guardar la captura. Inténtalo de nuevo.')}
        }
      }finally{renderer.setRenderTarget(previous)}
    }
    if(!props.powered)lastCapture.current=props.captureId
    const display=!props.powered?p.screenTexture:props.screenMode==='menu'?p.screenTexture:props.screenMode==='playback'?(reviewTexture??p.screenTexture):p.output.texture
    state.gl.setRenderTarget(null)
    if(props.view==='finder'){
      p.displayMaterial.map=display
      const aspect=state.size.width/Math.max(1,state.size.height)
      const ratio=p.w/p.h
      p.displayQuad.scale.set(Math.min(1,ratio/aspect),Math.min(1,aspect/ratio),1)
      state.gl.render(p.displayScene,p.ortho)
    }else state.gl.render(state.scene,state.camera)
  },1)
  const display=!props.powered?p.screenTexture:props.screenMode==='menu'?p.screenTexture:props.screenMode==='playback'?(reviewTexture??p.screenTexture):p.output.texture
  return <>
    {createPortal(<World id={props.scenario}/>,p.world)}
    <CameraModel progress={0} selected={null} screenTexture={display} screenOverlay={props.powered&&props.screenMode==='live'?p.hudTexture:undefined} actions={props.actions}
      fNumber={exposure.aperture} lensLabel={lens.name} lensLength={settingsLensLength(props.settings.focal)}
      modeAngle={['M','A','S','P'].indexOf(props.settings.mode)*Math.PI/2} dialAngle={props.dialAngle} pressed={props.pressed} powered={props.powered}/>
  </>
}
function settingsLensLength(focal:number){return MathUtils.clamp(.85+(focal-24)/80,.85,1.65)}
