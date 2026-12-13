import { drawGlyph } from './InstrumentIcons'
import type { Glyph } from './InstrumentIcons'
export type MenuPage='capture'|'exposure'|'optics'|'display'|'system'
export const firmwarePages: {id:MenuPage;label:string;icon:Glyph}[]=[{id:'capture',label:'Captura',icon:'lens'},{id:'exposure',label:'Exposición',icon:'aperture'},{id:'optics',label:'Óptica',icon:'focus'},{id:'display',label:'Pantalla',icon:'display'},{id:'system',label:'Sistema',icon:'system'}]
const rowIcons:Record<MenuPage,Glyph[]>={capture:['mode','timer','dial'],exposure:['aperture','shutter','iso'],optics:['lens','tele','wb'],display:['grid','display','focus'],system:['sound','reset','playback']}
export function drawFirmware(ctx:CanvasRenderingContext2D,w:number,h:number,lines:string[],powered:boolean,page:MenuPage,selected:number,playback:boolean){
  ctx.fillStyle='#101714';ctx.fillRect(0,0,w,h)
  if(!powered)return
  ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='600 32px "Google Sans", sans-serif'
  ctx.fillStyle='#c4ed9a';ctx.fillText('INTRA / M–01',32,37)
  drawGlyph(ctx,'battery',w-94,16,48,'#c4ed9a')
  if(playback){
    drawGlyph(ctx,'playback',w/2-54,158,108,'#889e83')
    ctx.textAlign='center';ctx.fillStyle='#dbe9d5';ctx.font='600 42px "Google Sans", sans-serif';ctx.fillText(lines[1]??'Sin fotografías',w/2,320)
    ctx.font='28px "Google Sans", sans-serif';ctx.fillStyle='#aab7a7';ctx.fillText('PLAY · volver a captura',w/2,385);return
  }
  firmwarePages.forEach((tab,i)=>{
    const cell=(w-48)/firmwarePages.length,x=24+i*cell,active=tab.id===page
    ctx.fillStyle=active?'#30432e':'#1c2720';ctx.fillRect(x,83,cell-5,82)
    drawGlyph(ctx,tab.icon,x+cell/2-15,90,30,active?'#c4ed9a':'#9cad97')
    ctx.fillStyle=active?'#e0f1d5':'#a4b19f';ctx.font='600 23px "Google Sans", sans-serif';ctx.textAlign='center';ctx.fillText(tab.label,x+cell/2,139,cell-10);ctx.textAlign='left'
    if(active){ctx.fillStyle='#c4ed9a';ctx.fillRect(x,160,cell-5,5)}
  })
  lines.slice(1,4).forEach((line,i)=>{
    const y=186+i*106,active=i===selected
    ctx.fillStyle=active?'#354a32':'#1b241e';ctx.fillRect(24,y,w-48,92)
    drawGlyph(ctx,rowIcons[page][i],46,y+22,46,active?'#c4ed9a':'#a1b19d')
    const colon=line.indexOf(':'),label=colon>=0?line.slice(0,colon):line,value=colon>=0?line.slice(colon+1).trim():''
    ctx.textAlign='left';ctx.font='600 30px "Google Sans", sans-serif';ctx.fillStyle='#e5eee0';ctx.fillText(label,110,y+32,w-185)
    ctx.font='27px "Google Sans", sans-serif';ctx.fillStyle=active?'#c4ed9a':'#aebda9';ctx.fillText(value,110,y+65,w-185)
    if(active)drawGlyph(ctx,'arrow',w-79,y+31,30,'#c4ed9a')
  })
  ctx.fillStyle='#26342a';ctx.fillRect(0,h-67,w,67)
  drawGlyph(ctx,'arrow',28,h-53,39,'#c4ed9a');ctx.fillStyle='#c3d0bf';ctx.font='27px "Google Sans", sans-serif';ctx.fillText('Volver al visor',82,h-33)
  drawGlyph(ctx,'check',w/2,h-53,39,'#c4ed9a');ctx.fillText('Toca para cambiar',w/2+52,h-33)
}

export type ScreenHit={kind:'menu'|'playback'|'back'|'previous'|'next'|'confirm'}|{kind:'tab';page:MenuPage}|{kind:'row';index:number}|{kind:'focus';x:number;y:number}
export function screenHit(mode:'live'|'menu'|'playback',u:number,v:number):ScreenHit|null{
  if(u<0||u>1||v<0||v>1)return null
  const x=u*960,y=v*640
  if(mode==='live'){
    if(y<=59&&x<=95)return {kind:'menu'}
    if(y<=59&&x>=785&&x<=890)return {kind:'playback'}
    return {kind:'focus',x:2*u-1,y:1-2*v}
  }
  if(mode==='playback'){
    if(y>=573){if(x<320)return {kind:'back'};if(x<640)return {kind:'previous'};return {kind:'next'}}
    return null
  }
  if(y>=83&&y<=165&&x>=24&&x<=936){
    const i=Math.min(firmwarePages.length-1,Math.floor((x-24)/((960-48)/firmwarePages.length)))
    return {kind:'tab',page:firmwarePages[i].id}
  }
  if(x>=24&&x<=936&&y>=186&&y<490){const i=Math.floor((y-186)/106);if(i<3&&(y-186)%106<92)return {kind:'row',index:i}}
  if(y>=573)return {kind:x<480?'back':'confirm'}
  return null
}
export function drawPlaybackControls(ctx:CanvasRenderingContext2D,w:number,h:number){
  ctx.fillStyle='#101714db';ctx.fillRect(0,h-67,w,67)
  ctx.font='600 27px "Google Sans", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#e4eee0'
  ;['Volver al visor','Anterior','Siguiente'].forEach((s,i)=>ctx.fillText(s,(i+.5)*w/3,h-33))
  ctx.strokeStyle='#72866e';ctx.beginPath();ctx.moveTo(w/3,h-57);ctx.lineTo(w/3,h-10);ctx.moveTo(w*2/3,h-57);ctx.lineTo(w*2/3,h-10);ctx.stroke()
}
