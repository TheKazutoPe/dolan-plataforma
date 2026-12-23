import { useEffect, useState } from 'react'
import Banda from './Banda'
import { supabase } from './supabase'
import type { Listas, Perfil } from './tipos'

export default function Usuarios({ yo, listas }: { yo: string; listas: Listas }) {
  const [perfiles, setPerfiles] = useState<Perfil[]>([])
  const [error, setError] = useState('')
  const tecnicos = listas.opciones.filter((o) => o.tipo === 'tecnico')

  useEffect(() => {
    supabase.from('perfiles').select('*').order('creado_en').then(({ data, error }) =>
      error ? setError(error.message) : setPerfiles(data))
  }, [])

  async function cambiar(id: string, c: Partial<Perfil>) {
    setError('')
    const { data, error } = await supabase.from('perfiles').update(c).eq('id', id).select().single()
    if (error) return setError(error.message)
    setPerfiles((ps) => ps.map((p) => (p.id === id ? data : p)))
  }

  return (
    <>
      <Banda titulo="Usuarios" nota="Quién entra a la plataforma y qué puede hacer" />
      <div className="cuerpo">
      <p className="nota">Cada persona crea su cuenta desde la pantalla de acceso y tú la activas aquí. Vincula a cada
        técnico con su nombre en la lista para que pueda actualizar las bitácoras que tiene asignadas.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="tabla"><table className="apilada">
        <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Técnico vinculado</th><th>Acceso</th></tr></thead>
        <tbody>{perfiles.map((p) => (
          <tr key={p.id}>
            <td className="principal">{p.nombre}</td><td data-t="Correo">{p.email}</td>
            <td data-t="Rol"><select aria-label={`Rol de ${p.nombre}`} value={p.rol} disabled={p.id === yo}
              onChange={(e) => cambiar(p.id, { rol: e.target.value as Perfil['rol'] })}>
              <option value="admin">Administrador</option><option value="coordinador">Coordinador</option><option value="tecnico">Técnico</option>
            </select></td>
            <td data-t="Técnico vinculado"><select aria-label={`Técnico vinculado a ${p.nombre}`} value={p.tecnico_id ?? ''}
              onChange={(e) => cambiar(p.id, { tecnico_id: e.target.value || null })}>
              <option value="">—</option>{tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select></td>
            <td data-t="Acceso">{p.id === yo ? 'Activo (tú)' : <button className={p.activo ? '' : 'primario'}
              onClick={() => cambiar(p.id, { activo: !p.activo })}>{p.activo ? 'Desactivar' : 'Activar'}</button>}</td>
          </tr>))}
        </tbody>
      </table></div>
      </div>
    </>
  )
}
