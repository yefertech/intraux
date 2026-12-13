// La salida fotográfica M-01 es una imagen RGB de presentación de 8 bits.
// El postprocesado conserva su respuesta visual histórica; no se aplica otra
// curva gamma al exportar ni al reproducir. Las texturas de la escena y los
// materiales del cuerpo siguen usando la gestión de color normal de Three.
export const photoDisplayVertex=`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
export const photoDisplayFragment=`
uniform sampler2D photo;
varying vec2 vUv;
void main(){
  gl_FragColor=texture2D(photo,vUv);
}`

// WebGL entrega las filas desde abajo; PNG/Canvas las espera desde arriba.
// Copiar RGB sin remapear brillo garantiza que la exportación sea sin pérdida.
export function photoPixelsToCanvas(pixels:Uint8Array,width:number,height:number):Uint8ClampedArray<ArrayBuffer>{
  if(pixels.length!==width*height*4)throw new Error('Tamaño de captura inválido.')
  const result=new Uint8ClampedArray(width*height*4)
  const stride=width*4
  for(let y=0;y<height;y++){
    result.set(pixels.subarray((height-1-y)*stride,(height-y)*stride),y*stride)
    for(let x=3;x<stride;x+=4)result[y*stride+x]=255
  }
  return result
}
