import type { Vec3 } from '../../engine/assembly/math'

export interface PartInfo {
  id: string
  name: string
  system: string
  description: string
  fact: string
  base: Vec3
  offset: Vec3
}

export const cameraParts: PartInfo[] = [
  { id: 'body', name: 'Carcasa y chasis', system: 'Estructura', description: 'Protege la electrónica y mantiene alineados el sensor y la montura del objetivo.', fact: 'La precisión mecánica es esencial para mantener el plano focal.', base: [0,0,0], offset: [-2.3,0,-0.75] },
  { id: 'board', name: 'Placa principal', system: 'Electrónica', description: 'Coordina el sensor, los controles, el almacenamiento y el procesamiento de la imagen.', fact: 'Convierte y procesa las señales capturadas antes de guardar la fotografía.', base: [0,0,-0.45], offset: [0.7,0,-1.8] },
  { id: 'sensor', name: 'Sensor CMOS', system: 'Captura', description: 'Transforma la luz que llega a sus fotodiodos en señales eléctricas que se procesan como una imagen.', fact: 'El sensor se sitúa en el plano focal. No es una lente.', base: [0,0,0.02], offset: [0,0,0.32] },
  { id: 'shutter', name: 'Obturador mecánico', system: 'Captura', description: 'Sus cortinillas controlan el intervalo durante el cual la luz alcanza el sensor en una captura mecánica.', fact: 'Una exposición corta ayuda a congelar el movimiento.', base: [0,0,0.19], offset: [0,0,0.9] },
  { id: 'mount', name: 'Montura', system: 'Estructura', description: 'Une el objetivo al cuerpo y conserva la distancia de registro entre la óptica y el sensor.', fact: 'Los contactos eléctricos permiten comunicar el cuerpo y el objetivo.', base: [0,0,0.61], offset: [0,0,1.48] },
  { id: 'barrel', name: 'Barril del objetivo', system: 'Óptica', description: 'Aloja los grupos ópticos y los mecanismos de enfoque y apertura.', fact: 'Los anillos exteriores permiten controlar ajustes del objetivo.', base: [0,0,1.43], offset: [1.9,0,1.35] },
  { id: 'aperture', name: 'Diafragma', system: 'Óptica', description: 'Un conjunto de láminas regula el tamaño de la abertura por la que pasa la luz.', fact: 'Un número f mayor representa una abertura relativa menor.', base: [0,0,1.50], offset: [0,0,2.0] },
  { id: 'glass', name: 'Grupo óptico', system: 'Óptica', description: 'Las superficies de vidrio refractan la luz para formar una imagen en el plano del sensor.', fact: 'En un objetivo real, varios elementos corrigen aberraciones ópticas.', base: [0,0,2.12], offset: [0,0,2.75] },
  { id: 'battery', name: 'Batería', system: 'Alimentación', description: 'Suministra energía a los componentes electrónicos y a los mecanismos eléctricos de la cámara.', fact: 'La autonomía depende del uso de la pantalla, el sensor y los motores.', base: [1.28,-0.34,-0.07], offset: [0,-1.8,0] },
  { id: 'display', name: 'Pantalla LCD', system: 'Visualización', description: 'Permite encuadrar, revisar fotografías y ajustar la configuración de la cámara.', fact: 'La pantalla muestra una representación procesada de la señal del sensor.', base: [-0.13,0,-0.68], offset: [0,0,-2.25] },
  { id: 'controls', name: 'Controles', system: 'Interfaz', description: 'Los botones, diales y el disparador permiten comunicarse con el procesador de la cámara.', fact: 'Los controles físicos facilitan cambiar parámetros sin apartar la vista del encuadre.', base: [0,1.13,0], offset: [0,1.35,0] },
]
export const cameraManifest = {
  id: 'camera',
  title: 'La cámara fotográfica',
  category: 'Óptica y tecnología',
  description: 'De la luz a la imagen: descubre el mecanismo que transforma un instante en una fotografía.',
  parts: cameraParts,
}
