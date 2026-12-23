import { PERIODOS, type Rango } from './datos'

export default function Periodo({ rango, cambiar }: { rango: Rango; cambiar: (r: Rango) => void }) {
  const actual = Object.keys(PERIODOS).find((k) => {
    const r = PERIODOS[k](); return r.desde === rango.desde && r.hasta === rango.hasta
  })
  return (
    <>
      <label>Periodo<select value={actual ?? ''} onChange={(e) => cambiar(PERIODOS[e.target.value]())}>
        {!actual && <option value="" disabled>Personalizado</option>}
        {Object.keys(PERIODOS).map((k) => <option key={k}>{k}</option>)}</select></label>
      <label>Desde<input type="date" value={rango.desde} max={rango.hasta} onChange={(e) => e.target.value && cambiar({ ...rango, desde: e.target.value })} /></label>
      <label>Hasta<input type="date" value={rango.hasta} min={rango.desde} onChange={(e) => e.target.value && cambiar({ ...rango, hasta: e.target.value })} /></label>
    </>
  )
}
