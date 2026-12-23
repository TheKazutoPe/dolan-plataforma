import type { DatosBitacora, Listas, TipoLista } from './tipos'

const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim()

const CAMPOS: [RegExp, string][] = [
  [/^INC\s*:/, 'inc'], [/^CRQ\s*:/, 'crq'], [/^FECHA\s*:/, 'fecha'],
  [/^NOMBRE (DEL? )?SITE\s*:/, 'site'], [/^ID (DEL? )?SITE\s*:/, 'idSite'], [/^TIPO DE ESTACION\s*:/, 'tipoEstacion'],
  [/^BRIGADA\s*#?\s*:/, 'brigada'], [/^TEC(NICO)?\.?\s*#?\s*1\s*:/, 'tec1'], [/^TEC(NICO)?\.?\s*#?\s*2\s*:/, 'tec2'],
  [/^UNIDAD MOVIL\s*:/, 'unidad'], [/^ZONA\s*:/, 'zona'],
]

export interface Faltante { campo: keyof DatosBitacora; tipo: TipoLista; nombre: string; codigo: string | null }
export interface Lectura { datos: Partial<DatosBitacora>; faltantes: Faltante[]; brigadaDesconocida: string; fecha: string; leidos: number }

/** Interpreta el "FORMATO DE REPORTE PARA INCIDENCIA" que se envía por WhatsApp. */
export function leerReporte(texto: string, listas: Listas): Lectura {
  const v: Record<string, string> = {}
  const detalle: string[] = []
  let enDetalle = false
  for (const cruda of texto.split(/\r?\n/)) {
    const linea = cruda.replace(/\*/g, '').replace(/^[\s•·.\-#\u200e]+/, '').trim()
    const p = plano(linea)
    if (/^OYM\s*:/.test(p)) { v.oym = linea.slice(linea.indexOf(':') + 1).trim(); continue }
    if (/^DETALLE DE LO REALIZADO/.test(p)) { enDetalle = true; continue }
    if (enDetalle) {
      if (!/^REPORTE DE ATENCION\s*:?$/.test(p)) detalle.push(cruda.trim())
      continue
    }
    const campo = CAMPOS.find(([r]) => r.test(p))?.[1]
    if (campo) v[campo] = linea.slice(linea.indexOf(':') + 1).trim()
  }

  const datos: Partial<DatosBitacora> = {}
  const faltantes: Faltante[] = []
  const brigada = v.brigada ? listas.brigadas.find((b) => b.activo && plano(b.nombre) === plano(v.brigada)) : undefined
  if (brigada) {
    datos.brigada_id = brigada.id
    for (const k of ['coordinador_id', 'servicio_id', 'tecnico1_id', 'tecnico2_id', 'unidad_movil_id'] as const)
      if (brigada[k]) datos[k] = brigada[k]
  }
  const buscar = (campo: keyof DatosBitacora, tipo: TipoLista, nombre = '', codigo = '') => {
    if (!nombre && !codigo) return
    const delTipo = listas.opciones.filter((o) => o.tipo === tipo && o.activo)
    const o = (codigo && delTipo.find((x) => x.codigo && plano(x.codigo) === plano(codigo)))
      || (nombre && delTipo.find((x) => plano(x.nombre) === plano(nombre)))
    if (o) Object.assign(datos, { [campo]: o.id })
    else {
      Object.assign(datos, { [campo]: null })   // no dejar el valor habitual si el reporte dice otra cosa
      if (nombre) faltantes.push({ campo, tipo, nombre: nombre.toUpperCase(), codigo: codigo.toUpperCase() || null })
    }
  }
  buscar('estacion_id', 'estacion', v.site, v.idSite)
  buscar('tipo_estacion_id', 'tipo_estacion', v.tipoEstacion)
  buscar('tecnico1_id', 'tecnico', v.tec1)
  buscar('tecnico2_id', 'tecnico', v.tec2)
  buscar('unidad_movil_id', 'unidad_movil', v.unidad)
  buscar('zona_id', 'zona', v.zona)
  buscar('oym_id', 'oym', v.oym)
  if (v.inc) datos.inc = v.inc
  if (v.crq) datos.crq = v.crq
  const d = detalle.join('\n').trim()
  if (d) datos.detalle = d
  return { datos, faltantes, brigadaDesconocida: v.brigada && !brigada ? v.brigada : '', fecha: v.fecha ?? '',
    leidos: Object.values(v).filter(Boolean).length + (d ? 1 : 0) }
}
