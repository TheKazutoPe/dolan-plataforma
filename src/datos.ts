import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import type { Bitacora } from './tipos'
import { aLocal } from './util'

const MOVIL = matchMedia('(max-width: 760px)')
/** Mismo corte que la hoja de estilos. */
export const useMovil = () => useSyncExternalStore(
  (avisar) => { MOVIL.addEventListener('change', avisar); return () => MOVIL.removeEventListener('change', avisar) },
  () => MOVIL.matches)

export interface Rango { desde: string; hasta: string }

const dia = (d: Date) => aLocal(d.toISOString()).slice(0, 10)
const sumar = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d }

/** Periodos rápidos; las fechas son días locales (AAAA-MM-DD). */
export const PERIODOS: Record<string, () => Rango> = {
  'Hoy': () => ({ desde: dia(new Date()), hasta: dia(new Date()) }),
  'Últimos 7 días': () => ({ desde: dia(sumar(-6)), hasta: dia(new Date()) }),
  'Este mes': () => ({ desde: dia(new Date()).slice(0, 8) + '01', hasta: dia(new Date()) }),
  'Mes anterior': () => {
    const h = new Date()
    return { desde: dia(new Date(h.getFullYear(), h.getMonth() - 1, 1)), hasta: dia(new Date(h.getFullYear(), h.getMonth(), 0)) }
  },
  'Este año': () => ({ desde: `${new Date().getFullYear()}-01-01`, hasta: dia(new Date()) }),
}

/** Periodo inmediatamente anterior, con la misma cantidad de días. */
export function anterior({ desde, hasta }: Rango): Rango {
  const a = new Date(`${desde}T12:00`), dias = Math.round((+new Date(`${hasta}T12:00`) - +a) / 864e5) + 1
  const fin = new Date(a); fin.setDate(fin.getDate() - 1)
  a.setDate(a.getDate() - dias)
  return { desde: dia(a), hasta: dia(fin) }
}

const PAGINA = 1000
const CADA_MINUTO = 60_000

async function delPeriodo({ desde, hasta }: Rango): Promise<Bitacora[]> {
  const fin = new Date(`${hasta}T00:00`); fin.setDate(fin.getDate() + 1)
  const todas: Bitacora[] = []
  for (let i = 0; ; i += PAGINA) {
    const { data, error } = await supabase.from('bitacoras').select('*')
      .gte('hora_asignada', new Date(`${desde}T00:00`).toISOString()).lt('hora_asignada', fin.toISOString())
      .order('hora_asignada', { ascending: false }).order('item', { ascending: false }).range(i, i + PAGINA - 1)
    if (error) throw new Error(error.message)
    todas.push(...data)
    if (data.length < PAGINA) return todas
  }
}

/** `filas`: las del periodo. `abiertas`: todas las no finalizadas, sean de la fecha que sean. */
export function useBitacoras(rango: Rango) {
  const [filas, setFilas] = useState<Bitacora[]>()
  const [previas, setPrevias] = useState<Bitacora[]>([])
  const [abiertas, setAbiertas] = useState<Bitacora[]>([])
  const [error, setError] = useState('')
  const turno = useRef(0)

  const recargar = useCallback(async () => {
    if (!rango.desde || !rango.hasta) return
    const mio = ++turno.current
    try {
      const [periodo, antes, curso] = await Promise.all([
        delPeriodo(rango), delPeriodo(anterior(rango)),
        supabase.from('bitacoras').select('*').neq('estado', 'FINALIZADO').order('hora_asignada').limit(PAGINA),
      ])
      if (curso.error) throw new Error(curso.error.message)
      if (mio !== turno.current) return
      setFilas(periodo); setPrevias(antes); setAbiertas(curso.data); setError('')
    } catch (e) {
      if (mio === turno.current) setError(`No se pudieron cargar las bitácoras: ${(e as Error).message}`)
    }
  }, [rango])

  useEffect(() => {
    recargar()
    const siVisible = () => { if (document.visibilityState === 'visible') recargar() }
    const reloj = setInterval(siVisible, CADA_MINUTO)
    document.addEventListener('visibilitychange', siVisible)
    return () => { turno.current++; clearInterval(reloj); document.removeEventListener('visibilitychange', siVisible) }
  }, [recargar])

  return { filas, previas, abiertas, error, recargar }
}
