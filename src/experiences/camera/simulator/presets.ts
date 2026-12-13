import { lenses, shutterLabel } from './photography'
import type { SceneId, Settings } from './photography'
import type { Glyph } from './InstrumentIcons'

type RecipeSettings=Pick<Settings,'mode'|'lens'|'focal'|'aperture'|'shutter'|'iso'|'whiteBalance'|'focus'|'autofocus'|'compensation'|'timer'>
export interface Recipe {
  id:string; scene:SceneId; title:string; goal:string; settings:RecipeSettings;
  why:{lens:string;aperture:string;shutter:string;iso:string;whiteBalance:string;focus:string}; framing:string; note?:string
}
function recipe(id:string,scene:SceneId,title:string,goal:string,settings:Omit<RecipeSettings,'mode'|'compensation'|'timer'>,why:Recipe['why'],framing:string,note?:string):Recipe{
  return {id,scene,title,goal,settings:{mode:'M',compensation:0,timer:0,...settings},why,framing,note}
}
export const recipes:Recipe[]=[
  recipe('golden','sunset','Paisaje dorado','Conserva el color del cielo y el detalle del paisaje.',
    {lens:'wide',focal:24,aperture:5.6,shutter:1/30,iso:100,whiteBalance:5500,focus:20,autofocus:false},
    {lens:'El gran angular reúne el horizonte, el agua y las montañas en el mismo encuadre.',aperture:'f/5.6 equilibra la entrada de luz y una profundidad de campo amplia.',shutter:'1/30 s deja pasar más luz al caer el sol. En una cámara real conviene apoyar el equipo para evitar trepidación.',iso:'ISO 100 evita amplificar innecesariamente el ruido.',whiteBalance:'5500 K conserva parte del tono cálido del atardecer, en vez de neutralizarlo por completo.',focus:'Enfoca a una distancia lejana para mantener el paisaje definido.'},
    'Busca el reflejo del sol sobre el agua y deja espacio alrededor del horizonte.'),
  recipe('coast','beach','Costa luminosa','Mantén la arena y el agua con una exposición equilibrada.',
    {lens:'wide',focal:24,aperture:8,shutter:1/250,iso:100,whiteBalance:5500,focus:12,autofocus:false},
    {lens:'24 mm permite incluir palmeras, mar y cielo sin alejarte demasiado.',aperture:'f/8 ayuda a mantener enfocados varios planos del paisaje.',shutter:'1/250 s limita la luz de la playa y reduce el desenfoque de las olas.',iso:'Con luz abundante, ISO 100 reduce el ruido.',whiteBalance:'5500 K se aproxima a la luz diurna del entorno.',focus:'Una distancia intermedia favorece la nitidez del paisaje; si acercas un objeto, vuelve a enfocar.'},
    'Encuadra una palmera en primer plano y el mar al fondo.'),
  recipe('freeze','street','Congelar el movimiento','Captura los vehículos con menos desenfoque.',
    {lens:'zoom',focal:50,aperture:4,shutter:1/500,iso:200,whiteBalance:5500,focus:10,autofocus:true},
    {lens:'50 mm separa el vehículo del entorno sin un encuadre demasiado estrecho.',aperture:'f/4 permite una velocidad rápida y cierta separación del fondo.',shutter:'1/500 s reduce el desplazamiento del vehículo durante la exposición.',iso:'ISO 200 compensa parte de la luz perdida al usar una velocidad rápida.',whiteBalance:'5500 K es un punto de partida para la ciudad durante el día.',focus:'Activa AF y toca un vehículo cuando esté dentro del encuadre.'},
    'Anticipa el paso de un vehículo y deja espacio en la dirección de su movimiento.'),
  recipe('motion','street','Movimiento intencional','Observa el efecto de una obturación más lenta.',
    {lens:'zoom',focal:35,aperture:16,shutter:1/15,iso:100,whiteBalance:5500,focus:10,autofocus:true},
    {lens:'35 mm incluye más contexto y permite comparar el objeto con edificios inmóviles.',aperture:'f/16 reduce la luz para compensar la exposición más larga.',shutter:'1/15 s muestra el desplazamiento de objetos móviles. El motor aproxima el efecto con muestras temporales.',iso:'ISO 100 limita la ganancia mientras alargas la exposición.',whiteBalance:'5500 K mantiene una referencia de color diurna.',focus:'Enfoca un objeto a la distancia de la trayectoria del vehículo.'},
    'Mantén fija la cámara mientras pasa un vehículo. Compara el resultado con Congelar el movimiento.'),
  recipe('night-city','night','Ciudad iluminada','Aprovecha las luces artificiales sin subir demasiado el ISO.',
    {lens:'normal',focal:35,aperture:2.8,shutter:1/8,iso:200,whiteBalance:3400,focus:12,autofocus:false},
    {lens:'35 mm conserva contexto y admite aperturas amplias.',aperture:'f/2.8 deja entrar más luz que f/8.',shutter:'1/8 s recoge más luz, pero puede mostrar movimiento. En fotografía real usa apoyo o trípode.',iso:'ISO 200 limita el ruido frente a sensibilidades mucho mayores.',whiteBalance:'3400 K compensa la dominante cálida de muchas luces urbanas.',focus:'Enfoca las fachadas o luces a media distancia; AF puede resultar menos fiable en oscuridad real.'},
    'Usa las farolas y ventanas como puntos de interés. Evita que las luces ocupen todo el encuadre.'),
  recipe('portrait','studio','Retrato con fondo suave','Separa el sujeto del fondo con poca profundidad de campo.',
    {lens:'portrait',focal:85,aperture:2,shutter:1/125,iso:100,whiteBalance:5500,focus:8,autofocus:true},
    {lens:'85 mm ofrece un encuadre estrecho desde una distancia cómoda.',aperture:'f/2 reduce la profundidad de campo y ayuda a desenfocar el fondo.',shutter:'1/125 s es un punto de partida para un retrato relativamente quieto.',iso:'ISO 100 aprovecha la iluminación controlada y limita el ruido.',whiteBalance:'5500 K se aproxima a la iluminación neutra del estudio virtual.',focus:'Toca la cara del sujeto, idealmente los ojos, para situar el plano de enfoque.'},
    'Coloca el rostro en el centro o cerca de un tercio y comprueba el fondo.'),
  recipe('stars','astro','Paisaje de estrellas','Registra el cielo y su relación con el paisaje nocturno.',
    {lens:'wide',focal:24,aperture:2.8,shutter:1,iso:200,whiteBalance:4500,focus:100,autofocus:false},
    {lens:'24 mm abarca más cielo y paisaje que un teleobjetivo.',aperture:'f/2.8 recoge más luz de estrellas débiles.',shutter:'1 s aumenta la exposición. En la realidad el tiempo máximo sin trazas depende de la focal y la rotación terrestre.',iso:'ISO 200 es suficiente como punto de partida en este entorno calibrado por EV; en cielos reales pueden requerirse valores mayores.',whiteBalance:'4500 K ofrece un cielo ligeramente frío sin neutralizar toda la escena.',focus:'Selecciona ∞ (100 m en el modelo) para representar un enfoque muy lejano.'},
    'Eleva el objetivo y deja una franja de montañas en la parte inferior.'),
  recipe('moon','astro','Detalle de la Luna','Acerca la superficie lunar y reduce la exposición respecto al cielo.',
    {lens:'tele',focal:200,aperture:4,shutter:1/8,iso:1600,whiteBalance:4500,focus:100,autofocus:false},
    {lens:'200 mm estrecha el campo visual y aumenta el tamaño aparente de la Luna.',aperture:'f/4 es la apertura máxima del teleobjetivo virtual.',shutter:'1/8 s con estos ajustes reduce un paso la exposición de referencia de este cielo simulado. Una Luna real iluminada requiere normalmente tiempos mucho más rápidos.',iso:'ISO 1600 compensa la apertura del teleobjetivo en el modelo; no es una recomendación universal para la Luna real.',whiteBalance:'4500 K mantiene una representación relativamente neutra del paisaje nocturno.',focus:'La Luna está muy lejos: utiliza el ajuste de infinito del simulador.'},
    'Apunta al disco lunar. El preset centra la dirección inicial; ajusta el encuadre antes de disparar.',
    'La Luna y las estrellas comparten un exposímetro global aproximado. Estos valores son del simulador, no una receta para fotografiar la Luna real.'),
]
export function recipesFor(scene:SceneId){return recipes.filter(p=>p.scene===scene)}
export function applyRecipe(s:Settings,p:Recipe):Settings{return {...s,...p.settings}}
export interface GuideStep {target:string;icon:Glyph;title:string;value:string;why:string;patch?:Partial<Settings>;aim?:boolean}
export function recipeSteps(p:Recipe):GuideStep[]{
  const s=p.settings,lens=lenses.find(l=>l.id===s.lens)!
  return [
    {target:'.exposure-modes',icon:'mode',title:'Modo de exposición',value:'M · Manual',why:'Aprende la relación entre apertura, tiempo e ISO sin que el programa automático cambie otros valores.',patch:{mode:'M',compensation:0}},
    {target:'[aria-label="Objetivo"]',icon:'lens',title:'El objetivo',value:lens.name+' · '+s.focal+' mm',why:p.why.lens,patch:{lens:s.lens,focal:s.focal},aim:p.id==='moon'},
    {target:'[aria-label="Apertura"]',icon:'aperture',title:'Apertura',value:'f/'+s.aperture,why:p.why.aperture,patch:{aperture:s.aperture}},
    {target:'[aria-label="Velocidad de obturación"]',icon:'shutter',title:'Velocidad de obturación',value:shutterLabel(s.shutter),why:p.why.shutter,patch:{shutter:s.shutter}},
    {target:'[aria-label="ISO"]',icon:'iso',title:'Sensibilidad ISO',value:'ISO '+s.iso,why:p.why.iso,patch:{iso:s.iso}},
    {target:'[aria-label="Balance de blancos"]',icon:'wb',title:'Balance de blancos',value:s.whiteBalance+' K',why:p.why.whiteBalance,patch:{whiteBalance:s.whiteBalance}},
    {target:'.sim-focus-head',icon:'focus',title:'Enfoque',value:s.autofocus?'AF · toca el sujeto':s.focus>=100?'MF · ∞':'MF · '+s.focus+' m',why:p.why.focus,patch:{focus:s.focus,autofocus:s.autofocus}},
    {target:'.sim-meter',icon:'dial',title:'Revisa la exposición',value:'Comprueba el exposímetro',why:'Cerca de 0 EV está la referencia del entorno; valores negativos oscurecen y positivos aclaran. No es obligatorio llevarlo a cero si buscas un efecto creativo.'},
    {target:'.sim-screen',icon:'display',title:'Compón tu imagen',value:'Encuadre libre',why:p.framing},
    {target:'.sim-shutter',icon:'lens',title:'Dispara y compara',value:'Tu primera fotografía',why:'Termina el recorrido y pulsa Disparar. Abre la galería, revisa los parámetros y repite modificando un solo ajuste.'},
  ]
}
