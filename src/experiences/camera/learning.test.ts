import {describe,expect,it} from 'vitest'
import {cameraParts} from './manifest'
import {partLessons,lightPath} from './learning'

describe('Cuaderno de campo',()=>{
  it('incluye una explicación completa para cada pieza',()=>{
    expect(Object.keys(partLessons).sort()).toEqual(cameraParts.map(p=>p.id).sort())
    for(const part of cameraParts){
      const lesson=partLessons[part.id]
      expect(lesson.mechanism.length).toBeGreaterThan(50)
      expect(lesson.example.length).toBeGreaterThan(30)
      expect(lesson.observation.length).toBeGreaterThan(30)
      expect(lesson.related.length).toBeGreaterThan(0)
      expect(lesson.related.every(id=>id!==part.id&&cameraParts.some(p=>p.id===id))).toBe(true)
    }
  })
  it('relaciona el recorrido de la imagen con piezas existentes',()=>{
    expect(lightPath.every(step=>cameraParts.some(p=>p.id===step.id))).toBe(true)
    expect(new Set(lightPath.map(step=>step.id)).size).toBe(lightPath.length)
  })
})
