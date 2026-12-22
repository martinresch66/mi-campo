import { neon } from '@neondatabase/serverless';
import { auth } from '../auth';
export const db = () => neon(process.env.DATABASE_URL!);
export async function usuario() {
  const s = await auth();
  if (!s?.user?.email) return null;
  const [u] = await db()`select id, campo_id, rol from usuarios where email=${s.user.email}`;
  return u ?? null;
}
export const puedeEditar = (rol: string) => ['admin','dueno','encargado'].includes(rol);
export async function hayUsuarios() {
  const [r] = await db()`select exists(select 1 from usuarios) as e`;
  return Boolean(r.e);
}
