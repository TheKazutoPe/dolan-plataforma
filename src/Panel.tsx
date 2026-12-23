import { useMemo, useState } from 'react'
import type { Rango } from './datos'
import { ESTADOS, type Bitacora, type Listas } from './tipos'
import { aLocal, duracion, minutos, nombres, textoMinutos } from './util'
import Banda, { Avance } from './Banda'
import Mapa from './Mapa'
import Periodo from './Periodo'

interface Props {
  filas: Bitacora[] | undefined; previas: Bitacora[]; abiertas: Bitacora[]; listas: Listas
  rango: Rango; cambiarRango: (r: Rango) => void; abrir: (b: Bitacora | null) => void
  verTablero: () => void; verZona: (id: string) => void
}

const promedio = (v: (number | null)[]) => {
  const n = v.filter((x): x is number => x !== null)
  return n.length ? { valor: n.reduce((a, b) => a + b, 0) / n.length, n: n.length } : null
}
const respuesta = (b: Bitacora) => minutos(b.hora_asignada, b.hora_llegada)
const solucion = (b: Bitacora) => minutos(b.hora_asignada, b.hora_fin)

const correctivas = (bs: Bitacora[]) => bs.filter((b) => b.mantenimiento === 'CORRECTIVO')
/** Diferencia con el periodo anterior, en palabras. */
function comparar(hoy: number | undefined, antes: number | undefined, mas: string, menos: string) {
  if (!hoy || !antes) return 'Sin periodo anterior para comparar'
  const p = Math.round((hoy / antes - 1) * 100)
  return p === 0 ? 'Igual que el periodo anterior' : `${Math.abs(p)} % ${p > 0 ? mas : menos} que el periodo anterior`
}

