import type { Bitacora, Listas, Perfil } from './tipos'

const dos = (n: number) => String(n).padStart(2, '0')

/** ISO -> valor de <input type="datetime-local"> en hora local. */
export function aLocal(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}`
}
export const deLocal = (v: string): string | null => (v ? new Date(v).toISOString() : null)

/** Hora actual sin segundos, para que coincida con lo que muestra el campo. */
export const ahora = () => new Date(Math.floor(Date.now() / 60000) * 60000).toISOString()

export const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''
export const hora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true }) : ''

export function minutos(desde: string | null, hasta: string | null): number | null {
  if (!desde || !hasta) return null
  const m = Math.round((Date.parse(hasta) - Date.parse(desde)) / 60000)
  return m < 0 ? null : m
}
export function textoMinutos(m: number): string {
  m = Math.round(m)
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60)
  return d ? `${d} d${h ? ` ${h} h` : ''}` : h ? `${h} h ${dos(m % 60)} min` : `${m} min`
}
export function duracion(desde: string | null, hasta: string | null): string {
  const m = minutos(desde, hasta)
  return m === null ? '' : textoMinutos(m)
}

/** Misma regla que la política "editar" de la base de datos. */
export const puedeEditar = (b: Bitacora, p: Perfil) => p.rol !== 'tecnico' || b.creado_por === p.id
  || (!!p.tecnico_id && [b.tecnico1_id, b.tecnico2_id].includes(p.tecnico_id))

/** 'EN SITIO' -> 'En sitio' */
export const textoEstado = (e: string) => e[0] + e.slice(1).toLowerCase()

export function nombres(b: Bitacora, l: Listas) {
  const op = (id: string | null) => l.opciones.find((o) => o.id === id)
  const n = (id: string | null) => op(id)?.nombre ?? ''
  return {
    zona: n(b.zona_id), coordinador: n(b.coordinador_id), servicio: n(b.servicio_id),
    brigada: l.brigadas.find((x) => x.id === b.brigada_id)?.nombre ?? '',
    tecnico1: n(b.tecnico1_id), tecnico2: n(b.tecnico2_id),
    tecnicos: [n(b.tecnico1_id), n(b.tecnico2_id)].filter(Boolean).join('/'),
    unidad: n(b.unidad_movil_id), estacion: n(b.estacion_id), codigoEstacion: op(b.estacion_id)?.codigo ?? '',
    tipoEstacion: n(b.tipo_estacion_id), tipoTrabajo: n(b.tipo_trabajo_id), causa: n(b.causa_id), oym: n(b.oym_id),
  }
}

/** Mismo formato que hoy se escribe a mano en WhatsApp. */
export function reporteWhatsApp(b: Bitacora, l: Listas): string {
  const n = nombres(b, l)
  return `*FORMATO DE REPORTE PARA INCIDENCIA*
• #INC: ${b.inc ?? ''}
• #CRQ: ${b.crq ?? ''}
• Fecha: ${fecha(b.hora_asignada)}
• Nombre site: ${n.estacion}
• ID site: ${n.codigoEstacion}
• Tipo de estación: ${n.tipoEstacion}
• *Brigada #:* ${n.brigada}
• Tec. #1: ${n.tecnico1}
• Tec. #2: ${n.tecnico2}
• Unidad Móvil: ${n.unidad}
• *Zona:* ${n.zona}

*DETALLE DE LO REALIZADO*
REPORTE DE ATENCIÓN:
${b.detalle ?? ''}

OYM: ${n.oym}`
}
