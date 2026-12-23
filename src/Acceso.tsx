import { useState, type FormEvent } from 'react'
import logo from './assets/dolan.png'
import { supabase } from './supabase'

const MENSAJES: Record<string, string> = {
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'Email not confirmed': 'Falta confirmar tu correo. Revisa tu bandeja de entrada.',
  'User already registered': 'Ese correo ya está registrado.',
}

export default function Acceso() {
  const [registro, setRegistro] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const email = String(f.get('email')).trim(), password = String(f.get('password'))
    setOcupado(true); setError(''); setMensaje('')
    const { error } = registro
      ? await supabase.auth.signUp({ email, password, options: { data: { nombre: String(f.get('nombre')).trim() } } })
      : await supabase.auth.signInWithPassword({ email, password })
    setOcupado(false)
    if (error) setError(MENSAJES[error.message] ?? error.message)
    else if (registro) { setRegistro(false); setMensaje('Te enviamos un correo para confirmar tu cuenta. Después inicia sesión.') }
  }

  return (
    <div className="acceso">
    <div className="senal" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="xMinYMid slice">
      {[14, 30, 46, 62, 78, 94].map((r) => <circle key={r} cx="0" cy="50" r={r} />)}</svg></div>
    <form onSubmit={enviar}>
      <img src={logo} alt="Dolan, empresa de telecomunicaciones" className="logo" />
      <h2>{registro ? 'Crear cuenta' : 'Iniciar sesión'}</h2>
      {registro && <label>Nombre completo<input name="nombre" required autoComplete="name" /></label>}
      <label>Correo<input name="email" type="email" required autoComplete="email" /></label>
      <label>Contraseña<input name="password" type="password" required minLength={registro ? 8 : undefined}
        autoComplete={registro ? 'new-password' : 'current-password'} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      {mensaje && <p className="exito" role="status">{mensaje}</p>}
      <button className="primario" disabled={ocupado}>{registro ? 'Registrarme' : 'Entrar'}</button>
      <button type="button" className="enlace" onClick={() => { setRegistro(!registro); setError('') }}>
        {registro ? 'Ya tengo cuenta' : 'Crear una cuenta'}</button>
      <a href="?demo">Ver demostración con datos ficticios</a>
    </form>
    </div>
  )
}
