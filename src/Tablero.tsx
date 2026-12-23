import { useState } from 'react'
import { Avance } from './Banda'
import { supabase } from './supabase'
import { ESTADOS, type Bitacora, type Perfil } from './tipos'
import { ahora, duracion, fecha, hora, puedeEditar, textoEstado, type nombres } from './util'

const SIGUIENTE = {
  'ASIGNADO': ['hora_desplazamiento', 'Marcar salida'],
  'EN CAMINO': ['hora_llegada', 'Marcar llegada'],
  'EN SITIO': ['hora_fin', 'Finalizar'],
} as const

export interface FilaVista { b: Bitacora; n: ReturnType<typeof nombres> }
interface Props { filas: FilaVista[]; perfil: Perfil; abrir: (b: Bitacora) => void; recargar: () => Promise<void> }

function useAvanzar(abrir: Props['abrir'], recargar: Props['recargar']) {
  const [ocupada, setOcupada] = useState('')
  const [error, setError] = useState('')

  async function avanzar(b: Bitacora) {
    if (b.estado === 'FINALIZADO') return
    const [campo] = SIGUIENTE[b.estado]
    setOcupada(b.id); setError('')
    // Solo si sigue en el mismo estado: evita pisar una hora que otra persona acaba de marcar.
    const { data, error } = await supabase.from('bitacoras').update({ [campo]: ahora() }).eq('id', b.id).eq('estado', b.estado).select().maybeSingle()
    if (error) setError(error.code === '23514'
      ? `La hora actual es anterior a la última registrada en la bitácora N.° ${b.item}. Ábrela y revisa los tiempos.`
      : `No se pudo actualizar: ${error.message}`)
    else if (!data) setError(`La bitácora N.° ${b.item} cambió mientras tanto. Ya se actualizó la pantalla.`)
    else if (campo === 'hora_fin') abrir(data)   // para completar causa y detalle
    await recargar()
    setOcupada('')
  }
  return { ocupada, error, avanzar }
}

function Tarjeta({ fila: { b, n }, perfil, abrir, ocupada, avanzar, conAvance }: {
  fila: FilaVista; perfil: Perfil; abrir: Props['abrir']; ocupada: string; avanzar: (b: Bitacora) => void; conAvance?: boolean
}) {
  return (
    <article>
      <button className="abrir" onClick={() => abrir(b)}>
        {conAvance && <Avance estado={b.estado} />}
        <small>N.° {b.item}, {fecha(b.hora_asignada)} {hora(b.hora_asignada)}</small>
        <b>{b.trabajo}</b>
        <small>{n.zona}{n.estacion && `, ${n.estacion}`}</small>
        <small>{n.brigada}{n.tecnicos && ` (${n.tecnicos})`}</small>
        <small>{b.estado === 'FINALIZADO' ? `Resuelto en ${duracion(b.hora_asignada, b.hora_fin)}` : `Abierta hace ${duracion(b.hora_asignada, new Date().toISOString()) || '0 min'}`}</small>
      </button>
      {b.estado !== 'FINALIZADO' && puedeEditar(b, perfil) &&
        <button className="ahora" disabled={ocupada === b.id} onClick={() => avanzar(b)}>{SIGUIENTE[b.estado][1]}</button>}
    </article>
  )
}

/** Lista para celular: una tarjeta por trabajo, con el siguiente paso a un toque. */
export function Tarjetas({ filas, perfil, abrir, recargar }: Props) {
  const { ocupada, error, avanzar } = useAvanzar(abrir, recargar)
  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="tarjetas">{filas.map((f) => <Tarjeta key={f.b.id} fila={f} conAvance {...{ perfil, abrir, ocupada, avanzar }} />)}</div>
    </>
  )
}

export default function Tablero({ filas, perfil, abrir, recargar }: Props) {
  const { ocupada, error, avanzar } = useAvanzar(abrir, recargar)
  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="tablero">{ESTADOS.map((e) => {
        const suyas = filas.filter(({ b }) => b.estado === e)
        return (
          <section key={e} aria-label={e}>
            <h2><span className="estado" data-estado={e}>{textoEstado(e)}</span> {suyas.length}</h2>
            {suyas.slice(0, 50).map((f) => <Tarjeta key={f.b.id} fila={f} {...{ perfil, abrir, ocupada, avanzar }} />)}
            {suyas.length > 50 && <p className="nota">Se muestran 50. Usa los filtros o la lista para ver el resto.</p>}
          </section>)
      })}</div>
    </>
  )
}