export default function Panel({ filas, previas, abiertas, listas, rango, cambiarRango, abrir, verTablero, verZona }: Props) {
  const corr = correctivas(filas ?? []), corrAntes = correctivas(previas)
  const resp = promedio(corr.map(respuesta)), sol = promedio(corr.map(solucion))
  const cifra = (titulo: string, valor: string, nota: string) => <div><span>{titulo}</span><strong>{valor}</strong><small>{nota}</small></div>
  return (
    <>
      <Banda titulo="Operación de campo" nota={new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        acciones={<div className="periodo"><Periodo rango={rango} cambiar={cambiarRango} /></div>}>
        <div className="cifras">
          {cifra('En curso ahora', String(abiertas.length), ESTADOS.slice(0, 3).map((e) => `${abiertas.filter((b) => b.estado === e).length} ${e.toLowerCase()}`).join(', '))}
          {cifra('Bitácoras del periodo', String(filas?.length ?? 0), comparar(filas?.length, previas.length, 'más', 'menos'))}
          {cifra('Respuesta promedio', resp ? textoMinutos(resp.valor) : '—', comparar(resp?.valor, promedio(corrAntes.map(respuesta))?.valor, 'más lento', 'más rápido'))}
          {cifra('Solución promedio', sol ? textoMinutos(sol.valor) : '—', comparar(sol?.valor, promedio(corrAntes.map(solucion))?.valor, 'más lento', 'más rápido'))}
        </div>
      </Banda>
      <div className="cuerpo">{filas ? <Contenido {...{ filas, abiertas, listas, rango, abrir, verTablero, verZona }} /> : <p>Cargando…</p>}</div>
    </>
  )
}

function Contenido({ filas, abiertas, listas, rango, abrir, verTablero, verZona }: Omit<Props, 'filas' | 'previas' | 'cambiarRango'> & { filas: Bitacora[] }) {
  const conNombre = useMemo(() => filas.map((b) => ({ b, n: nombres(b, listas) })), [filas, listas])
  const brigadas = listas.brigadas.map((x) => {
    const suyas = filas.filter((b) => b.brigada_id === x.id), corr = correctivas(suyas)
    return { id: x.id, nombre: x.nombre, total: suyas.length, curso: abiertas.filter((b) => b.brigada_id === x.id).length,
      resp: promedio(corr.map(respuesta)), sol: promedio(corr.map(solucion)) }
  }).filter((x) => x.total || x.curso).sort((a, b) => b.total - a.total)
  const mayor = Math.max(...brigadas.map((x) => x.total), 1)
  const vacio = !filas.length && !abiertas.length

  return (<>
    <div className="panel">
      <Mapa filas={filas} abiertas={abiertas} zonas={listas.opciones.filter((o) => o.tipo === 'zona')} elegir={verZona} />
      {vacio ? (
        <section className="bloque inicio">
          <h2>Aún no hay trabajos en este periodo</h2>
          <p>Al registrar bitácoras verás aquí el avance de cada brigada, los tiempos de atención y las causas más frecuentes.</p>
          <div className="fila"><button className="primario" onClick={() => abrir(null)}>Registrar una bitácora</button><a className="boton" href="?demo">Ver con datos ficticios</a></div>
        </section>
      ) : <>
        <section className="bloque ancha"><PorFecha filas={filas} rango={rango} /></section>
        <section className="bloque ancha">
          <div className="titulo"><h2>En curso</h2>{abiertas.length > 0 && <button className="enlace" onClick={verTablero}>Ver tablero</button>}</div>
          {!abiertas.length ? <p className="nota">No hay trabajos abiertos.</p> : (
            <ul className="curso">{abiertas.slice(0, 5).map((b) => {
              const n = nombres(b, listas)
              return <li key={b.id}><button onClick={() => abrir(b)}>
                <Avance estado={b.estado} />
                <span><b>{b.trabajo}</b><small>{n.brigada}{n.tecnicos && ` (${n.tecnicos})`}</small></span>
                <span className="hace">hace {duracion(b.hora_asignada, new Date().toISOString()) || '0 min'}</span>
              </button></li>
            })}</ul>)}
        </section>
      </>}
    </div>
    {!vacio && <div className="tercios">
        <section className="bloque"><Barras titulo="Causas más frecuentes" valores={conNombre.map((x) => x.n.causa)} vacio="Aún no hay causas registradas en este periodo." /></section>
        <section className="bloque"><Barras titulo="Tipos de trabajo" valores={conNombre.map((x) => x.n.tipoTrabajo)} vacio="Aún no hay tipos de trabajo registrados en este periodo." /></section>
        <section className="bloque">
          <h2>Brigadas</h2>
          <div className="tabla lisa"><table className="numeros">
            <thead><tr><th>Brigada</th><th>Bitácoras</th><th>En curso</th><th>Respuesta</th><th>Solución</th></tr></thead>
            <tbody>{brigadas.map((x) => <tr key={x.id}><td>{x.nombre}<i className="medida" style={{ width: `${(x.total / mayor) * 100}%` }} /></td><td>{x.total}</td><td>{x.curso}</td>
              <td>{x.resp ? textoMinutos(x.resp.valor) : '—'}</td><td>{x.sol ? textoMinutos(x.sol.valor) : '—'}</td></tr>)}</tbody>
          </table></div>
          <p className="nota">Tiempos promedio desde la asignación, solo de correctivas.</p>
        </section>
    </div>}
  </>)
}

const MAX_BARRAS = 7
function Barras({ titulo, valores, vacio }: { titulo: string; valores: string[]; vacio: string }) {
  const cuenta = new Map<string, number>()
  for (const v of valores) if (v) cuenta.set(v, (cuenta.get(v) ?? 0) + 1)
  const orden = [...cuenta].sort((a, b) => b[1] - a[1])
  const total = orden.reduce((s, x) => s + x[1], 0), sin = valores.length - total
  const filas = orden.length > MAX_BARRAS
    ? [...orden.slice(0, MAX_BARRAS - 1), [`Otras (${orden.length - MAX_BARRAS + 1})`, orden.slice(MAX_BARRAS - 1).reduce((s, x) => s + x[1], 0)] as [string, number]]
    : orden
  const max = Math.max(...filas.map((x) => x[1]), 1)
  return (
    <>
      <h2>{titulo}</h2>
      {!filas.length ? <p className="nota">{vacio}</p> : <ul className="barras">{filas.map(([k, v]) => (
        <li key={k} title={`${k}: ${v} (${Math.round((v / total) * 100)} %)`}>
          <span>{k}</span><div><i style={{ width: `calc((100% - 36px) * ${v / max})` }} /><b>{v}</b></div>
        </li>))}</ul>}
      {filas.length > 0 && sin > 0 && <p className="nota">{sin} sin este dato.</p>}
    </>
  )
}

const SERIES = [['PREVENTIVO', 'Preventivo'], ['CORRECTIVO', 'Correctivo']] as const
type Grupo = { clave: string; corta: string; larga: string; PREVENTIVO: number; CORRECTIVO: number }

/** Agrupa por día, semana (desde el lunes) o mes según el largo del periodo. */
function agrupar(filas: Bitacora[], { desde, hasta }: Rango) {
  const ini = new Date(`${desde}T12:00`), fin = new Date(`${hasta}T12:00`)
  const dias = Math.round((+fin - +ini) / 864e5) + 1
  const modo = dias <= 31 ? 'día' : dias <= 182 ? 'semana' : 'mes'
  const inicio = (d: Date) => {
    const x = new Date(d)
    if (modo === 'semana') x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
    if (modo === 'mes') x.setDate(1)
    return x
  }
  const clave = (d: Date) => aLocal(inicio(d).toISOString()).slice(0, 10)
  const grupos = new Map<string, Grupo>()
  for (const d = new Date(ini); d <= fin; d.setDate(d.getDate() + 1)) {
    const k = clave(d)
    if (grupos.has(k)) continue
    const x = inicio(d), f = (o: Intl.DateTimeFormatOptions) => x.toLocaleDateString('es-PE', o)
    grupos.set(k, { clave: k, PREVENTIVO: 0, CORRECTIVO: 0,
      corta: modo === 'mes' ? f({ month: 'short' }) : modo === 'semana' ? f({ day: 'numeric', month: 'numeric' }) : f({ day: 'numeric' }),
      larga: modo === 'mes' ? f({ month: 'long', year: 'numeric' }) : (modo === 'semana' ? 'Semana del ' : '') + f({ day: 'numeric', month: 'long' }) })
  }
  for (const b of filas) { const g = grupos.get(clave(new Date(b.hora_asignada!))); if (g) g[b.mantenimiento]++ }
  return { modo, grupos: [...grupos.values()] }
}

function PorFecha({ filas, rango }: { filas: Bitacora[]; rango: Rango }) {
  const { modo, grupos } = useMemo(() => agrupar(filas, rango), [filas, rango])
  const [activo, setActivo] = useState<number | null>(null)
  const max = Math.max(...grupos.map((g) => g.PREVENTIVO + g.CORRECTIVO), 1)
  const paso = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].find((p) => max / p <= 4) ?? 5000
  const tope = Math.ceil(max / paso) * paso
  const marcas = Array.from({ length: tope / paso + 1 }, (_, i) => i * paso)
  const salto = Math.ceil(grupos.length / 10)
  const g = activo === null ? undefined : grupos[activo]
  return (
    <>
      <div className="titulo"><h2>Bitácoras por {modo}</h2>
        <div className="leyenda">{SERIES.map(([k, t]) => <span key={k}><i data-serie={k} />{t}</span>)}</div></div>
      {!filas.length ? <p className="nota">Sin bitácoras en este periodo.</p> : <>
        <div className="grafico" onMouseLeave={() => setActivo(null)}>
          {marcas.map((m) => <span key={m} className="marca" style={{ bottom: `${(m / tope) * 100}%` }}>{m}</span>)}
          <div className="columnas">{grupos.map((x, i) => (
            <div key={x.clave} className="columna" tabIndex={0} role="img"
              aria-label={`${x.larga}: ${x.PREVENTIVO} preventivas, ${x.CORRECTIVO} correctivas`}
              onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)} onBlur={() => setActivo(null)}>
              {x.CORRECTIVO > 0 && <i data-serie="CORRECTIVO" style={{ height: `${(x.CORRECTIVO / tope) * 100}%` }} />}
              {x.PREVENTIVO > 0 && <i data-serie="PREVENTIVO" style={{ height: `${(x.PREVENTIVO / tope) * 100}%` }} />}
              {i % salto === 0 && <span>{x.corta}</span>}
            </div>))}
          </div>
          {g && <div className="detalle-grafico" style={{ left: `clamp(80px, ${((activo! + 0.5) / grupos.length) * 100}%, calc(100% - 80px))` }}>
            <b>{g.larga}</b>{SERIES.map(([k, t]) => <span key={k}><i data-serie={k} />{t}: {g[k]}</span>)}</div>}
        </div>
        <details><summary>Ver datos en tabla</summary><div className="tabla lisa"><table className="numeros">
          <thead><tr><th>Fecha</th><th>Preventivo</th><th>Correctivo</th></tr></thead>
          <tbody>{grupos.map((x) => <tr key={x.clave}><td>{x.larga}</td><td>{x.PREVENTIVO}</td><td>{x.CORRECTIVO}</td></tr>)}</tbody>
        </table></div></details>
      </>}
    </>
  )
}
