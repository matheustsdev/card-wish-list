// Função da Vercel que serve /api/* com o mesmo app Hono do `yarn dev` (P3). DATABASE_URL só existe aqui, no servidor.
import { handle } from 'hono/vercel'
import app from '../server/app.ts'

export const GET = handle(app)
export const POST = handle(app)
