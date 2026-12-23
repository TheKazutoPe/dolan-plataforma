/** Cliente en memoria para presentaciones (?demo). Todo es ficticio y nada se guarda. */
import type { Bitacora, Brigada, Opcion, Perfil, TipoLista } from './tipos'

const H = 36e5
let semilla = 7
const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647
const elegir = <T,>(xs: T[]) => xs[Math.floor(azar() * xs.length)]
/** Elige con más probabilidad los primeros. */
const sesgado = <T,>(xs: T[]) => xs[Math.floor(azar() ** 1.8 * xs.length)]

const op = (tipo: TipoLista, nombre: string, codigo: string | null = null): Opcion => ({ id: `${tipo}:${nombre}`, tipo, nombre, codigo, activo: true })
const varias = (tipo: TipoLista, ...n: string[]) => n.map((x) => op(tipo, x))

const EQUIPOS = [
  { nombre: 'CHOTA', t: ['MARCO SALAZAR', 'ELMER RUIZ'], u: 'DEM-101', zonas: ['CHOTA', 'CUTERVO'] },
  { nombre: 'MORROPON', t: ['IVAN CORDOVA', 'PERCY LEON'], u: 'DEM-102', zonas: ['MORROPON', 'HUANCABAMBA'] },
  { nombre: 'PACASMAYO', t: ['DAVID QUIROZ', 'HUGO TELLO'], u: 'DEM-103', zonas: ['PACASMAYO', 'CHOCOPE'] },
  { nombre: 'TAMBO GRANDE', t: ['OSCAR NUÑEZ', 'RAUL VEGAS'], u: 'DEM-104', zonas: ['PIURA', 'TAMBO GRANDE', 'LAS LOMAS', 'AYABACA'] },
  { nombre: 'C1 MC NORTE', t: ['LUIS PAREDES', 'JOEL RAMOS'], u: 'DEM-105', zonas: ['NORTE CHICO'] },
]
const ZONAS = EQUIPOS.flatMap((e) => e.zonas)
const AVERIAS: [string, (z: string) => string][] = [
  ['AVERÍA FTTH', (z) => `AVERÍA FTTH ${z} TRONCAL ${1 + Math.floor(azar() * 8)} - HILO ${1 + Math.floor(azar() * 96)}`],
  ['AVERÍA DORSAL', (z) => `AVERÍA DORSAL DIRECCIÓN ${z}`],
  ['AVERÍA CLIENTE CORPORATIVO', (z) => `AVERÍA CLIENTE CORPORATIVO, ENLACE ${z}`],
  ['AVERÍA MÓVIL', (z) => `AVERÍA MÓVIL SITE ${z}`],
  ['AVERÍA HUB', (z) => `AVERÍA HUB ${z} TRONCAL ${1 + Math.floor(azar() * 4)}`],
]
const CAUSAS = ['CORTE POR FENÓMENO NATURAL', 'CORTE POR CAMBIO DE POSTE', 'CORTE POR MORDEDURA DE ROEDOR', 'CORTE POR VANDALISMO', 'ACCIDENTE VEHICULAR', 'CORTE POR CAÍDA DE ÁRBOL']

const estado = (b: Partial<Bitacora>) => b.hora_fin ? 'FINALIZADO' : b.hora_llegada ? 'EN SITIO' : b.hora_desplazamiento ? 'EN CAMINO' : 'ASIGNADO'

const catalogo: Opcion[] = [
  ...varias('zona', ...ZONAS), op('coordinador', 'CARLOS MEDINA'), op('coordinador', 'ROSA CASTILLO'), op('servicio', 'PEXT'),
  ...EQUIPOS.flatMap((e) => varias('tecnico', ...e.t)), ...EQUIPOS.map((e) => op('unidad_movil', e.u)),
  ...ZONAS.map((z, i) => op('estacion', `SITE ${z}`, `DM${1001 + i}`)), ...varias('tipo_estacion', 'MOVIL', 'NODO', 'HUB'),
  ...AVERIAS.map(([t]) => op('tipo_trabajo', t)), op('tipo_trabajo', 'PATRULLAJE DE RED DORSAL'),
  ...varias('causa', ...CAUSAS, 'RECORRIDO PROGRAMADO'), op('oym', 'OYM DE TURNO'),
].sort((a, b) => a.nombre.localeCompare(b.nombre))

