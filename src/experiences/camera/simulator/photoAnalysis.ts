// Estadísticas del RGB de presentación, no del sensor RAW.
export const HISTOGRAM_BINS=64
export interface PhotoAnalysis {bins:number[];shadows:number;highlights:number;clippedChannels:number;mean:number}
export function analyzePixels(pixels:Uint8Array):PhotoAnalysis{
  const bins=Array<number>(HISTOGRAM_BINS).fill(0)
  let shadows=0,highlights=0,clippedChannels=0,sum=0
  const count=Math.floor(pixels.length/4)
  for(let i=0;i<count*4;i+=4){
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2],y=.2126*r+.7152*g+.0722*b
    bins[Math.min(HISTOGRAM_BINS-1,Math.floor(y*HISTOGRAM_BINS/256))]++
    if(y<=5)shadows++
    if(y>=250)highlights++
    if(Math.max(r,g,b)>=254)clippedChannels++
    sum+=y
  }
  const n=Math.max(1,count)
  return {bins:bins.map(v=>v/n),shadows:100*shadows/n,highlights:100*highlights/n,clippedChannels:100*clippedChannels/n,mean:sum/n}
}
export interface PhotoMetadata {focal:number;aperture:number;shutter:number;iso:number}
export function relativeExposure(a:PhotoMetadata,b:PhotoMetadata){
  return Math.log2((b.shutter/a.shutter)*(a.aperture/b.aperture)**2*(b.iso/a.iso))
}
