import type { PhotoAnalysis } from './photoAnalysis'
import { InstrumentIcon } from './InstrumentIcons'
export function PhotoAnalysisPanel({analysis,live=false}:{analysis:PhotoAnalysis|null;live?:boolean}){
  if(!analysis)return <div className="photo-analysis"><small>Preparando histograma…</small></div>
  const peak=Math.max(.00001,...analysis.bins),width=256,height=70
  const d='M0 '+height+' '+analysis.bins.map((v,i)=>'L'+(i+.5)*width/analysis.bins.length+' '+(height-v/peak*(height-5))).join(' ')+' L'+width+' '+height+' Z'
  return <section className={'photo-analysis'+(live?' photo-analysis-live':'')} aria-label={live?'Histograma en directo':'Histograma de fotografía'}>
    <header><span><InstrumentIcon name="dial" size={15}/> Histograma</span><small>{live?'En directo':'Captura'}</small></header>
    <svg viewBox="0 0 256 82" role="img" aria-label={'Distribución tonal. Sombras '+analysis.shadows.toFixed(1)+' por ciento; luces '+analysis.highlights.toFixed(1)+' por ciento.'}>
      <path d="M0 70H256 M64 0V70 M128 0V70 M192 0V70" stroke="#859781" opacity=".35" fill="none"/>
      <path d={d} fill="#a9ce91" fillOpacity=".65" stroke="#d1edbd" strokeWidth=".8"/>
      {Array.from({length:32},(_,i)=><rect key={i} x={i*8} y="73" width="8" height="5" fill={'rgb('+i*8+','+i*8+','+i*8+')'}/>)}
    </svg>
    <div className="photo-tones"><span>Sombras <strong>{analysis.shadows.toFixed(1)}%</strong></span><span>Luces <strong>{analysis.highlights.toFixed(1)}%</strong></span></div>
    <p>{analysis.highlights>=5?'Hay una zona importante cerca del blanco. Prueba una exposición menor.':analysis.shadows>=10?'Una parte de la imagen está cerca del negro. Revisa si deseas conservar detalle.':'La distribución depende de la escena; no necesita quedar centrada.'}</p>
    {!live&&<small>Canales cerca de saturación: {analysis.clippedChannels.toFixed(1)}%. Imagen final, no RAW.</small>}
  </section>
}
