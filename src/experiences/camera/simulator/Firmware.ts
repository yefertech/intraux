import { drawGlyph } from './InstrumentIcons'
import type { Glyph } from './InstrumentIcons'
export type MenuPage='capture'|'display'|'system'
export const firmwarePages: {id:MenuPage;label:string;icon:Glyph}[]=[{id:'capture',label:'Captura',icon:'lens'},{id:'display',label:'Pantalla',icon:'display'},{id:'system',label:'Sistema',icon:'system'}]
const rowIcons:Record<MenuPage,Glyph[]>={capture:['mode','timer','dial'],display:['grid','display','focus'],system:['sound','reset','playback']}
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
    const x=24+i*(w-48)/3,active=tab.id===page
    ctx.fillStyle=active?'#30432e':'#1c2720';ctx.fillRect(x,83,(w-48)/3-5,82)
    drawGlyph(ctx,tab.icon,x+15,106,34,active?'#c4ed9a':'#9cad97')
    ctx.fillStyle=active?'#e0f1d5':'#a4b19f';ctx.font='600 28px "Google Sans", sans-serif';ctx.fillText(tab.label,x+61,124)
    if(active){ctx.fillStyle='#c4ed9a';ctx.fillRect(x,160,(w-48)/3-5,5)}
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
  drawGlyph(ctx,'dial',28,h-53,39,'#c4ed9a');ctx.fillStyle='#c3d0bf';ctx.font='27px "Google Sans", sans-serif';ctx.fillText('Girar: navegar',82,h-33)
  drawGlyph(ctx,'check',w/2,h-53,39,'#c4ed9a');ctx.fillText('OK: cambiar',w/2+52,h-33)
}
