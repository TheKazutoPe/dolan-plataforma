import { PERU, VECINOS } from './contorno'
import type { Bitacora, Opcion } from './tipos'

type Lado = 'i' | 'd' | 'b'
/** Ubicación de las zonas iniciales. Otras se indican en Configuración > Zonas (latitud, longitud). */
const CONOCIDAS: Record<string, [number, number, Lado]> = {
  'CHOTA': [-6.56, -78.65, 'd'], 'CUTERVO': [-6.37, -78.82, 'i'], 'MORROPON': [-5.19, -79.97, 'b'], 'PACASMAYO': [-7.4, -79.57, 'i'],
  'LAS LOMAS': [-4.65, -80.24, 'i'], 'AYABACA': [-4.64, -79.72, 'd'], 'CHOCOPE': [-7.79, -79.22, 'i'], 'HUANCABAMBA': [-5.24, -79.45, 'd'],
  'PIURA': [-5.19, -80.63, 'i'], 'TAMBO GRANDE': [-4.93, -80.34, 'i'], 'NORTE CHICO': [-11.1, -77.61, 'i'],
}
export function ubicar(z: Opcion): [number, number, Lado] | null {
  const m = z.codigo?.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/)
  return m ? [+m[1], +m[2], 'd'] : CONOCIDAS[z.nombre.toUpperCase()] ?? null
}

export default function Mapa({ filas, abiertas, zonas, elegir }: { filas: Bitacora[]; abiertas: Bitacora[]; zonas: Opcion[]; elegir: (id: string) => void }) {
  const cuenta = zonas.map((z) => ({ z, u: ubicar(z), n: filas.filter((b) => b.zona_id === z.id).length, a: abiertas.filter((b) => b.zona_id === z.id).length }))
    .filter((x) => x.z.activo || x.n || x.a)
  const dentro = (u: [number, number, Lado] | null): u is [number, number, Lado] => !!u && u[0] <= -3.9 && u[0] >= -11.7 && u[1] >= -81.9 && u[1] <= -76.6
  const max = Math.max(...cuenta.map((x) => x.n), 1)
  const fuera = cuenta.filter((x) => !dentro(x.u) && (x.n || x.a))
  return (
    <section className="mapa" aria-label="Mapa de la operación">
      <div className="titulo"><h2>Operación por zona</h2></div>
      <div className="leyenda"><span><i className="punto" />Bitácoras del periodo</span><span><i className="punto abierto" />Con trabajo en curso</span></div>
      <svg viewBox="0 0 530 780" role="group" aria-label="Zonas">
        <path className="vecinos" d={VECINOS} /><path className="peru" d={PERU} />
        {cuenta.map(({ z, u, n, a }) => {
          if (!dentro(u)) return null
          const x = (u[1] + 81.9) * 100, y = (-3.9 - u[0]) * 100, r = n ? 5 + 12 * Math.sqrt(n / max) : 3
          const t = u[2] === 'b' ? { x: 0, y: r + 15, textAnchor: 'middle' as const } : u[2] === 'i' ? { x: -r - 7, y: 5, textAnchor: 'end' as const } : { x: r + 7, y: 5 }
          const detalle = `${z.nombre}: ${n} bitácoras en el periodo, ${a} en curso`
          return (
            <g key={z.id} transform={`translate(${x} ${y})`} className={a ? 'zona abierta' : 'zona'} tabIndex={0} role="button" aria-label={detalle}
              onClick={() => elegir(z.id)} onKeyDown={(e) => { if (e.key === 'Enter') elegir(z.id) }}>
              <title>{detalle}</title>
              {a > 0 && <circle className="aro" r={r + 4} />}
              <circle r={r} /><text {...t}>{z.nombre}{n > 0 && <tspan dx="5">{n}</tspan>}</text>
            </g>)
        })}
      </svg>
      {fuera.length > 0 && <p>Sin ubicación en este mapa: {fuera.map((x) => `${x.z.nombre} (${x.n})`).join(', ')}.</p>}
    </section>
  )
}
