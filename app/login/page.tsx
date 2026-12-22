import { redirect } from 'next/navigation';
import { AuthError } from 'next-auth';
import { signIn } from '../../auth';
import { hayUsuarios } from '../../lib/db';

async function entrar(f: FormData) {
  'use server';
  try { await signIn('credentials', { email: f.get('email'), clave: f.get('clave'), redirectTo: '/' }); }
  catch (e) { if (e instanceof AuthError) redirect('/login?error=1'); throw e; }
}
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const cerrado = await hayUsuarios();
  return <div className="centro"><div className="tarjeta">
    <h1>Mi campo</h1><p>Entrá para ver y manejar tu campo.</p>
    {error && <div className="error">Email o contraseña incorrectos.</div>}
    <form action={entrar}>
      <input name="email" type="email" placeholder="Email" required />
      <input name="clave" type="password" placeholder="Contraseña" required />
      <button>Entrar</button>
    </form>
    {!cerrado && <a className="otro" href="/registro">¿No tenés cuenta? Crear una</a>}
  </div></div>;
}
