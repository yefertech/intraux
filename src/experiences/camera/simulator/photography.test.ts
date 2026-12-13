import {describe,expect,it} from 'vitest'
import {changeLens,defaultSettings,exposureValue,resolveExposure,verticalFov,opticalDirection,observerOffset} from './photography'

describe('Simulador fotográfico',()=>{
  it('apunta al norte y gira a la derecha al cambiar la guiñada',()=>{
    expect(opticalDirection(0,0)[2]).toBeCloseTo(-1)
    expect(opticalDirection(Math.PI/2,0)[0]).toBeCloseTo(1)
    expect(opticalDirection(0,Math.PI/4)[1]).toBeCloseTo(Math.SQRT1_2)
  })
  it('mantiene el observador detrás o a un lado sin cambiar el eje óptico',()=>{
    expect(observerOffset(0,0)[2]).toBeCloseTo(1.3)
    expect(observerOffset(0,Math.PI/2)[0]).toBeCloseTo(-1.3)
    expect(opticalDirection(0,0)[2]).toBeCloseTo(-1)
  })
  it('permite teleobjetivo y exposición prolongada',()=>{
    const s=changeLens(defaultSettings,'tele')
    expect(s.focal).toBe(70);expect(s.aperture).toBe(4)
    expect(verticalFov(200)).toBeLessThan(verticalFov(85))
  })
  it('duplica la exposición al duplicar el tiempo',()=>expect(exposureValue(4,1/125,100)-exposureValue(4,1/62.5,100)).toBeCloseTo(1))
  it('duplica la ganancia al duplicar el ISO',()=>{
    const a=resolveExposure(defaultSettings,10),b=resolveExposure({...defaultSettings,iso:200},10)
    expect(b.gain/a.gain).toBeCloseTo(2)
  })
  it('ajusta el tiempo en prioridad de apertura',()=>{
    const a=resolveExposure({...defaultSettings,mode:'A',aperture:4},12)
    expect(a.aperture).toBe(4)
    expect(Math.abs(a.meter)).toBeLessThan(.6)
  })
  it('ajusta la apertura en prioridad de obturación',()=>{
    const a=resolveExposure({...defaultSettings,mode:'S',shutter:1/250},12)
    expect(a.shutter).toBe(1/250)
    expect(Math.abs(a.meter)).toBeLessThan(.6)
  })
  it('estrecha el campo de visión con focales más largas',()=>expect(verticalFov(85)).toBeLessThan(verticalFov(24)))
  it('respeta la apertura máxima del objetivo',()=>{
    const s=changeLens({...defaultSettings,aperture:1.4},'zoom')
    expect(s.focal).toBe(24);expect(s.aperture).toBe(2.8)
    expect(resolveExposure(s,10).aperture).toBe(2.8)
  })
  it('aplica compensación de exposición en automático',()=>{
    const a=resolveExposure({...defaultSettings,mode:'A'},12)
    const b=resolveExposure({...defaultSettings,mode:'A',compensation:1},12)
    expect(b.shutter).toBeGreaterThan(a.shutter)
  })
})