const brigadas: Brigada[] = EQUIPOS.map((e, i) => ({
  id: `b:${e.nombre}`, nombre: e.nombre, activo: true, coordinador_id: i % 2 ? 'coordinador:ROSA CASTILLO' : 'coordinador:CARLOS MEDINA',
  servicio_id: 'servicio:PEXT', tecnico1_id: `tecnico:${e.t[0]}`, tecnico2_id: `tecnico:${e.t[1]}`, unidad_movil_id: `unidad_movil:${e.u}`,
}))

function generar(): Bitacora[] {
  const ahora = Math.floor(Date.now() / 60000) * 60000
  const horas = [0.4, 1.1, 2.3, 3.2, 5.5, 7]   // trabajos abiertos ahora mismo
  for (let h = 9; h < 24 * 75; h += 1.5 + azar() * 9) horas.push(h)
  return horas.map((h, i) => {
    const e = sesgado([EQUIPOS[3], EQUIPOS[0], EQUIPOS[2], EQUIPOS[1], EQUIPOS[4]]), b = brigadas[EQUIPOS.indexOf(e)]
    const zona = sesgado(e.zonas), abierta = i < 6, preventivo = !abierta && azar() < 0.3
    const [tipo, texto] = sesgado(AVERIAS)
    const inicio = ahora - h * H, iso = (x: number) => new Date(inicio + Math.round(x * 60) * 60000).toISOString()
    const lento = 1 + Math.min(h / (24 * 75), 1) * 0.35   // mejora gradual en el tiempo
    const sale = 0.1 + azar() * 0.5, llega = sale + (0.4 + azar() * 1.9) * lento
    const fin = Math.min(llega + (0.8 + azar() * 3.2) * lento, h - 0.5)
    const avance = abierta ? [0, 1, 1, 2, 2, 2][i] : 3
    const f: Bitacora = {
      id: `demo-${i}`, item: 0, estado: 'ASIGNADO', creado_por: 'demo', mantenimiento: preventivo ? 'PREVENTIVO' : 'CORRECTIVO',
      inc: preventivo ? null : String(9000000 + i), crq: null, zona_id: `zona:${zona}`, coordinador_id: b.coordinador_id, servicio_id: b.servicio_id,
      brigada_id: b.id, tecnico1_id: b.tecnico1_id, tecnico2_id: b.tecnico2_id, unidad_movil_id: b.unidad_movil_id,
      estacion_id: `estacion:SITE ${zona}`, tipo_estacion_id: `tipo_estacion:${elegir(['MOVIL', 'NODO', 'HUB'])}`,
      tipo_trabajo_id: `tipo_trabajo:${preventivo ? 'PATRULLAJE DE RED DORSAL' : tipo}`,
      trabajo: preventivo ? `PATRULLAJE DE LA RED DORSAL, TRAMO ${zona}` : texto(zona),
      hora_asignada: iso(0), hora_desplazamiento: avance >= 1 ? iso(abierta ? h * 0.2 : sale) : null,
      hora_llegada: avance >= 2 ? iso(abierta ? h * 0.6 : llega) : null, hora_fin: avance >= 3 ? iso(fin) : null,
      hora_base: null, base_no_aplica: avance >= 3, causa_id: avance >= 3 ? `causa:${preventivo ? 'RECORRIDO PROGRAMADO' : sesgado(CAUSAS)}` : null,
      observaciones: null, oym_id: 'oym:OYM DE TURNO',
      detalle: avance >= 3 ? (preventivo ? 'Se realiza el recorrido programado del tramo. No se encuentran observaciones.'
        : 'Se llega al sitio y se ubica el punto de corte. Se realiza el empalme y se miden niveles.\nEl servicio queda operativo tras 20 minutos de monitoreo.') : null,
    }
    f.estado = estado(f)
    return f
  }).map((f, i, t) => ({ ...f, item: t.length - i }))
}

