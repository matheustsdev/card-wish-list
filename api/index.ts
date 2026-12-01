// Função da Vercel que serve /api/* com o mesmo app Hono do `yarn dev` (P3). O rewrite em vercel.json manda todo /api/*
// para cá e o Hono lê o caminho original. Uma função `[[...rota]]` só recebia caminhos de um nível: /api/cartas/busca dava 404.
// DATABASE_URL só existe aqui, no servidor.
import { handle } from 'hono/vercel'
import app from '../server/app.ts'

export const GET = handle(app)
export const POST = handle(app)
