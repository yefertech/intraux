import {describe,expect,it} from 'vitest'
import {analyzePixels,relativeExposure,HISTOGRAM_BINS} from './photoAnalysis'
describe('Análisis de imagen',()=>{
  it('identifica negros y blancos y conserva la distribución',()=>{
    const a=analyzePixels(new Uint8Array([0,0,0,255,255,255,255,255,128,128,128,255,64,64,64,255]))
    expect(a.bins).toHaveLength(HISTOGRAM_BINS)
    expect(a.bins.reduce((x,y)=>x+y,0)).toBeCloseTo(1)
    expect(a.shadows).toBe(25);expect(a.highlights).toBe(25);expect(a.clippedChannels).toBe(25)
    expect(a.mean).toBeCloseTo(111.75)
  })
  it('distingue saturación de canal de altas luces',()=>{
    const a=analyzePixels(new Uint8Array([255,0,0,255]))
    expect(a.clippedChannels).toBe(100);expect(a.highlights).toBe(0)
  })
  it('no produce NaN con una imagen vacía',()=>expect(analyzePixels(new Uint8Array()).mean).toBe(0))
  it('compara exposición relativa',()=>{
    const a={focal:35,aperture:4,shutter:1/125,iso:100}
    expect(relativeExposure(a,{...a,iso:200})).toBeCloseTo(1)
    expect(relativeExposure(a,{...a,aperture:8})).toBeCloseTo(-2)
    expect(relativeExposure(a,{...a,focal:85})).toBeCloseTo(0)
  })
})
