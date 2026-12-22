import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { db, usuario } from '../../lib/db';

async function agregar(f: FormData) {
  'use server';
  const u = await usuario();
  const clave = String(f.get('clave'));
  if (u?.rol !== 'admin' || clave.length < 8) redirect('/');
  await db()`insert into usuarios(campo_id,email,clave,rol) values (${u.campo_id},${String(f.get('email')).toLowerCase()},${await bcrypt.hash(clave, 10)},${String(f.get('rol'))}) on conflict do nothing`;
  redirect('/usuarios');
}
export default async function Usuarios() {
  const u = await usuario();
  if (u?.rol !== 'admin') redirect('/');
  const lista = await db()`select email, rol from usuarios where campo_id=${u.campo_id} order by id`;
  return <main style={{ padding: 24 }}>
    <a href="/">Volver al mapa</a><h1>Usuarios</h1>
    <ul>{lista.map(x => <li key={x.email}>{x.email} ({x.rol})</li>)}</ul>
    <form action={agregar}>
      <input name="email" type="email" placeholder="Email" required /> <input name="clave" type="password" placeholder="Contraseña (8 o más)" required />{' '}
      <select name="rol">{['dueno','encargado','empleado','veterinario','contador'].map(r => <option key={r}>{r}</option>)}</select> <button>Agregar</button>
    </form>
  </main>;
}
