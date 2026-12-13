export type ExposureMode = 'M' | 'A' | 'S' | 'P'
export type SceneId = 'sunset' | 'beach' | 'street' | 'night' | 'studio' | 'astro'
export const lenses = [
  {id:'wide',name:'24 mm f/2.8',min:24,max:24,aperture:2.8},
  {id:'normal',name:'35 mm f/1.4',min:35,max:35,aperture:1.4},
  {id:'portrait',name:'85 mm f/1.8',min:85,max:85,aperture:1.8},
  {id:'zoom',name:'24–70 mm f/2.8',min:24,max:70,aperture:2.8},
  {id:'tele',name:'70–200 mm f/4',min:70,max:200,aperture:4},
] as const
export type LensId = typeof lenses[number]['id']
export const apertures = [1.4,1.8,2,2.8,4,5.6,8,11,16,22]
export const shutterSpeeds = [1/4000,1/2000,1/1000,1/500,1/250,1/125,1/60,1/30,1/15,1/8,1/4,1/2,1,2,4,8,15]
export const isoValues = [100,200,400,800,1600,3200,6400,12800]
export const scenarios: {id:SceneId;name:string;description:string;ev:number;sky:string;fog:string;sun:string;intensity:number;temperature:number}[] = [
  {id:'sunset',name:'Atardecer',description:'Contraluz, montañas y reflejos dorados.',ev:10,sky:'#d59065',fog:'#d1a38a',sun:'#ffc181',intensity:2.1,temperature:4500},
  {id:'beach',name:'Playa',description:'Luz intensa, olas y objetos cercanos.',ev:14,sky:'#94cee4',fog:'#a6d1da',sun:'#fff3d6',intensity:3,temperature:5600},
  {id:'street',name:'Ciudad en movimiento',description:'Vehículos, arquitectura y movimiento.',ev:12,sky:'#aec6d0',fog:'#b1b8b5',sun:'#fff0dc',intensity:2.3,temperature:5500},
  {id:'night',name:'Ciudad nocturna',description:'Luces artificiales y exposiciones largas.',ev:5,sky:'#101b38',fog:'#283348',sun:'#8ca9ff',intensity:.32,temperature:3400},
  {id:'astro',name:'Luna y estrellas',description:'Cielo profundo, luna con cráteres y estrellas. Prueba un teleobjetivo o una exposición larga.',ev:2,sky:'#080e20',fog:'#121d32',sun:'#a2b7e5',intensity:.13,temperature:4200},
  {id:'studio',name:'Retrato de estudio',description:'Distancias, profundidad de campo y luz controlada.',ev:9,sky:'#626966',fog:'#626966',sun:'#fff2db',intensity:1.8,temperature:5200},
]
export interface Settings {
  mode:ExposureMode; lens:LensId; focal:number; aperture:number; shutter:number; iso:number;
  compensation:number; focus:number; autofocus:boolean; whiteBalance:number;
  grid:boolean; sound:boolean; timer:number;
}
export const defaultSettings:Settings={mode:'M',lens:'normal',focal:35,aperture:2.8,shutter:1/125,iso:100,compensation:0,focus:8,autofocus:true,whiteBalance:5500,grid:true,sound:true,timer:0}
export function nearest(values:readonly number[],target:number){return values.reduce((a,b)=>Math.abs(Math.log2(b/target))<Math.abs(Math.log2(a/target))?b:a)}
export function exposureValue(aperture:number,shutter:number,iso:number){return Math.log2(aperture*aperture/shutter)-Math.log2(iso/100)}
export function resolveExposure(s:Settings,sceneEV:number){
  const lens=lenses.find(l=>l.id===s.lens) ?? lenses[1]
  const available=apertures.filter(a=>a>=lens.aperture)
  let aperture=Math.max(lens.aperture,s.aperture),shutter=s.shutter
  const target=sceneEV-s.compensation
  if(s.mode==='P')aperture=nearest(available,sceneEV>=12?5.6:2.8)
  if(s.mode==='A'||s.mode==='P')shutter=nearest(shutterSpeeds,aperture*aperture/(2**target*(s.iso/100)))
  if(s.mode==='S')aperture=nearest(available,Math.sqrt(2**target*shutter*(s.iso/100)))
  const meter=sceneEV-exposureValue(aperture,shutter,s.iso)
  return {aperture,shutter,meter,gain:2**Math.max(-7,Math.min(7,meter))}
}
export function verticalFov(focal:number){return 2*Math.atan(24/(2*focal))*180/Math.PI}
export function shutterLabel(seconds:number){return seconds>=1?seconds+'″':'1/'+Math.round(1/seconds)}
export function changeLens(s:Settings,id:LensId):Settings{
  const lens=lenses.find(l=>l.id===id)??lenses[1]
  return {...s,lens:id,focal:lens.min,aperture:Math.max(lens.aperture,s.aperture)}
}
export function cycleValue(values:readonly number[],current:number,step=1){const index=values.indexOf(nearest(values,current));return values[(index+step+values.length)%values.length]}

// Convención compartida: norte = -Z, guiñada positiva hacia +X.
export function opticalDirection(yaw:number,pitch:number):[number,number,number]{return [Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)]}
export function observerOffset(yaw:number,angle:number,distance=1.3):[number,number,number]{return [-Math.sin(yaw+angle)*distance,.36,Math.cos(yaw+angle)*distance]}
