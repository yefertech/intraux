import {describe,expect,it} from 'vitest'
import {photoPixelsToCanvas} from './captureColor'
describe('Fidelidad del color fotográfico',()=>{
  it('mantiene los valores RGB sin aumentar brillo ni aplicar gamma',()=>{
    const pixels=new Uint8Array([64,128,192,255,32,100,220,255])
    expect(Array.from(photoPixelsToCanvas(pixels,2,1))).toEqual(Array.from(pixels))
  })
  it('invierte únicamente las filas de WebGL y conserva todos los tonos',()=>{
    const pixels=new Uint8Array([0,1,2,255,32,64,128,255,160,200,240,255,253,254,255,255])
    expect(Array.from(photoPixelsToCanvas(pixels,2,2))).toEqual([160,200,240,255,253,254,255,255,0,1,2,255,32,64,128,255])
  })
  it('genera una fotografía opaca y rechaza tamaños inválidos',()=>{
    expect(Array.from(photoPixelsToCanvas(new Uint8Array([80,120,160,0]),1,1))).toEqual([80,120,160,255])
    expect(()=>photoPixelsToCanvas(new Uint8Array(3),1,1)).toThrow()
  })
})
