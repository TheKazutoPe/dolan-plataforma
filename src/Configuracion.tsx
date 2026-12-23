import { useState, type FormEvent } from 'react'
import Banda from './Banda'
import { supabase } from './supabase'
import { ubicar } from './Mapa'
import { LISTAS, type Brigada, type Listas, type Opcion, type TipoLista } from './tipos'

interface Props { listas: Listas; recargar: () => Promise<void> }
const mayus = (v: FormDataEntryValue | null) => String(v ?? '').trim().toUpperCase()
const mensaje = (e: { code?: string; message: string }) =>
  e.code === '23505' ? 'Ya existe un elemento con ese nombre (puede estar desactivado).' : e.message

export default function Configuracion({ listas, recargar }: Props) {
  const [tab, setTab] = useState<TipoLista | 'brigadas'>('brigadas')
  return (
    <>
      <Banda titulo="Configuración" nota="Opciones que aparecen al registrar una bitácora" />
      <div className="cuerpo config">
      <div className="indice">
        {([['brigadas', 'Brigadas'], ...Object.entries(LISTAS)] as [typeof tab, string][]).map(([k, t]) =>
          <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{t}<small>{k === 'brigadas' ? listas.brigadas.length : listas.opciones.filter((o) => o.tipo === k).length}</small></button>)}
      </div>
      <div className="hoja">
      <h2>{tab === 'brigadas' ? 'Brigadas' : LISTAS[tab]}</h2>
      {tab === 'brigadas'
        ? <Brigadas listas={listas} recargar={recargar} />
        : <Lista key={tab} tipo={tab} listas={listas} recargar={recargar} />}
      <p className="nota">Lo que desactives deja de
        ofrecerse, pero se conserva en los registros anteriores.</p>
      </div>
      </div>
    </>
  )
}

function Lista({ tipo, listas, recargar }: Props & { tipo: TipoLista }) {
  const [editando, setEditando] = useState<Opcion | null>(null)
  const [error, setError] = useState('')
  const codigo = tipo === 'estacion' ? { t: 'ID site', ej: 'LI1279' } : tipo === 'zona' ? { t: 'Latitud, longitud (mapa)', ej: '-6.56, -78.65' } : null

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form)
    const fila = { nombre: mayus(f.get('nombre')), codigo: mayus(f.get('codigo')) || null }
    const { error } = editando
      ? await supabase.from('catalogo').update(fila).eq('id', editando.id)
      : await supabase.from('catalogo').insert({ ...fila, tipo })
    if (error) return setError(mensaje(error))
    setError(''); setEditando(null); form.reset(); await recargar()
  }
  async function alternar(o: Opcion) {
    const { error } = await supabase.from('catalogo').update({ activo: !o.activo }).eq('id', o.id)
    if (error) setError(mensaje(error)); else await recargar()
  }

  return (
    <>
      <form key={editando?.id ?? 'nuevo'} className="fila alta" onSubmit={guardar}>
        <label>{editando ? 'Editar nombre' : 'Agregar'}<input name="nombre" required pattern=".*\S.*" defaultValue={editando?.nombre} /></label>
        {codigo && <label>{codigo.t}<input name="codigo" placeholder={codigo.ej} pattern={tipo === 'zona' ? '\\s*-?\\d+(\\.\\d+)?\\s*,\\s*-?\\d+(\\.\\d+)?\\s*' : undefined} title={`Ejemplo: ${codigo.ej}`} defaultValue={editando?.codigo ?? ''} /></label>}
        <button className="primario">{editando ? 'Guardar' : 'Agregar'}</button>
        {editando && <button type="button" onClick={() => setEditando(null)}>Cancelar</button>}
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="tabla"><table className="renglones">
        <thead><tr><th>Nombre</th>{codigo && <th>{codigo.t}</th>}<th></th></tr></thead>
        <tbody>{listas.opciones.filter((o) => o.tipo === tipo).map((o) => (
          <tr key={o.id} className={o.activo ? '' : 'inactivo'}>
            <td>{o.nombre}</td>{codigo && <td>{o.codigo ?? (tipo === 'zona' && ubicar(o)?.slice(0, 2).join(', '))}</td>}
            <td className="acciones"><button onClick={() => setEditando(o)}>Editar</button>
              <button onClick={() => alternar(o)}>{o.activo ? 'Desactivar' : 'Activar'}</button></td>
          </tr>))}
        </tbody>
      </table></div>
    </>
  )
}

const CAMPOS = [
  ['coordinador_id', 'Coordinador', 'coordinador'], ['servicio_id', 'Servicio', 'servicio'],
  ['tecnico1_id', 'Técnico 1', 'tecnico'], ['tecnico2_id', 'Técnico 2', 'tecnico'],
  ['unidad_movil_id', 'Unidad móvil', 'unidad_movil'],
] as const

function Brigadas({ listas, recargar }: Props) {
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState('')

  async function cambiar(id: string, c: Partial<Brigada>) {
    const { error } = await supabase.from('brigadas').update(c).eq('id', id)
    setError(error ? mensaje(error) : ''); await recargar()
  }
  async function agregar(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase.from('brigadas').insert({ nombre: mayus(nombre) })
    if (error) return setError(mensaje(error))
    setError(''); setNombre(''); await recargar()
  }

  return (
    <>
      <p className="nota">Al elegir una brigada en la bitácora, estos datos se completan solos. Los cambios se guardan al momento.</p>
      <form className="fila alta" onSubmit={agregar}>
        <label>Agregar brigada<input value={nombre} onChange={(e) => setNombre(e.target.value)} required pattern=".*\S.*" /></label>
        <button className="primario">Agregar</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="tabla"><table className="apilada">
        <thead><tr><th>Brigada</th>{CAMPOS.map(([c, t]) => <th key={c}>{t}</th>)}<th></th></tr></thead>
        <tbody>{listas.brigadas.map((b) => (
          <tr key={b.id} className={b.activo ? '' : 'inactivo'}>
            <td className="principal"><input aria-label="Nombre de la brigada" defaultValue={b.nombre} onBlur={(e) => {
              const n = mayus(e.target.value)
              if (n && n !== b.nombre) cambiar(b.id, { nombre: n }); else e.target.value = b.nombre
            }} /></td>
            {CAMPOS.map(([c, t, tipo]) => (
              <td key={c} data-t={t}><select aria-label={`${t} de ${b.nombre}`} value={b[c] ?? ''}
                onChange={(e) => cambiar(b.id, { [c]: e.target.value || null })}>
                <option value="">—</option>
                {listas.opciones.filter((o) => o.tipo === tipo && (o.activo || o.id === b[c])).map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
              </select></td>))}
            <td><button onClick={() => cambiar(b.id, { activo: !b.activo })}>{b.activo ? 'Desactivar' : 'Activar'}</button></td>
          </tr>))}
        </tbody>
      </table></div>
    </>
  )
}
