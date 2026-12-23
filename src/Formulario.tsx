import { useEffect, useRef, useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import { LISTAS, type Bitacora, type DatosBitacora, type Listas, type Perfil, type TipoLista } from './tipos'
import { ahora, aLocal, deLocal, duracion, puedeEditar, reporteWhatsApp } from './util'
import { Avance } from './Banda'
import { leerReporte, type Faltante } from './leerReporte'

interface Props {
  inicial: Bitacora | null; plantilla?: Partial<DatosBitacora>; perfil: Perfil; listas: Listas
  recargarListas: () => Promise<void>; alCambiar: () => void; duplicar: (p: Partial<DatosBitacora>) => void; cerrar: () => void
}

const nueva = (): DatosBitacora => ({
  mantenimiento: 'CORRECTIVO', inc: null, crq: null, zona_id: null, coordinador_id: null, servicio_id: null,
  brigada_id: null, tecnico1_id: null, tecnico2_id: null, unidad_movil_id: null, estacion_id: null,
  tipo_estacion_id: null, tipo_trabajo_id: null, trabajo: null, hora_asignada: ahora(), hora_desplazamiento: null,
  hora_llegada: null, hora_fin: null, hora_base: null, base_no_aplica: false, causa_id: null,
  observaciones: null, detalle: null, oym_id: null,
})

const HORAS = [
  ['hora_asignada', 'Asignada'], ['hora_desplazamiento', 'Desplazamiento'], ['hora_llegada', 'Llegada al sitio'],
  ['hora_fin', 'Fin del trabajo'], ['hora_base', 'Llegada a base'],
] as const

export default function Formulario({ inicial, plantilla, perfil, listas, recargarListas, alCambiar, duplicar, cerrar }: Props) {
  const [guardada, setGuardada] = useState(inicial)
  const [base] = useState(() => inicial ?? { ...nueva(), ...plantilla })
  const [d, setD] = useState<DatosBitacora>(base)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialogo.current?.showModal() }, [])

  const editable = !guardada || puedeEditar(guardada, perfil)
  const poner = (c: Partial<DatosBitacora>) => { setD((x) => ({ ...x, ...c })); setAviso('') }

  // Solo se envía lo modificado, para no pisar lo que otra persona cambió a la vez.
  const referencia: DatosBitacora = guardada ?? base
  const cambios = Object.fromEntries((Object.keys(nueva()) as (keyof DatosBitacora)[])
    .filter((k) => (d[k] || null) !== (referencia[k] || null)).map((k) => [k, d[k]])) as Partial<DatosBitacora>
  const hayCambios = Object.keys(cambios).length > 0

  function elegirBrigada(id: string | null) {
    const b = listas.brigadas.find((x) => x.id === id)
    poner(b ? {
      brigada_id: id, coordinador_id: b.coordinador_id ?? d.coordinador_id, servicio_id: b.servicio_id ?? d.servicio_id,
      tecnico1_id: b.tecnico1_id, tecnico2_id: b.tecnico2_id, unidad_movil_id: b.unidad_movil_id,
    } : { brigada_id: id })
  }

  function revisarHoras(): string {
    let previa: string | null = null, nombre = ''
    for (const [k, t] of HORAS) {
      const v = d[k]
      if (!v) continue
      if (previa && Date.parse(v) < Date.parse(previa)) return `La hora de "${t}" no puede ser anterior a "${nombre}". Si pasó la medianoche, revisa la fecha.`
      previa = v; nombre = t
    }
    return ''
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    const problema = revisarHoras()
    if (problema) return setError(problema)
    if (guardada && !hayCambios) return setAviso('No hay cambios por guardar.')
    setOcupado(true); setError('')
    const { data, error } = guardada
      ? await supabase.from('bitacoras').update(cambios).eq('id', guardada.id).select().single()
      : await supabase.from('bitacoras').insert(d).select().single()
    setOcupado(false)
    if (error) return setError(`No se pudo guardar: ${error.message}`)
    setGuardada(data); setD(data); setAviso('Guardado.'); alCambiar()
  }

  async function borrar() {
    if (!guardada || !confirm(`¿Borrar la bitácora N.° ${guardada.item}? No se puede deshacer.`)) return
    const { error } = await supabase.from('bitacoras').delete().eq('id', guardada.id)
    if (error) return setError(error.message)
    alCambiar(); cerrar()
  }

  async function copiar() {
    try { await navigator.clipboard.writeText(reporteWhatsApp(guardada!, listas)); setAviso('Reporte copiado. Pégalo en WhatsApp.') }
    catch { setError('El navegador no permitió copiar. Usa "Abrir en WhatsApp".') }
  }
  function copiarDatos() {
    const { mantenimiento, zona_id, coordinador_id, servicio_id, brigada_id, tecnico1_id, tecnico2_id, unidad_movil_id,
      estacion_id, tipo_estacion_id, tipo_trabajo_id, trabajo } = guardada!
    duplicar({ mantenimiento, zona_id, coordinador_id, servicio_id, brigada_id, tecnico1_id, tecnico2_id, unidad_movil_id,
      estacion_id, tipo_estacion_id, tipo_trabajo_id, trabajo })
  }
  const intentarCerrar = () => { if (!editable || !hayCambios || confirm('Hay cambios sin guardar. ¿Cerrar de todos modos?')) cerrar() }

  const lista = (campo: keyof DatosBitacora, etiqueta: string, tipo: TipoLista, obligatorio = false) => (
    <label>{etiqueta}{obligatorio && ' *'}
      <select value={(d[campo] as string | null) ?? ''} required={obligatorio} onChange={(e) => poner({ [campo]: e.target.value || null })}>
        <option value="">Seleccionar…</option>
        {listas.opciones.filter((o) => o.tipo === tipo && (o.activo || o.id === d[campo])).map((o) =>
          <option key={o.id} value={o.id}>{o.nombre}{tipo === 'estacion' && o.codigo ? ` (${o.codigo})` : ''}</option>)}
      </select>
    </label>
  )
  const texto = (campo: 'inc' | 'crq', etiqueta: string) => (
    <label>{etiqueta}<input value={d[campo] ?? ''} onChange={(e) => poner({ [campo]: e.target.value || null })} /></label>
  )

  return (
    <dialog ref={dialogo} onCancel={(e) => { e.preventDefault(); intentarCerrar() }}>
      <form onSubmit={guardar}>
        <div className="titulo">
          <h2>{guardada ? `Bitácora N.° ${guardada.item}` : 'Nueva bitácora'}</h2>
          {guardada && <Avance estado={guardada.estado} />}
          <button type="button" onClick={intentarCerrar}>Cerrar</button>
        </div>

        {!guardada && <PegarReporte listas={listas} admin={perfil.rol === 'admin'} recargarListas={recargarListas} aplicar={poner} />}

        <fieldset disabled={!editable}><legend>Asignación</legend>
          <div className="rejilla">
            <label>Mantenimiento *<select value={d.mantenimiento} onChange={(e) => poner({ mantenimiento: e.target.value as DatosBitacora['mantenimiento'] })}>
              <option>CORRECTIVO</option><option>PREVENTIVO</option></select></label>
            <label>Brigada *<select required value={d.brigada_id ?? ''} onChange={(e) => elegirBrigada(e.target.value || null)}>
              <option value="">Seleccionar…</option>
              {listas.brigadas.filter((b) => b.activo || b.id === d.brigada_id).map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
            </select></label>
            {lista('zona_id', 'Zona', 'zona', true)}
            {lista('coordinador_id', 'Coordinador', 'coordinador', true)}
            {lista('tecnico1_id', 'Técnico 1', 'tecnico')}
            {lista('tecnico2_id', 'Técnico 2', 'tecnico')}
            {lista('unidad_movil_id', 'Unidad móvil', 'unidad_movil')}
            {lista('servicio_id', 'Servicio', 'servicio')}
          </div>
        </fieldset>

        <fieldset disabled={!editable}><legend>Trabajo</legend>
          <div className="rejilla">
            {lista('estacion_id', 'Estación / site', 'estacion')}
            {lista('tipo_estacion_id', 'Tipo de estación', 'tipo_estacion')}
            {lista('tipo_trabajo_id', 'Tipo de trabajo', 'tipo_trabajo')}
            {texto('inc', 'N.° INC')}
            {texto('crq', 'N.° CRQ')}
          </div>
          <label>Descripción del trabajo *<textarea required rows={2} value={d.trabajo ?? ''} onChange={(e) => poner({ trabajo: e.target.value })}
            placeholder="AVERÍA FTTH LLCG006-F_oltChocope01 TRONCAL 1 - HILO 99" /></label>
        </fieldset>

        <fieldset disabled={!editable}><legend>Tiempos</legend>
          <div className="rejilla horas">
            {HORAS.map(([k, t]) => (
              <div key={k}><label>{t}{k === 'hora_asignada' && ' *'}
                <input type="datetime-local" required={k === 'hora_asignada'} disabled={k === 'hora_base' && d.base_no_aplica}
                  value={aLocal(d[k])} onChange={(e) => poner({ [k]: deLocal(e.target.value) })} /></label>
                {!d[k] && !(k === 'hora_base' && d.base_no_aplica) &&
                  <button type="button" className="ahora" onClick={() => poner({ [k]: ahora() })}>Marcar ahora</button>}
                {k === 'hora_base' && !d.hora_base && <label className="check"><input type="checkbox" checked={d.base_no_aplica}
                  onChange={(e) => poner({ base_no_aplica: e.target.checked })} /> No aplica (NA)</label>}
              </div>))}
          </div>
          <p className="nota">Respuesta: <b>{duracion(d.hora_asignada, d.hora_llegada) || '—'}</b> · En sitio: <b>{duracion(d.hora_llegada, d.hora_fin) || '—'}</b> · Total: <b>{duracion(d.hora_asignada, d.hora_fin) || '—'}</b></p>
        </fieldset>

        <fieldset disabled={!editable}><legend>Cierre</legend>
          <div className="rejilla">
            {lista('causa_id', 'Causa', 'causa')}
            {lista('oym_id', 'OYM de turno', 'oym')}
          </div>
          <label>Observaciones<textarea rows={2} value={d.observaciones ?? ''} onChange={(e) => poner({ observaciones: e.target.value || null })} /></label>
          <label>Detalle de lo realizado<textarea rows={6} value={d.detalle ?? ''} onChange={(e) => poner({ detalle: e.target.value || null })} /></label>
        </fieldset>

        <div className="pie">
          {error && <p className="error" role="alert">{error}</p>}
          {aviso && <p className="exito" role="status">{aviso}</p>}
          {!editable && <p className="nota">Solo lectura: esta bitácora está asignada a otros técnicos.</p>}
          <div className="fila botones">
            {editable && <button className="primario" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar'}</button>}
            {guardada && !(editable && hayCambios) && <>
              <button type="button" onClick={copiar}>Copiar reporte</button>
              <button type="button" onClick={copiarDatos}>Duplicar</button>
              <a className="boton" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(reporteWhatsApp(guardada, listas))}`}>Abrir en WhatsApp</a>
            </>}
            {guardada && editable && hayCambios && <span className="nota">Guarda para poder enviar el reporte.</span>}
            {guardada && perfil.rol === 'admin' && <button type="button" className="peligro" onClick={borrar}>Borrar</button>}
          </div>
        </div>
      </form>
    </dialog>
  )
}

function PegarReporte({ listas, admin, recargarListas, aplicar }: {
  listas: Listas; admin: boolean; recargarListas: () => Promise<void>; aplicar: (c: Partial<DatosBitacora>) => void
}) {
  const [texto, setTexto] = useState('')
  const [faltantes, setFaltantes] = useState<Faltante[]>([])
  const [aviso, setAviso] = useState('')
  const [error, setError] = useState('')

  function leer() {
    const r = leerReporte(texto, listas)
    setFaltantes(r.faltantes); setError(''); setAviso('')
    if (!r.leidos) return setError('No se reconoció el formato. Pega el reporte completo, con sus etiquetas (INC, Nombre site, Brigada…).')
    // El reporte trae la fecha pero no la hora: se deja vacía para no registrar una hora inventada.
    aplicar({ ...r.datos, hora_asignada: null })
    setAviso(`Se leyeron ${r.leidos} datos.${r.brigadaDesconocida ? ` La brigada "${r.brigadaDesconocida}" no está configurada: elígela abajo.` : ''}`
      + ` Completa la descripción del trabajo y la hora asignada${r.fecha ? ` (fecha del reporte: ${r.fecha})` : ''}.`)
  }

  async function agregar(f: Faltante) {
    const { data, error } = await supabase.from('catalogo').insert({ tipo: f.tipo, nombre: f.nombre, codigo: f.codigo }).select().single()
    if (error) return setError(error.code === '23505' ? `"${f.nombre}" ya existe en la lista, quizá desactivado o con otro ID.` : error.message)
    await recargarListas()
    aplicar({ [f.campo]: data.id }); setFaltantes((x) => x.filter((y) => y !== f))
  }

  return (
    <details className="pegar"><summary>Completar desde un reporte de WhatsApp</summary>
      <label>Pega aquí el reporte<textarea rows={6} value={texto} onChange={(e) => setTexto(e.target.value)} /></label>
      <div className="fila"><button type="button" onClick={leer} disabled={!texto.trim()}>Leer reporte</button></div>
      {error && <p className="error" role="alert">{error}</p>}
      {aviso && <p className="exito" role="status">{aviso}</p>}
      {faltantes.length > 0 && <div><p>No están en las listas:</p><ul>{faltantes.map((f) => (
        <li key={f.campo}>{LISTAS[f.tipo]}: <b>{f.nombre}{f.codigo && ` (${f.codigo})`}</b>{' '}
          {admin ? <button type="button" className="enlace" onClick={() => agregar(f)}>Agregar a la lista</button> : '(pide al administrador que lo agregue)'}</li>))}</ul></div>}
    </details>
  )
}
