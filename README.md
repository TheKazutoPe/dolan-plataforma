# Plataforma Dolan

Registro y seguimiento de bitácoras de campo. React + Vite + Supabase.

## Desarrollo

1. Copiar `.env.example` como `.env` y completar los dos valores.
2. `npm install` y `npm run dev` (http://localhost:3000).

`/?demo` abre una demostración con datos ficticios que no usa Supabase.

## Base de datos

Ejecutar `supabase/migrations/001_bitacoras.sql` una sola vez en el SQL Editor.
La primera cuenta que se registra queda como administradora.

## Vercel

Variables de entorno: `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`.
La clave secreta de Supabase no se usa en esta aplicación y no debe agregarse.
