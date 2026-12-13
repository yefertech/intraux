import { describe,expect,it } from 'vitest'
import { recipes,recipesFor,recipeSteps,applyRecipe } from './presets'
import { screenHit } from './Firmware'
import { apertures,defaultSettings,isoValues,lenses,resolveExposure,scenarios,shutterSpeeds } from './photography'
describe('Recetas de escena',()=>{
  it('cubre todos los escenarios y contiene alternativas de movimiento y cielo',()=>{
    for(const scene of scenarios)expect(recipesFor(scene.id).length).toBeGreaterThan(0)
    expect(recipesFor('astro')).toHaveLength(2);expect(recipesFor('street')).toHaveLength(2)
  })
  it('usa valores disponibles en los objetivos y el motor de exposición',()=>{
    for(const p of recipes){
      const s=applyRecipe(defaultSettings,p),lens=lenses.find(l=>l.id===s.lens)!
      expect(s.focal).toBeGreaterThanOrEqual(lens.min);expect(s.focal).toBeLessThanOrEqual(lens.max)
      expect(s.aperture).toBeGreaterThanOrEqual(lens.aperture);expect(apertures).toContain(s.aperture);expect(isoValues).toContain(s.iso);expect(shutterSpeeds).toContain(s.shutter)
      expect(Math.abs(resolveExposure(s,scenarios.find(scene=>scene.id===p.scene)!.ev).meter)).toBeLessThanOrEqual(1.2)
      expect(recipeSteps(p)).toHaveLength(10)
    }
  })
})
describe('LCD táctil',()=>{
  it('identifica menú, galería, enfoque, pestañas y filas',()=>{
    expect(screenHit('live',.05,.04)).toEqual({kind:'menu'})
    expect(screenHit('live',.86,.04)).toEqual({kind:'playback'})
    expect(screenHit('live',.5,.5)).toEqual({kind:'focus',x:0,y:0})
    expect(screenHit('menu',.31,.20)).toEqual({kind:'tab',page:'exposure'})
    expect(screenHit('menu',.5,.52)).toEqual({kind:'row',index:1})
    expect(screenHit('menu',.2,.96)).toEqual({kind:'back'})
    expect(screenHit('playback',.9,.96)).toEqual({kind:'next'})
  })
})
