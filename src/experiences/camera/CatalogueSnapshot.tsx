import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { OrthographicCamera } from 'three'

interface Props {
  enabled: boolean
  onCapture: (image: string) => void
}

// Reutiliza el contexto WebGL de la exposición. Solo renderiza una vez,
// con una cámara independiente, antes del render normal del mismo fotograma.
export function CatalogueSnapshot({enabled,onCapture}: Props) {
  const elapsed=useRef(0)
  const finished=useRef(false)

  useFrame(({gl,scene},delta)=>{
    if(finished.current)return
    if(!enabled){elapsed.current=0;return}
    // Deja que el modelo se ensamble y el entorno de iluminación se prepare.
    elapsed.current+=Math.min(delta,0.1)
    if(elapsed.current<0.85)return

    const source=gl.domElement
    const width=source.width
    const height=source.height
    if(width<2||height<2)return
    finished.current=true

    try {
      const aspect=width/height
      const previewAspect=16/9
      const halfHeight=1.82*Math.max(1,previewAspect/aspect)
      const halfWidth=halfHeight*aspect
      const camera=new OrthographicCamera(-halfWidth,halfWidth,halfHeight,-halfHeight,0.1,50)
      camera.position.set(-4.4,2.2,8.5)
      camera.lookAt(0,0.02,0.3)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)

      const bitmap=document.createElement('canvas')
      bitmap.width=640
      bitmap.height=360
      const context=bitmap.getContext('2d')
      if(!context)return
      const cropWidth=Math.min(width,height*previewAspect)
      const cropHeight=cropWidth/previewAspect

      // La lectura es inmediata: no hace falta preserveDrawingBuffer.
      // React Three Fiber vuelve a renderizar la vista interactiva al final del frame.
      gl.render(scene,camera)
      context.drawImage(source,(width-cropWidth)/2,(height-cropHeight)/2,cropWidth,cropHeight,0,0,640,360)
      const image=bitmap.toDataURL('image/webp',0.93)
      // Conserva la ilustración de respaldo si el render está vacío.
      const pixels=context.getImageData(0,0,640,360).data
      let covered=0
      for(let i=3;i<pixels.length;i+=64){if(pixels[i]>180)covered++}
      if(covered>640*360/16*0.04)onCapture(image)
    } catch {
      // Si el navegador impide capturar el canvas, el catálogo sigue siendo accesible.
    }
  })

  return null
}
