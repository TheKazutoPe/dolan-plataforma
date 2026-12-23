import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import logo from './assets/dolan.png'
import { esDemo, supabase } from './supabase'
import { MARCA_EJEMPLO, type Bitacora, type DatosBitacora, type Listas, type Perfil } from './tipos'
import { PERIODOS, useBitacoras } from './datos'
import Acceso from './Acceso'
import Panel from './Panel'
import Bitacoras from './Bitacoras'
import Formulario from './Formulario'
import Configuracion from './Configuracion'
import Usuarios from './Usuarios'

type Vista = 'panel' | 'bitacoras' | 'configuracion' | 'usuarios'
const icono = (d: ReactNode) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
const MENU: { vista: Vista; texto: string; admin?: boolean; icono: ReactNode }[] = [
  { vista: 'panel', texto: 'Panel', icono: icono(<path d="M4 20V11M10 20V4M16 20v-6M21 20H3" />) },
  { vista: 'bitacoras', texto: 'Bitácoras', icono: icono(<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3" />) },
  { vista: 'configuracion', texto: 'Configuración', admin: true, icono: icono(<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" />) },
  { vista: 'usuarios', texto: 'Usuarios', admin: true, icono: icono(<><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c1.9.9 3 2.9 3 5.5" /></>) },
]

export default function App() {
  const [sesion, setSesion] = useState<Session | null>()
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (sesion === undefined) return <p className="centro">Cargando…</p>
  if (!sesion) return <Acceso />
  return <Entrada key={sesion.user.id} usuarioId={sesion.user.id} />
}

const salir = () => supabase.auth.signOut()

/** Carga perfil y listas; solo deja pasar a cuentas activas. */
function Entrada({ usuarioId }: { usuarioId: string }) {
  const [perfil, setPerfil] = useState<Perfil>()
  const [listas, setListas] = useState<Listas>()
  const [error, setError] = useState('')

  const cargarListas = useCallback(async () => {
    const [o, b] = await Promise.all([
      supabase.from('catalogo').select('*').order('nombre').limit(1000),
      supabase.from('brigadas').select('*').order('nombre'),
    ])
    if (o.error || b.error) return setError((o.error ?? b.error)!.message)
    setListas({ opciones: o.data, brigadas: b.data })
  }, [])

  const cargar = useCallback(async () => {
    setError('')
    const { data, error } = await supabase.from('perfiles').select('*').eq('id', usuarioId).maybeSingle()
    if (error) return setError(error.message)
    if (!data) return setError('Tu usuario no tiene perfil. Pide ayuda al administrador.')
    setPerfil(data)
    if (data.activo) await cargarListas()
  }, [usuarioId, cargarListas])
  useEffect(() => { cargar() }, [cargar])

  if (error || (perfil && !perfil.activo)) return (
    <div className="centro tarjeta">
      <img src={logo} alt="Dolan" className="logo" />
      {error
        ? <><h2>No se pudo cargar la plataforma</h2><p className="error">{error}</p></>
        : <><h2>Cuenta pendiente de activación</h2><p>Un administrador debe activar tu cuenta para que puedas entrar.</p></>}
      <div className="fila"><button className="primario" onClick={cargar}>Volver a comprobar</button><button onClick={salir}>Salir</button></div>
    </div>
  )
  if (!perfil || !listas) return <p className="centro">Cargando…</p>
  return <Plataforma perfil={perfil} listas={listas} cargarListas={cargarListas} />
}

const ROLES = { admin: 'Administrador', coordinador: 'Coordinador', tecnico: 'Técnico' }
type Abierta = { clave: number; bitacora: Bitacora | null; plantilla?: Partial<DatosBitacora> }

function Plataforma({ perfil, listas, cargarListas }: { perfil: Perfil; listas: Listas; cargarListas: () => Promise<void> }) {
  const [vista, setVista] = useState<Vista>('panel')
  const [modo, setModo] = useState<'lista' | 'tablero'>('lista')
  const [rango, setRango] = useState(PERIODOS['Este mes'])
  const [abierta, setAbierta] = useState<Abierta | null>(null)
  const [zona, setZona] = useState('')
  const { filas, previas, abiertas, error, recargar } = useBitacoras(rango)
  const hayEjemplos = [...abiertas, ...(filas ?? [])].some((b) => b.crq === MARCA_EJEMPLO)

  async function quitarEjemplos() {
    if (!confirm('¿Quitar todas las bitácoras de ejemplo? Las reales no se tocan. No se puede deshacer.')) return
    const { error } = await supabase.from('bitacoras').delete().eq('crq', MARCA_EJEMPLO)
    if (error) return alert(`No se pudieron quitar: ${error.message}`)
    await supabase.from('catalogo').update({ activo: false }).eq('tipo', 'coordinador').eq('nombre', 'COORDINADOR DE EJEMPLO')
    await Promise.all([recargar(), cargarListas()])
  }
  const abrir = (bitacora: Bitacora | null, plantilla?: Partial<DatosBitacora>) => setAbierta({ clave: Date.now(), bitacora, plantilla })

  return (
    <div className="app">
      {esDemo && <div className="aviso-demo">Demostración con datos ficticios. Los cambios no se guardan. <button className="enlace" onClick={salir}>Salir de la demostración</button></div>}
      {hayEjemplos && <div className="aviso-demo">Incluye bitácoras de ejemplo con datos ficticios (CRQ: {MARCA_EJEMPLO}).{' '}
        {perfil.rol === 'admin' && <button className="enlace" onClick={quitarEjemplos}>Quitar los ejemplos</button>}</div>}
      <aside>
        <img src={logo} alt="Dolan" className="logo" />
        <nav>{MENU.filter((m) => !m.admin || perfil.rol === 'admin').map((m) =>
          <button key={m.vista} aria-current={vista === m.vista ? 'page' : undefined} onClick={() => setVista(m.vista)}>{m.icono}<span>{m.texto}</span></button>)}
          <button className="nueva" onClick={() => abrir(null)}>{icono(<path d="M12 5v14M5 12h14" />)}<span>Nueva</span></button>
        </nav>
        <div className="quien"><div><b>{perfil.nombre || perfil.email}</b><small>{ROLES[perfil.rol]}</small></div>{!esDemo && <button onClick={salir}>Salir</button>}</div>
      </aside>
      <main>
        {error && <p className="error suelto" role="alert">{error}</p>}
        {vista === 'panel' && <Panel {...{ filas, previas, abiertas, listas, rango }} cambiarRango={setRango} abrir={abrir}
          verZona={(z) => { setZona(z); setModo('lista'); setVista('bitacoras') }}
          verTablero={() => { setModo('tablero'); setVista('bitacoras') }} />}
        {vista === 'bitacoras' && <Bitacoras {...{ perfil, listas, filas, abiertas, rango, modo, recargar, abrir, zona }} cambiarZona={setZona} cambiarRango={setRango} cambiarModo={setModo} />}
        {vista === 'configuracion' && <Configuracion listas={listas} recargar={cargarListas} />}
        {vista === 'usuarios' && <Usuarios yo={perfil.id} listas={listas} />}
      </main>
      {abierta && <Formulario key={abierta.clave} inicial={abierta.bitacora} plantilla={abierta.plantilla} perfil={perfil} listas={listas}
        recargarListas={cargarListas} alCambiar={recargar} duplicar={(p) => abrir(null, p)} cerrar={() => setAbierta(null)} />}
    </div>
  )
}
