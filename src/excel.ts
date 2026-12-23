import writeExcelFile from 'write-excel-file/browser'
import type { Bitacora } from './tipos'
import type { nombres } from './util'

type Fila = { b: Bitacora; n: ReturnType<typeof nombres> }

/** Excel no guarda zona horaria: se pasa la hora local como si fuera UTC. */
function local(iso: string | null) {
  if (!iso) return null
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
}

export async function exportarExcel(filas: Fila[], archivo: string) {
  const t = (value: string | null) => (value ? { value, type: String, wrap: true, alignVertical: 'top' as const } : null)
  const h = (iso: string | null, format = 'hh:mm AM/PM') => {
    const value = local(iso)
    return value ? { value, type: Date, format, alignVertical: 'top' as const } : null
  }
  // Las primeras 16 columnas conservan el orden del Excel que ya usa la empresa.
  const cols: [string, number, (f: Fila) => any][] = [
    ['ITEM', 8, ({ b }) => ({ value: b.item, type: Number, alignVertical: 'top' })],
    ['FECHA', 12, ({ b }) => h(b.hora_asignada, 'dd/mm/yyyy')],
    ['ZONA', 16, ({ n }) => t(n.zona)],
    ['COORDINADOR', 20, ({ n }) => t(n.coordinador)],
    ['MANTENIMIENTO', 16, ({ b }) => t(b.mantenimiento)],
    ['SERVICIO', 10, ({ n }) => t(n.servicio)],
    ['BRIGADA', 16, ({ n }) => t(n.brigada)],
    ['PERSONAL TECNICO', 22, ({ n }) => t(n.tecnicos)],
    ['ESTACION', 20, ({ n }) => t(n.estacion)],
    ['TRABAJO', 50, ({ b }) => t(b.trabajo)],
    ['HORA ASIGNADA', 16, ({ b }) => h(b.hora_asignada)],
    ['HORA DESPLAZAMIENTO', 22, ({ b }) => h(b.hora_desplazamiento)],
    ['HORA LLEGADA', 15, ({ b }) => h(b.hora_llegada)],
    ['HORA FIN', 12, ({ b }) => h(b.hora_fin)],
    ['LLEGADA A BASE', 16, ({ b }) => (b.base_no_aplica ? t('NA') : h(b.hora_base))],
    ['OBSERVACIONES', 40, ({ b, n }) => t([n.causa, b.observaciones].filter(Boolean).join(' - '))],
    ['ESTADO', 13, ({ b }) => t(b.estado)],
    ['INC', 12, ({ b }) => t(b.inc)],
    ['CRQ', 12, ({ b }) => t(b.crq)],
    ['TIPO DE TRABAJO', 26, ({ n }) => t(n.tipoTrabajo)],
    ['UNIDAD MOVIL', 14, ({ n }) => t(n.unidad)],
    ['OYM', 18, ({ n }) => t(n.oym)],
    ['DETALLE', 60, ({ b }) => t(b.detalle)],
  ]
  const cabecera = cols.map(([value]) => ({ value, fontWeight: 'bold' as const, textColor: '#FFFFFF', backgroundColor: '#263A7C' }))
  await writeExcelFile([cabecera, ...filas.map((f) => cols.map(([, , celda]) => celda(f)))], {
    columns: cols.map(([, width]) => ({ width })),
    stickyRowsCount: 1,
  }).toFile(archivo)
}
