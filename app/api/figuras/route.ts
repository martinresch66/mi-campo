import { db, usuario, puedeEditar } from '../../../lib/db';
const no = (s: number) => new Response(null, { status: s });

export async function GET() {
  const u = await usuario(); if (!u) return no(401);
  return Response.json(await db()`select id, tipo, datos, st_asgeojson(geom)::json as geom,
    round((st_area(geom)/10000)::numeric,1) as ha from figuras where campo_id=${u.campo_id} order by id`);
}
export async function POST(r: Request) {
  const u = await usuario(); if (!u || !puedeEditar(u.rol)) return no(403);
  const { tipo, geom, datos } = await r.json();
  await db()`insert into figuras(campo_id,tipo,geom,datos) values (${u.campo_id},${tipo},st_geomfromgeojson(${JSON.stringify(geom)})::geography,${JSON.stringify(datos)})`;
  return no(201);
}
export async function PUT(r: Request) {
  const u = await usuario(); if (!u || !puedeEditar(u.rol)) return no(403);
  const { id, datos, geom } = await r.json();
  const sql = db();
  if (geom) await sql`update figuras set geom=st_geomfromgeojson(${JSON.stringify(geom)})::geography where id=${id} and campo_id=${u.campo_id}`;
  if (datos) await sql`update figuras set datos=${JSON.stringify(datos)} where id=${id} and campo_id=${u.campo_id}`;
  return no(204);
}
export async function DELETE(r: Request) {
  const u = await usuario(); if (!u || !puedeEditar(u.rol)) return no(403);
  const { id } = await r.json();
  await db()`delete from figuras where id=${id} and campo_id=${u.campo_id}`;
  return no(204);
}
