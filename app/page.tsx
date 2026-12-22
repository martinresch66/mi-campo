import { redirect } from 'next/navigation';
import { usuario, puedeEditar } from '../lib/db';
import Mapa from './Mapa';
export default async function Inicio() {
  const u = await usuario();
  if (!u) redirect('/login');
  return <Mapa edita={puedeEditar(u.rol)} admin={u.rol === 'admin'} />;
}
