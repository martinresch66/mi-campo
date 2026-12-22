import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { signIn } from '../../auth';
import { db, hayUsuarios } from '../../lib/db';

async function registrar(f: FormData) {
  'use server';
  if (await hayUsuarios()) redirect('/login');
  const email = String(f.get('email')).toLowerCase(), clave = String(f.get('clave'));
  const sql = db();
  const [existe] = await sql`select 1 from usuarios where email=${email}`;
  if (existe || clave.length < 8) redirect('/registro?error=1');
  const hash = await bcrypt.hash(clave, 10);
  await sql`with c as (insert into campos(nombre) values (${String(f.get('campo'))}) returning id)
    insert into usuarios(campo_id,email,clave,rol) select id,${email},${hash},'admin' from c`;
  await signIn('credentials', { email, clave, redirectTo: '/' });
}
export default async function Registro({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await hayUsuarios()) redirect('/login');
  const { error } = await searchParams;
  return <div className="centro"><div className="tarjeta">
    <h1>Crear cuenta</h1><p>Registrá tu campo para empezar.</p>
    {error && <div className="error">Ese email ya existe o la contraseña tiene menos de 8 caracteres.</div>}
    <form action={registrar}>
      <input name="campo" placeholder="Nombre del campo" required />
      <input name="email" type="email" placeholder="Email" required />
      <input name="clave" type="password" placeholder="Contraseña (8 o más caracteres)" required minLength={8} />
      <button>Crear cuenta</button>
    </form>
    <a className="otro" href="/login">Ya tengo cuenta</a>
  </div></div>;
}
