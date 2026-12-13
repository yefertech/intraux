// Contenido didáctico de una cámara sin espejo genérica.
// Los ejemplos explican el funcionamiento real; no todos están simulados.
export interface PartLesson {
  mechanism: string
  example: string
  observation: string
  related: string[]
}

export const partLessons: Record<string, PartLesson> = {
  body: {
    mechanism: 'El chasis actúa como soporte rígido. La cubierta protege los circuitos y permite sujetar la cámara. La montura y el sensor deben conservar una alineación precisa para que la imagen llegue enfocada al plano de captura.',
    example: 'Si el soporte del sensor se deformara tras un golpe, un lado de la fotografía podría aparecer desenfocado aunque el centro estuviera nítido.',
    observation: 'Separa la carcasa y observa la abertura frontal, la empuñadura y el espacio ocupado por la electrónica.',
    related: ['mount', 'sensor', 'board'],
  },
  board: {
    mechanism: 'Recibe los datos digitales del sensor y las instrucciones de los controles. El procesador organiza la captura, aplica ajustes como el balance de blancos y genera una imagen para la pantalla o el almacenamiento.',
    example: 'Al cambiar el balance de blancos de luz cálida a luz de día, la electrónica modifica cómo se interpretan los colores. No cambia la luz que entra por el objetivo.',
    observation: 'Aísla la placa para reconocer el procesador, los circuitos y los contactos representados.',
    related: ['sensor', 'controls', 'display'],
  },
  sensor: {
    mechanism: 'Sus fotodiodos convierten los fotones en carga eléctrica. La electrónica lee esa carga y la transforma en valores digitales. En muchos sensores, un mosaico de filtros permite reconstruir el color.',
    example: 'Con poca luz llegan menos fotones. Si se aumenta el ISO, la señal se amplifica o se reajusta digitalmente y el ruido puede hacerse más visible; el ISO no aumenta la luz que llega al sensor.',
    observation: 'Aísla el sensor rectangular. Observa su posición detrás del obturador y en el extremo del recorrido óptico.',
    related: ['glass', 'shutter', 'board'],
  },
  shutter: {
    mechanism: 'En un obturador mecánico de plano focal, las cortinillas delimitan el tiempo de exposición. Con tiempos muy breves, recorren el sensor formando una ranura. Algunas cámaras también permiten obturación electrónica.',
    example: 'A 1/1000 s se puede congelar mejor un ciclista que a 1/30 s, manteniendo las demás condiciones. Una exposición larga registra más movimiento y recibe más luz.',
    observation: 'Separa el obturador del sensor e identifica las cortinillas. El modelo todavía no reproduce su movimiento de disparo.',
    related: ['sensor', 'aperture', 'controls'],
  },
  mount: {
    mechanism: 'Un acople mecánico fija el objetivo al cuerpo. Sus superficies mantienen la distancia de registro, y los contactos eléctricos pueden transmitir energía, enfoque, apertura y datos del objetivo.',
    example: 'Un objetivo incompatible puede no encajar o no enfocar correctamente al infinito sin un adaptador adecuado.',
    observation: 'Aísla la montura y localiza el anillo metálico y los contactos dorados.',
    related: ['body', 'barrel', 'sensor'],
  },
  barrel: {
    mechanism: 'El barril sostiene los elementos ópticos y sus guías. Los anillos o motores mueven grupos internos para enfocar; en objetivos zoom, otros grupos modifican la distancia focal.',
    example: 'Al enfocar un objeto cercano, el sistema modifica la posición de los grupos ópticos. Un objetivo fijo de 35 mm no cambia su distancia focal como un zoom.',
    observation: 'Separa el barril y fíjate en sus anillos, cavidad y relación con el diafragma y las lentes.',
    related: ['mount', 'glass', 'aperture'],
  },
  aperture: {
    mechanism: 'Las láminas forman una abertura variable. El número f es la distancia focal dividida por el diámetro de la pupila de entrada. Aumentarlo reduce la iluminación del sensor y suele aumentar la profundidad de campo, si lo demás permanece igual.',
    example: 'Al pasar de f/2.8 a f/5.6, llega aproximadamente una cuarta parte de la luz ideal. Una apertura amplia ayuda a separar un retrato de su fondo.',
    observation: 'Abre el modo Óptica, cambia el número f y compara la abertura representada y el medidor de luz relativa.',
    related: ['glass', 'shutter', 'sensor'],
  },
  glass: {
    mechanism: 'Las lentes refractan la luz al atravesar superficies con distinto índice de refracción. Los grupos ópticos dirigen los rayos hacia el plano del sensor y corrigen defectos como la aberración cromática.',
    example: 'Si el enfoque se sitúa en una persona cercana, un fondo lejano puede quedar desenfocado. La apertura y la distancia al sujeto también influyen.',
    observation: 'Aísla el grupo óptico y examina las superficies curvas. El vidrio representado no calcula todavía la refracción física de los rayos.',
    related: ['barrel', 'aperture', 'sensor'],
  },
  battery: {
    mechanism: 'La batería entrega energía eléctrica a los circuitos, la pantalla, los motores de enfoque y otros mecanismos. Un sistema de gestión regula la alimentación y supervisa el nivel de carga.',
    example: 'Grabar vídeo o usar continuamente el visor electrónico suele consumir más energía que dejar la cámara en reposo.',
    observation: 'Separa la batería de la empuñadura e identifica su carcasa y terminales eléctricos.',
    related: ['board', 'display', 'controls'],
  },
  display: {
    mechanism: 'La pantalla recibe una imagen procesada por la electrónica. En una cámara sin espejo, la vista en directo puede proceder del sensor y mostrar ajustes de exposición, enfoque y menús.',
    example: 'Aumentar el brillo de la pantalla facilita ver el encuadre bajo el sol, pero no vuelve más luminosa la fotografía guardada.',
    observation: 'Gira el modelo para observar la pantalla trasera y luego sepárala de la carcasa. Su superficie aún no muestra una escena fotográfica simulada.',
    related: ['board', 'sensor', 'controls'],
  },
  controls: {
    mechanism: 'Los diales, botones y disparador envían instrucciones al procesador. Según el modo de exposición, el usuario puede elegir apertura, velocidad e ISO o dejar parte de los ajustes en manos de la cámara.',
    example: 'En prioridad de apertura, eliges el número f y la cámara puede ajustar la velocidad de obturación para compensar la exposición.',
    observation: 'Gira la cámara para localizar los diales y el disparador. El control funcional disponible por ahora es el número f del modo Óptica.',
    related: ['board', 'aperture', 'shutter'],
  },
}

export const lightPath = [
  { id: 'glass', title: 'La luz entra', text: 'El objetivo reúne y enfoca los rayos.' },
  { id: 'aperture', title: 'Se regula la luz', text: 'La apertura limita la cantidad de luz.' },
  { id: 'shutter', title: 'Se define el tiempo', text: 'La obturación controla la duración de la captura.' },
  { id: 'sensor', title: 'Se captura la señal', text: 'El sensor convierte la luz en datos.' },
  { id: 'board', title: 'Se procesa la imagen', text: 'La electrónica prepara la fotografía.' },
  { id: 'display', title: 'Se visualiza', text: 'La pantalla muestra una imagen procesada.' },
]