const perfiles: (Perfil & { creado_en: string })[] = [
  { id: 'demo', email: 'admin@ejemplo.com', nombre: 'Usuario demostración', rol: 'admin', activo: true, tecnico_id: null, creado_en: '1' },
  { id: 'd2', email: 'coordinacion@ejemplo.com', nombre: 'Rosa Castillo', rol: 'coordinador', activo: true, tecnico_id: null, creado_en: '2' },
  { id: 'd3', email: 'tecnico@ejemplo.com', nombre: 'Marco Salazar', rol: 'tecnico', activo: true, tecnico_id: 'tecnico:MARCO SALAZAR', creado_en: '3' },
  { id: 'd4', email: 'nuevo@ejemplo.com', nombre: 'Elmer Ruiz', rol: 'tecnico', activo: false, tecnico_id: null, creado_en: '4' },
]

type Fila = Record<string, any>
const db: Record<string, Fila[]> = { catalogo, brigadas, perfiles, bitacoras: generar() }

/** Subconjunto de la API de supabase-js que usa la plataforma. */
function from(tabla: string) {
  const filtros: ((f: Fila) => boolean)[] = [], ordenes: [string, number][] = []
  let desde = 0, hasta = Infinity, una = false, operacion: null | (() => Fila[]) = null
  const cumple = (f: Fila) => filtros.every((x) => x(f))
  const con = (x: (f: Fila) => boolean) => { filtros.push(x); return q }
  const q: any = {
    select: () => q,
    eq: (c: string, v: unknown) => con((f) => f[c] === v), neq: (c: string, v: unknown) => con((f) => f[c] !== v),
    gte: (c: string, v: string) => con((f) => f[c] >= v), lt: (c: string, v: string) => con((f) => f[c] < v),
    order: (c: string, o?: { ascending: boolean }) => { ordenes.push([c, o?.ascending === false ? -1 : 1]); return q },
    limit: (n: number) => { hasta = n; return q }, range: (a: number, b: number) => { desde = a; hasta = b + 1; return q },
    single: () => { una = true; return q }, maybeSingle: () => { una = true; return q },
    insert: (v: Fila) => {
      operacion = () => {
        const f: Fila = { activo: true, codigo: null, creado_por: 'demo', ...v, id: crypto.randomUUID() }
        if (tabla === 'bitacoras') { f.item = Math.max(0, ...db.bitacoras.map((x) => x.item)) + 1; f.estado = estado(f) }
        db[tabla] = [...db[tabla], f]
        return [f]
      }
      return q
    },
    update: (v: Fila) => {
      operacion = () => {
        const nuevas: Fila[] = []
        db[tabla] = db[tabla].map((f) => {
          if (!cumple(f)) return f
          const n: Fila = { ...f, ...v }
          if (tabla === 'bitacoras') n.estado = estado(n)
          nuevas.push(n)
          return n
        })
        return nuevas
      }
      return q
    },
    delete: () => { operacion = () => { db[tabla] = db[tabla].filter((f) => !cumple(f)); return [] }; return q },
    then: (ok: (r: unknown) => unknown, mal: (e: unknown) => unknown) => Promise.resolve().then(() => {
      const filas = operacion ? operacion() : db[tabla].filter(cumple).sort((a, b) => {
        for (const [c, s] of ordenes) if (a[c] !== b[c]) return a[c] < b[c] ? -s : s
        return 0
      }).slice(desde, hasta)
      return { data: una ? filas[0] ?? null : filas, error: null }
    }).then(ok, mal),
  }
  return q
}

export const demo = {
  from,
  auth: {
    getSession: async () => ({ data: { session: { user: { id: 'demo' } } } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => { location.href = location.pathname },
  },
}
