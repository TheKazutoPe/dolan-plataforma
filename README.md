# Plataforma Dolan

Registro y seguimiento de bitácoras de campo. React + Vite + Supabase.

## Desarrollo

`npm install` y `npm run dev` (http://localhost:3000).

`/?demo` abre una demostración con datos ficticios que no usa Supabase.

## Base de datos

Ejecutar `supabase/migrations/001_bitacoras.sql` una sola vez en el SQL Editor.
La primera cuenta que se registra queda como administradora.

## Vercel

No requiere configuración. Para usar otro proyecto de Supabase, definir
`SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`.
La clave secreta de Supabase no se usa en esta aplicación y no debe agregarse.
