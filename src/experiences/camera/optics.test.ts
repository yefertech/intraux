import { describe,expect,it } from 'vitest'
import { relativeLight,apertureRadius } from './optics'
describe('ideal aperture model',()=>{
  it('normalizes the reference',()=>expect(relativeLight(1.4)).toBe(1))
  it('quarters light when f-number doubles',()=>expect(relativeLight(2.8)).toBeCloseTo(0.25))
  it('halves radius when f-number doubles',()=>expect(apertureRadius(2.8)).toBeCloseTo(apertureRadius(1.4)/2))
})
