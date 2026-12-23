export const LISTAS = {
  zona: 'Zonas',
  coordinador: 'Coordinadores',
  servicio: 'Servicios',
  tecnico: 'Técnicos',
  estacion: 'Estaciones / sites',
  tipo_estacion: 'Tipos de estación',
  tipo_trabajo: 'Tipos de trabajo',
  causa: 'Causas / observaciones',
  unidad_movil: 'Unidades móviles',
  oym: 'Contactos OYM',
} as const
export type TipoLista = keyof typeof LISTAS

export interface Opcion { id: string; tipo: TipoLista; nombre: string; codigo: string | null; activo: boolean }

export interface Brigada {
  id: string; nombre: string; activo: boolean
  coordinador_id: string | null; servicio_id: string | null
  tecnico1_id: string | null; tecnico2_id: string | null; unidad_movil_id: string | null
}

export interface Perfil {
  id: string; email: string | null; nombre: string
  rol: 'admin' | 'coordinador' | 'tecnico'; activo: boolean; tecnico_id: string | null
}

/** Los registros de ejemplo llevan esta marca en el CRQ y se pueden borrar todos juntos. */
export const MARCA_EJEMPLO = 'EJEMPLO'

export const ESTADOS = ['ASIGNADO', 'EN CAMINO', 'EN SITIO', 'FINALIZADO'] as const

/** Campos que se editan en el formulario. */
export interface DatosBitacora {
  mantenimiento: 'PREVENTIVO' | 'CORRECTIVO'
  inc: string | null; crq: string | null
  zona_id: string | null; coordinador_id: string | null; servicio_id: string | null
  brigada_id: string | null; tecnico1_id: string | null; tecnico2_id: string | null
  unidad_movil_id: string | null; estacion_id: string | null; tipo_estacion_id: string | null
  tipo_trabajo_id: string | null; trabajo: string | null
  hora_asignada: string | null; hora_desplazamiento: string | null; hora_llegada: string | null
  hora_fin: string | null; hora_base: string | null; base_no_aplica: boolean
  causa_id: string | null; observaciones: string | null; detalle: string | null; oym_id: string | null
}

export interface Bitacora extends DatosBitacora {
  id: string; item: number; estado: (typeof ESTADOS)[number]; creado_por: string | null
}

export interface Listas { opciones: Opcion[]; brigadas: Brigada[] }
