import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import { CanvasTexture, DepthTexture, HalfFloatType, MathUtils, Group, Quaternion, Mesh, NoColorSpace, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Raycaster, Scene as ThreeScene, ShaderMaterial, SRGBColorSpace, TextureLoader, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget } from 'three'
import type { Texture } from 'three'
import { CameraModel } from '../CameraModel'
import type { PhysicalCameraActions } from '../CameraModel'
import { drawFirmware, drawPlaybackControls } from './Firmware'
import { drawGlyph } from './InstrumentIcons'
import { photoDisplayVertex, photoDisplayFragment, photoPixelsToCanvas } from './captureColor'
import { analyzePixels } from './photoAnalysis'
import type { PhotoAnalysis } from './photoAnalysis'
import type { MenuPage } from './Firmware'
import { World, animateWorld } from './World'
import { lenses, resolveExposure, scenarios, shutterLabel, verticalFov, opticalDirection, observerOffset } from './photography'
import type { SceneId, Settings } from './photography'

export interface Pose {x:number;y:number;z:number;yaw:number;pitch:number}
export const initialPose:Pose={x:0,y:1.65,z:3,yaw:0,pitch:0}
export interface FocusRequest {id:number;x:number;y:number}
export type ScreenMode='live'|'menu'|'playback'
interface Props{
  settings:Settings; scenario:SceneId; pose:Pose; view:'finder'|'body'; powered:boolean; screenMode:ScreenMode;
  captureId:number; focusRequest:FocusRequest|null; onFocus:(distance:number)=>void;
  onCapture:(image:string,analysis:PhotoAnalysis)=>void; histogram:boolean; onHistogram:(analysis:PhotoAnalysis)=>void; onError:(message:string)=>void; actions:PhysicalCameraActions;
  photo?:string; menuText:string[]; dialAngle:number; pressed:boolean; observerAngle:number; menuSelection:number; menuPage:MenuPage;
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
  return (.1*300.0)/(300.0-depth*(300.0-.1));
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
  // RGB de presentación: RGBA8 sin conversión implícita al leer o muestrear.
  const output=new WebGLRenderTarget(w,h,{depthBuffer:false,type:UnsignedByteType,colorSpace:NoColorSpace})
  const analysisTarget=new WebGLRenderTarget(96,64,{depthBuffer:false,type:UnsignedByteType,colorSpace:NoColorSpace})
  const analysisPixels=new Uint8Array(96*64*4)
  const world=new ThreeScene()
  const camera=new PerspectiveCamera(38,w/h,.1,300)
  const observer=new PerspectiveCamera(49,1,.025,300)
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
  const displayMaterial=new ShaderMaterial({vertexShader:photoDisplayVertex,fragmentShader:photoDisplayFragment,uniforms:{photo:{value:output.texture as Texture}},toneMapped:false,depthTest:false,depthWrite:false})
  const displayQuad=new Mesh(quad,displayMaterial)
  displayScene.add(displayQuad)
  const screenCanvas=document.createElement('canvas');screenCanvas.width=w;screenCanvas.height=h
  const screenTexture=new CanvasTexture(screenCanvas);screenTexture.colorSpace=NoColorSpace
  const hudCanvas=document.createElement('canvas');hudCanvas.width=w;hudCanvas.height=h
  const hudTexture=new CanvasTexture(hudCanvas);hudTexture.colorSpace=SRGBColorSpace
  return {w,h,raw,before,after,output,analysisTarget,analysisPixels,world,camera,observer,quad,shader,post,ortho,displayScene,displayMaterial,displayQuad,screenCanvas,screenTexture,hudCanvas,hudTexture}
}
function pngFromPixels(pixels:Uint8Array,w:number,h:number){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('No se pudo preparar el archivo de fotografía.')
  const image=ctx.createImageData(w,h)
  image.data.set(photoPixelsToCanvas(pixels,w,h))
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
  const body=useRef<Group>(null)
  const axisFlip=useMemo(()=>new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI),[])
  const offset=useMemo(()=>new Vector3(),[])
  const followYaw=useRef(props.pose.yaw)
  const followAngle=useRef(props.observerAngle)
  const time=useRef(0)
  const lastRender=useRef(-1)
  const lastAnalysis=useRef(-1)
  const sceneInfo=scenarios.find(s=>s.id===props.scenario)??scenarios[0]
  const lens=lenses.find(l=>l.id===props.settings.lens)??lenses[1]
  const exposure=resolveExposure(props.settings,sceneInfo.ev)
  useEffect(()=>()=>{p.raw.dispose();p.before.dispose();p.after.dispose();p.output.dispose();p.analysisTarget.dispose();p.quad.dispose();p.shader.dispose();p.displayMaterial.dispose();p.screenTexture.dispose();p.hudTexture.dispose()},[p])
  useEffect(()=>{
    if(!props.photo){setReviewTexture(undefined);return}
    let active=true
    const t=new TextureLoader().load(props.photo,tex=>{if(active){tex.colorSpace=NoColorSpace;setReviewTexture(tex)}else tex.dispose()})
    return ()=>{active=false;t.dispose()}
  },[props.photo])
  const menuKey=props.menuText.join('|')
  useEffect(()=>{
    const ctx=p.screenCanvas.getContext('2d');if(!ctx)return
    drawFirmware(ctx,p.w,p.h,menuKey.split('|'),props.powered,props.menuPage,props.menuSelection,props.screenMode==='playback')
    if(props.screenMode==='playback'&&props.powered)drawPlaybackControls(ctx,p.w,p.h)
    p.screenTexture.needsUpdate=true
  },[p,props.powered,menuKey,props.menuPage,props.menuSelection,props.screenMode])
  useEffect(()=>{
    const ctx=p.hudCanvas.getContext('2d');if(!ctx)return
    ctx.clearRect(0,0,p.w,p.h)
    if(props.screenMode==='playback'){drawPlaybackControls(ctx,p.w,p.h);p.hudTexture.needsUpdate=true;return}
    ctx.fillStyle='#101812bd';ctx.fillRect(0,0,p.w,59);ctx.fillRect(0,p.h-61,p.w,61)
    ctx.font='600 30px sans-serif';ctx.fillStyle='#ecf4e7';ctx.textBaseline='middle'
    drawGlyph(ctx,'system',24,10,38,'#c4ed9a');ctx.fillText(props.settings.mode+'  '+(props.settings.autofocus?'AF':'MF'),86,30)
    ctx.textAlign='center';ctx.fillText(props.settings.focal+' mm',p.w/2,30)
    ctx.textAlign='right';ctx.fillText('3:2',p.w-185,30);drawGlyph(ctx,'playback',p.w-150,10,38,'#c4ed9a');drawGlyph(ctx,'battery',p.w-63,10,40,'#c4ed9a')
    ctx.textAlign='left';drawGlyph(ctx,'shutter',24,p.h-47,34,'#c4ed9a');ctx.fillText(shutterLabel(exposure.shutter)+'    F'+exposure.aperture+'    ISO '+props.settings.iso,69,p.h-30)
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
  },[p,props.screenMode,props.settings.mode,props.settings.autofocus,props.settings.focal,props.settings.iso,props.settings.whiteBalance,props.settings.grid,props.focusRequest,exposure.aperture,exposure.shutter])
  useFrame((state,delta)=>{
    time.current+=Math.min(delta,.1)
    const {pose,settings,scenario,focusRequest}=props
    p.camera.position.set(pose.x,pose.y,pose.z)
    direction.set(...opticalDirection(pose.yaw,pose.pitch))
    p.camera.lookAt(direction.add(p.camera.position))
    p.camera.fov=verticalFov(settings.focal)
    p.camera.updateProjectionMatrix();p.camera.updateMatrixWorld(true)
    if(body.current)body.current.quaternion.copy(p.camera.quaternion).multiply(axisFlip)
    const sky=p.world.getObjectByName('celestial-sky');if(sky)sky.position.copy(p.camera.position)
    if(focusRequest&&focusRequest.id!==lastFocus.current){
      lastFocus.current=focusRequest.id
      raycaster.setFromCamera(new Vector2(focusRequest.x,focusRequest.y),p.camera)
      p.world.updateMatrixWorld(true)
      const hit=raycaster.intersectObjects(p.world.children,true).find(h=>h.distance>.2&&h.object.name!=='sky-dome')
      if(hit)props.onFocus(MathUtils.clamp(-p.camera.worldToLocal(hit.point.clone()).z,.5,100))
      else props.onFocus(100)
    }
    const shooting=props.powered&&props.captureId!==lastCapture.current
    const interval=props.view==='body'?1/24:1/30
    if(props.powered&&(shooting||(props.screenMode==='live'&&time.current-lastRender.current>=interval))){
      lastRender.current=time.current
      const renderer=state.gl
      const previous=renderer.getRenderTarget()
      try{
        const t=time.current, motion=scenario!=='astro'&&exposure.shutter>=1/30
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
        if(props.histogram&&props.screenMode==='live'&&t-lastAnalysis.current>=.25){
          lastAnalysis.current=t
          p.displayQuad.scale.set(1,1,1)
          p.displayMaterial.uniforms.photo.value=p.output.texture
          renderer.setRenderTarget(p.analysisTarget);renderer.render(p.displayScene,p.ortho)
          renderer.readRenderTargetPixels(p.analysisTarget,0,0,96,64,p.analysisPixels)
          props.onHistogram(analyzePixels(p.analysisPixels))
        }
        if(shooting){
          lastCapture.current=props.captureId
          try{const pixels=new Uint8Array(p.w*p.h*4);renderer.readRenderTargetPixels(p.output,0,0,p.w,p.h,pixels);props.onCapture(pngFromPixels(pixels,p.w,p.h),analyzePixels(pixels))}
          catch{props.onError('No se pudo guardar la captura. Inténtalo de nuevo.')}
        }
      }finally{renderer.setRenderTarget(previous)}
    }
    if(!props.powered)lastCapture.current=props.captureId
    const display=!props.powered?p.screenTexture:props.screenMode==='menu'?p.screenTexture:props.screenMode==='playback'?(reviewTexture??p.screenTexture):p.output.texture
    state.gl.setRenderTarget(null)
    if(props.view==='finder'){
      p.displayMaterial.uniforms.photo.value=display
      const aspect=state.size.width/Math.max(1,state.size.height)
      const ratio=p.w/p.h
      p.displayQuad.scale.set(Math.min(1,ratio/aspect),Math.min(1,aspect/ratio),1)
      state.gl.render(p.displayScene,p.ortho)
    }else{
      // La cámara de observación y la óptica comparten el mundo, pero no el encuadre.
      // El cuerpo se dibuja en una segunda pasada para no fotografiarse a sí mismo.
      const aspect=state.size.width/Math.max(1,state.size.height)
      followYaw.current=MathUtils.damp(followYaw.current,pose.yaw,3.8,delta)
      followAngle.current=MathUtils.damp(followAngle.current,props.observerAngle,7,delta)
      offset.set(...observerOffset(followYaw.current,followAngle.current,aspect<1?1.7:1.35))
      const bodyCamera=state.camera
      if(bodyCamera instanceof PerspectiveCamera){
        bodyCamera.position.copy(offset).multiplyScalar(5.6)
        bodyCamera.lookAt(0,.14,0)
        bodyCamera.fov=49;bodyCamera.aspect=aspect
        bodyCamera.updateProjectionMatrix();bodyCamera.updateMatrixWorld(true)
        p.observer.position.copy(p.camera.position).add(offset)
        p.observer.quaternion.copy(bodyCamera.quaternion)
        p.observer.aspect=aspect;p.observer.fov=bodyCamera.fov
        p.observer.updateProjectionMatrix();p.observer.updateMatrixWorld(true)
        const clear=state.gl.autoClear
        try{
          state.gl.autoClear=true
          state.gl.render(p.world,p.observer)
          state.gl.autoClear=false
          state.gl.clearDepth()
          state.gl.render(state.scene,bodyCamera)
        }finally{state.gl.autoClear=clear}
      }else state.gl.render(state.scene,state.camera)
    }
  },1)
  const display=!props.powered?p.screenTexture:props.screenMode==='menu'?p.screenTexture:props.screenMode==='playback'?(reviewTexture??p.screenTexture):p.output.texture
  return <>
    {createPortal(<World id={props.scenario}/>,p.world)}
    <group ref={body}><CameraModel progress={0} selected={null} screenTexture={display} screenOverlay={props.powered&&(props.screenMode==='live'||(props.screenMode==='playback'&&props.photo))?p.hudTexture:undefined} actions={props.actions}
      fNumber={exposure.aperture} lensLabel={lens.name} lensLength={settingsLensLength(props.settings.focal)}
      modeAngle={['M','A','S','P'].indexOf(props.settings.mode)*Math.PI/2} dialAngle={props.dialAngle} pressed={props.pressed} powered={props.powered}/></group>
  </>
}
function settingsLensLength(focal:number){return MathUtils.clamp(.85+(focal-24)/80,.85,1.65)}
