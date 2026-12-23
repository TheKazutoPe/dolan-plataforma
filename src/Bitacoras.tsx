import { useMemo, useState } from 'react'
import { useMovil, type Rango } from './datos'
import { ESTADOS, type Bitacora, type Listas, type Perfil } from './tipos'
import { duracion, fecha, hora, nombres, textoEstado } from './util'
import Banda, { Avance } from './Banda'
import Periodo from './Periodo'
import Tablero, { Tarjetas } from './Tablero'

interface Props {
  perfil: Perfil; listas: Listas; filas: Bitacora[] | undefined; abiertas: Bitacora[]
  rango: Rango; cambiarRango: (r: Rango) => void
  modo: 'lista' | 'tablero'; cambiarModo: (m: 'lista' | 'tablero') => void
  zona: string; cambiarZona: (z: string) => void
  recargar: () => Promise<void>; abrir: (b: Bitacora | null) => void
}
const BLOQUE = 100

export default function Bitacoras({ perfil, listas, filas, abiertas, rango, cambiarRango, modo, cambiarModo, recargar, abrir, zona, cambiarZona: setZona }: Props) {
  const [estado, setEstado] = useState('')
  const [brigada, setBrigada] = useState('')
  const [mantenimiento, setMantenimiento] = useState('')
  const [buscar, setBuscar] = useState('')
  const [limite, setLimite] = useState(BLOQUE)
  const [error, setError] = useState('')

  const filtrar = useMemo(() => {
    const q = buscar.toLowerCase().trim()
    return (bs: Bitacora[]) => bs.map((b) => ({ b, n: nombres(b, listas) })).filter(({ b, n }) =>
      (!zona || b.zona_id === zona) && (!brigada || b.brigada_id === brigada) && (!mantenimiento || b.mantenimiento === mantenimiento) &&
      (!q || [b.item, b.inc, b.crq, b.trabajo, b.observaciones, ...Object.values(n)].join(' ').toLowerCase().includes(q)))
  }, [listas, zona, brigada, mantenimiento, buscar])
  const enFiltro = useMemo(() => filtrar(filas ?? []), [filtrar, filas])
  const enTablero = useMemo(() => [...filtrar(abiertas), ...enFiltro.filter(({ b }) => b.estado === 'FINALIZADO')], [filtrar, abiertas, enFiltro])
  const movil = useMovil()
  // En el celular la lista incluye los trabajos abiertos de cualquier fecha: son los pendientes del técnico.
  const base = movil ? enTablero : enFiltro
  const visibles = base.filter(({ b }) => !estado || b.estado === estado)
  const hayFiltros = zona || brigada || mantenimiento || buscar || estado

  async function exportar() {
    setError('')
    try { await (await import('./excel')).exportarExcel(visibles, `Bitacoras_${rango.desde}_a_${rango.hasta}.xlsx`) }
    catch (e) { setError(`No se pudo generar el Excel: ${(e as Error).message}`) }
  }

  const puestos = [zona, brigada, mantenimiento].filter(Boolean).length
  const filtros = <>
        <Periodo rango={rango} cambiar={cambiarRango} />
        <label>Zona<select value={zona} onChange={(e) => setZona(e.target.value)}><option value="">Todas</option>
          {listas.opciones.filter((o) => o.tipo === 'zona').map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}</select></label>
        <label>Brigada<select value={brigada} onChange={(e) => setBrigada(e.target.value)}><option value="">Todas</option>
          {listas.brigadas.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select></label>
        <label>Mantenimiento<select value={mantenimiento} onChange={(e) => setMantenimiento(e.target.value)}><option value="">Todos</option>
          <option value="CORRECTIVO">Correctivo</option><option value="PREVENTIVO">Preventivo</option></select></label>
  </>
  const buscador = <label>Buscar<input type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="INC, trabajo, técnico…" /></label>

  return (
    <>
      <Banda titulo="Bitácoras" nota="Registro y seguimiento de los trabajos de campo" acciones={!movil && <>
        <div className="pestanas" role="group" aria-label="Vista">
          <button aria-pressed={modo === 'lista'} onClick={() => cambiarModo('lista')}>Lista</button>
          <button aria-pressed={modo === 'tablero'} onClick={() => cambiarModo('tablero')}>Tablero</button>
        </div>
        {modo === 'lista' && <button onClick={exportar} disabled={!visibles.length}>Exportar a Excel</button>}
        <button className="primario" onClick={() => abrir(null)}>Nueva bitácora</button></>}>
        {(movil || modo === 'lista') && <div className="conteos" role="group" aria-label="Estado">
          {['', ...ESTADOS].map((e) => <button key={e} aria-pressed={estado === e} onClick={() => setEstado(e)}>
            <b>{base.filter(({ b }) => !e || b.estado === e).length}</b>{e ? textoEstado(e) : 'Todas'}</button>)}
        </div>}
      </Banda>
      <div className="cuerpo">

      {movil ? <>
        {buscador}
        <details className="plegable"><summary>Filtros y exportar{puestos > 0 && ` (${puestos})`}</summary>
          <div className="rejilla filtros">{filtros}</div>
          <button onClick={exportar} disabled={!visibles.length}>Exportar a Excel</button>
        </details>
      </> : <div className="rejilla filtros">{filtros}{buscador}</div>}

      {error && <p className="error" role="alert">{error}</p>}
      {!filas ? <p>Cargando…</p> : modo === 'tablero' && !movil ? <>
        <p className="nota">Los trabajos abiertos se muestran sin importar su fecha. El periodo solo filtra los finalizados.</p>
        <Tablero filas={enTablero} perfil={perfil} abrir={abrir} recargar={recargar} />
      </> : <>
        {hayFiltros && <div><button className="enlace" onClick={() => { setZona(''); setBrigada(''); setMantenimiento(''); setBuscar(''); setEstado('') }}>Quitar filtros</button></div>}
        {!visibles.length ? <div className="vacio">
          <p>{hayFiltros ? 'Ninguna bitácora coincide con los filtros.' : 'No hay bitácoras en este periodo.'}</p>
          {!hayFiltros && <button className="primario" onClick={() => abrir(null)}>Registrar una bitácora</button>}
        </div> : movil ? <Tarjetas filas={visibles.slice(0, limite)} perfil={perfil} abrir={abrir} recargar={recargar} /> : (
          <div className="tabla"><table className="lista">
            <thead><tr><th>N.°</th><th>Fecha</th><th>Estado</th><th>Trabajo</th><th>Zona / estación</th><th>Brigada</th>
              <th>Asignada</th><th>Llegada</th><th>Fin</th><th>Total</th><th>Causa</th></tr></thead>
            <tbody>{visibles.slice(0, limite).map(({ b, n }) => (
              <tr key={b.id} onClick={() => abrir(b)}>
                <td><button className="enlace" aria-label={`Abrir bitácora ${b.item}`}>{b.item}</button></td>
                <td>{fecha(b.hora_asignada)}</td>
                <td><Avance estado={b.estado} /></td>
                <td className="ancho">{b.trabajo}<small>{b.mantenimiento}{b.inc && `, INC ${b.inc}`}</small></td>
                <td>{n.zona}<small>{n.estacion}</small></td>
                <td>{n.brigada}<small>{n.tecnicos}</small></td>
                <td>{hora(b.hora_asignada)}</td><td>{hora(b.hora_llegada)}</td><td>{hora(b.hora_fin)}</td>
                <td>{duracion(b.hora_asignada, b.hora_fin)}</td>
                <td>{n.causa}</td>
              </tr>))}
            </tbody>
          </table></div>
        )}
        {visibles.length > limite && <button onClick={() => setLimite(limite + BLOQUE)}>Mostrar más ({visibles.length - limite} restantes)</button>}
      </>}
      </div>
    </>
  )
}
