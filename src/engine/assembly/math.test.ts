import { describe, expect, it } from 'vitest'
import { assemblyPosition } from './math'
describe('assemblyPosition',()=>{
  it('preserves assembled position',()=>expect(assemblyPosition([1,2,3],[2,-2,4],0)).toEqual([1,2,3]))
  it('interpolates independently',()=>expect(assemblyPosition([1,2,3],[2,-2,4],0.5)).toEqual([2,1,5]))
  it('clamps progress',()=>{
    expect(assemblyPosition([1,2,3],[2,-2,4],2)).toEqual([3,0,7])
    expect(assemblyPosition([1,2,3],[2,-2,4],-1)).toEqual([1,2,3])
  })
})
