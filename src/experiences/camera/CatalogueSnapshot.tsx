import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { OrthographicCamera, WebGLRenderTarget } from 'three'

interface Props {
  enabled: boolean
  onCapture: (image: string) => void
}

// Render fuera de pantalla, sin depender de la lectura del canvas de presentación.
export function CatalogueSnapshot({enabled,onCapture}: Props) {
  const elapsed=useRef(0),finished=useRef(false),attempts=useRef(0)
  useFrame(({gl,scene},delta)=>{
    if(finished.current)return
    if(!enabled){elapsed.current=0;return}
    elapsed.current+=Math.min(delta,.5)
    if(elapsed.current<.65)return
    elapsed.current=0
    const w=640,h=360
    const target=new WebGLRenderTarget(w,h)
    const previous=gl.getRenderTarget()
    const oldAlpha=gl.getClearAlpha()
    try{
      const halfHeight=1.82,halfWidth=halfHeight*w/h
      const camera=new OrthographicCamera(-halfWidth,halfWidth,halfHeight,-halfHeight,.1,50)
      camera.position.set(-4.4,2.2,8.5);camera.lookAt(0,.02,.3);camera.updateMatrixWorld(true)
      gl.setClearAlpha(0);gl.setRenderTarget(target);gl.clear();gl.render(scene,camera)
      const pixels=new Uint8Array(w*h*4);gl.readRenderTargetPixels(target,0,0,w,h,pixels)
      let covered=0;for(let i=3;i<pixels.length;i+=64)if(pixels[i]>180)covered++
      if(covered<w*h/16*.04)return
      const bitmap=document.createElement('canvas');bitmap.width=w;bitmap.height=h
      const ctx=bitmap.getContext('2d');if(!ctx)return
      const image=ctx.createImageData(w,h)
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const a=((h-1-y)*w+x)*4,b=(y*w+x)*4,alpha=pixels[a+3]/255
        for(let c=0;c<3;c++){
          const v=Math.min(1,pixels[a+c]/255/Math.max(alpha,.001))
          image.data[b+c]=Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))
        }
        image.data[b+3]=pixels[a+3]
      }
      ctx.putImageData(image,0,0)
      finished.current=true;onCapture(bitmap.toDataURL('image/webp',.93))
    }catch{/* Mantiene la miniatura vectorial de respaldo. */}
    finally{gl.setClearAlpha(oldAlpha);gl.setRenderTarget(previous);target.dispose();if(++attempts.current>=4)finished.current=true}
  })
  return null
}
