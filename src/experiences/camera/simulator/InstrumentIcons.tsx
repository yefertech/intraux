// Una misma colección vectorial para el panel y el firmware de la LCD.
export const glyphs={
  sunset:'M2 17h20M4 21h16M7 17a5 5 0 0 1 10 0M12 3v3M3 10l3 2M21 10l-3 2M5 5l2 3M19 5l-2 3',
  beach:'M2 19c3-3 5 3 8 0s5 3 8 0 4 0 4 0M2 15h20M6 12c2-5 5-7 9-7M13 5l-3 10M13 5c3-2 6-1 8 2M13 5c-3-3-7-2-10 1',
  street:'M3 21V8h5v13M8 21V3h8v18M16 21V10h5v11M2 21h20M11 7h2M11 11h2M11 15h2',
  night:'M17 3a7 7 0 1 0 4 11 7 7 0 0 1-4-11ZM4 21v-6h4v6M12 21v-4h4v4M2 21h20',
  astro:'M15 3a7 7 0 1 0 6 10 7 7 0 0 1-6-10ZM5 3v6M2 6h6M19 17v5M16.5 19.5h5M4 16v4M2 18h4',
  studio:'M4 4h16v12H4zM8 20h8M12 16v4M12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM8 14c0-3 8-3 8 0',
  lens:'M3 8h4l2-3h10l2 3v10H3zM9 13a4 4 0 1 0 8 0 4 4 0 0 0-8 0M5 10h2',
  wide:'M3 8h4l2-3h10l2 3v10H3zM9 13a4 4 0 1 0 8 0 4 4 0 0 0-8 0M1 3l4 2M23 3l-4 2',
  tele:'M2 8h3l2-3h12v3h3v8h-3v3H7l-2-3H2zM9 5v14M15 5v14M19 8v8',
  aperture:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 2l5 8M21 8l-9 1M20 18l-5-8M12 22l-5-8M3 16l9-1M4 6l5 8',
  shutter:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 4V2M9 2h6M12 7v5l4 2M20 5l2 2',
  iso:'M3 5h18v14H3zM7 8v8M10 8h3l-3 8h3M16 8h2v8h-2z',
  wb:'M12 3a7 7 0 0 0-4 13v2h8v-2a7 7 0 0 0-4-13ZM9 21h6M12 1v1M3 4l2 2M21 4l-2 2',
  focus:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  grid:'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
  sound:'M3 9h4l5-4v14l-5-4H3zM15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14',
  timer:'M12 4a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v6l4 2M9 2h6',
  dial:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l3 2M12 1v2M1 12h2M21 12h2',
  system:'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  display:'M2 4h20v13H2zM8 21h8M12 17v4',
  playback:'M3 4h18v16H3zM10 8l6 4-6 4z',
  reset:'M4 10a8 8 0 1 1 2 8M4 3v7h7',
  battery:'M2 7h18v10H2zM20 10h2v4h-2M5 10h3v4H5M10 10h3v4h-3M15 10h2v4h-2',
  check:'M4 12l5 5L20 6',
  arrow:'M9 5l7 7-7 7',
  mode:'M3 18V6l5 7 4-7v12M15 18V6h4l2 2v3l-2 2h-4',
} as const
export type Glyph=keyof typeof glyphs
export function InstrumentIcon({name,size=19}:{name:Glyph;size?:number}){
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={glyphs[name]}/></svg>
}
export function drawGlyph(ctx:CanvasRenderingContext2D,name:Glyph,x:number,y:number,size:number,color:string){
  ctx.save();ctx.translate(x,y);ctx.scale(size/24,size/24);ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(new Path2D(glyphs[name]));ctx.restore()
}
