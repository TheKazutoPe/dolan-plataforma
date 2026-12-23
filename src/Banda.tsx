import type { ReactNode } from 'react'

/** Cabecera de cada pantalla, con las ondas del logo. */
export default function Banda({ titulo, nota, acciones, children }: { titulo: string; nota?: string; acciones?: ReactNode; children?: ReactNode }) {
  return (
    <div className="banda">
      <svg className="ondas" viewBox="0 0 100 100" aria-hidden="true">{[20, 34, 48, 62, 76, 90].map((r) => <circle key={r} cx="100" cy="50" r={r} />)}</svg>
      <div className="titulo"><div><h1>{titulo}</h1>{nota && <p>{nota}</p>}</div>{acciones}</div>
      {children}
    </div>
  )
}

const PASOS = ['ASIGNADO', 'EN CAMINO', 'EN SITIO', 'FINALIZADO']
/** Recorrido del trabajo: cuatro rombos unidos por un tramo de red. */
export function Avance({ estado }: { estado: string }) {
  const n = PASOS.indexOf(estado)
  return (
    <span className="avance" data-estado={estado}>
      <svg viewBox="0 0 76 14" width="76" height="14" aria-hidden="true">
        <path className="via" d="M7 7H69" /><path className="hecho" d={`M7 7H${7 + n * 20.67}`} />
        {PASOS.map((p, i) => <rect key={p} className={i <= n ? 'hecho' : ''} x="-3.6" y="-3.6" width="7.2" height="7.2" transform={`translate(${7 + i * 20.67} 7) rotate(45)`} />)}
      </svg>
      {estado[0] + estado.slice(1).toLowerCase()}
    </span>
  )
}
