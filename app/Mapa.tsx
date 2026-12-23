'use client';
import { useEffect, useRef, useState } from 'react';
import { salir } from './acciones';

const USOS: Record<string, string> = { Sembrado: '#f2c14e', Ganadero: '#e07a3f', Pastura: '#7ccf5a', Descanso: '#b9a3d9' };
const ITEMS: Record<string, [string, string]> = { maiz: ['🌽', 'Maíz'], trigo: ['🌾', 'Trigo'], soja: ['🌱', 'Soja'], girasol: ['🌻', 'Girasol'], vaca: ['🐄', 'Vacas'], oveja: ['🐑', 'Ovejas'], cabra: ['🐐', 'Chivos'], cerdo: ['🐖', 'Cerdos'], caballo: ['🐎', 'Caballos'], gallina: ['🐔', 'Gallinas'], otro: ['📍', 'Otro'] };
const PUNTOS: Record<string, [string, string]> = { molino: ['🌀', 'Molino'], corral: ['🚧', 'Corral'], galpon: ['🏠', 'Galpón'], aguada: ['💧', 'Aguada'], silo: ['🏭', 'Silo'], casa: ['🏡', 'Casa'], maquinaria: ['🚜', 'Maquinaria'] };
const esc = (s: any) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const nf = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 });

export default function Mapa({ edita, admin }: { edita: boolean; admin: boolean }) {
  const div = useRef<HTMLDivElement>(null);
  const ref = useRef<any>({ pts: [], modo: '', capas: {}, selId: null });
  const [modo, setModo] = useState('');
  const [sel, setSel] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [aviso, setAviso] = useState('');
  const [tot, setTot] = useState({ campo: 0, lote: 0 });
  ref.current.modo = modo;

  async function api(method: string, body: any) {
    const r = await fetch('/api/figuras', { method, body: JSON.stringify(body) });
    setAviso(r.ok ? 'Guardado' : 'No se pudo guardar');
    if (r.ok) await cargar();
  }
  function elegirFig(f: any) { ref.current.selId = f.id; setForm(JSON.parse(JSON.stringify(f.datos || {}))); setSel(f); }

  async function cargar() {
    const { L, capa } = ref.current;
    const r = await fetch('/api/figuras');
    if (!r.ok) return setAviso('No se pudo cargar el mapa');
    const lista = await r.json();
    capa.clearLayers(); ref.current.capas = {}; ref.current.lista = lista;
    const t = { campo: 0, lote: 0 };
    for (const f of lista) {
      const d = f.datos || {};
      if (f.tipo !== 'punto') t[f.tipo as 'campo' | 'lote'] += Number(f.ha);
      const g = L.geoJSON(f.geom, {
        style: { color: f.tipo === 'campo' ? '#fff' : USOS[d.uso] || USOS.Sembrado, weight: f.tipo === 'campo' ? 3 : 2, fillOpacity: f.tipo === 'campo' ? 0 : 0.3 },
        pointToLayer: (_: any, ll: any) => L.circleMarker(ll, { radius: 5, color: '#fff', fillOpacity: 1 }),
      }).addTo(capa);
      g.on('click', (e: any) => { if (!ref.current.modo) { L.DomEvent.stopPropagation(e); elegirFig(f); } });
      ref.current.capas[f.id] = g;
      const icos = f.tipo === 'punto' ? `<div class="ic">${(PUNTOS[d.clase] || ['📍'])[0]}</div>` : (d.contenido || []).slice(0, 4).map((c: any) => `<div class="it">${(ITEMS[c.tipo] || ITEMS.otro)[0]} <span>${esc(c.cant)}</span></div>`).join('');
      if (f.tipo !== 'campo' && (icos || d.nombre)) {
        const c = g.getBounds().getCenter();
        L.marker(c, { interactive: false, icon: L.divIcon({ className: 'et-wrap', iconSize: [0, 0], html: `<div class="et">${icos}<div>${esc(d.nombre)}${f.tipo === 'lote' ? '<span class="ha"> · ' + nf(Number(f.ha)) + ' ha</span>' : ''}</div></div>` }) }).addTo(capa);
      }
    }
    setTot(t);
    const s = lista.find((f: any) => f.id === ref.current.selId);
    setSel(s || null);
  }
  function guardarFigura(tipo: string, pts: any[]) {
    const c = pts.map(p => [p.lng, p.lat]);
    const geom = tipo === 'punto' ? { type: 'Point', coordinates: c[0] } : { type: 'Polygon', coordinates: [[...c, c[0]]] };
    const n = (ref.current.lista || []).filter((f: any) => f.tipo === tipo).length + 1;
    ref.current.pts = []; ref.current.temp.clearLayers(); setModo('');
    api('POST', { tipo, geom, datos: { nombre: tipo === 'campo' ? 'Campo' : tipo === 'lote' ? 'Lote ' + n : '', uso: 'Sembrado', clase: 'molino', contenido: [] } });
  }
  useEffect(() => {
    let map: any, vivo = true;
    import('leaflet').then(async ({ default: L }) => {
      if (!vivo) return;
      map = L.map(div.current!).setView([-33.89, -60.57], 14);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 17, attribution: 'Imágenes: Esri' }).addTo(map);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, maxNativeZoom: 17 }).addTo(map);
      Object.assign(ref.current, { L, map, capa: L.layerGroup().addTo(map), temp: L.layerGroup().addTo(map), handles: L.layerGroup().addTo(map) });
      map.on('click', (e: any) => {
        const { modo, pts, temp } = ref.current;
        if (!modo) return;
        if (modo === 'punto') return guardarFigura('punto', [e.latlng]);
        pts.push(e.latlng); temp.clearLayers(); L.polyline(pts, { color: '#fff' }).addTo(temp);
      });
      const ajustar = () => { const z = map.getZoom(); const el = div.current!; el.style.setProperty('--fs', (z <= 14 ? 9 : z === 15 ? 10 : z === 16 ? 12 : 13) + 'px'); el.classList.toggle('lejos', z < 16); };
      map.on('zoomend', ajustar); ajustar();
      await cargar();
      if (!irAlCampo()) map.locate({ setView: true, maxZoom: 15 });
    });
    return () => { vivo = false; map?.remove(); };
  }, []);

  // esquinas y puntos medios arrastrables de la figura seleccionada
  const gk = sel?.geom ? JSON.stringify(sel.geom.coordinates) : '';
  useEffect(() => {
    const { L, handles, capas } = ref.current;
    if (!handles) return;
    handles.clearLayers();
    if (!sel || !edita || sel.tipo === 'punto' || !capas[sel.id]) return;
    const pts = sel.geom.coordinates[0].slice(0, -1).map((c: number[]) => L.latLng(c[1], c[0]));
    const n = pts.length;
    const poly = capas[sel.id].getLayers()[0];
    const guardar = () => { const c = pts.map((q: any) => [q.lng, q.lat]); api('PUT', { id: sel.id, geom: { type: 'Polygon', coordinates: [[...c, c[0]]] } }); };
    const icono = (chico: boolean) => L.divIcon({ className: '', iconSize: [14, 14], html: chico
      ? '<div style="width:10px;height:10px;margin:2px;background:rgba(255,255,255,.6);border:1px solid #000;border-radius:50%"></div>'
      : '<div style="width:12px;height:12px;background:#fff;border:2px solid #000;border-radius:50%"></div>' });
    pts.forEach((p: any, i: number) => {
      const h = L.marker(p, { draggable: true, icon: icono(false) }).addTo(handles);
      h.on('drag', () => { pts[i] = h.getLatLng(); poly.setLatLngs(pts); });
      h.on('dragend', guardar);
      h.on('dblclick', (e: any) => { L.DomEvent.stopPropagation(e); if (n > 3) { pts.splice(i, 1); guardar(); } else setAviso('Necesita al menos 3 esquinas'); });
    });
    pts.forEach((p: any, i: number) => {
      const q = pts[(i + 1) % n];
      const m = L.marker([(p.lat + q.lat) / 2, (p.lng + q.lng) / 2], { draggable: true, icon: icono(true) }).addTo(handles);
      m.on('dragstart', () => { pts.splice(i + 1, 0, m.getLatLng()); });
      m.on('drag', () => { pts[i + 1] = m.getLatLng(); poly.setLatLngs(pts); });
      m.on('dragend', guardar);
    });
  }, [sel?.id, gk]);

  function irAlCampo() {
    const { map, capas, lista } = ref.current;
    const f = (lista || []).find((x: any) => x.tipo === 'campo') || (lista || [])[0];
    if (!f || !capas[f.id]) return false;
    if (f.tipo === 'punto') map.setView(capas[f.id].getBounds().getCenter(), 16);
    else map.fitBounds(capas[f.id].getBounds(), { padding: [30, 30] });
    return true;
  }
  async function buscar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get('q') || '').trim();
    if (!q) return;
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ar&q=' + encodeURIComponent(q));
      const [x] = await r.json();
      if (x) { ref.current.map.setView([+x.lat, +x.lon], 14); setAviso(''); } else setAviso('No encontré ese lugar');
    } catch { setAviso('No se pudo buscar'); }
  }
  const elegir = (m: string) => { ref.current.pts = []; ref.current.temp?.clearLayers(); ref.current.selId = null; setSel(null); setModo(m); };
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));
  const cont: any[] = form.contenido || [];
  const setCont = (i: number, k: string, v: string) => set('contenido', cont.map((c, j) => (j === i ? { ...c, [k]: v } : c)));

  return <div className="app">
    <style>{`.top{display:flex;align-items:center;gap:12px;padding:8px 14px;background:#2f5d34;color:#fff;flex-wrap:wrap}.marca{font:700 20px Georgia,serif}
.chips{display:flex;gap:8px;flex:1;flex-wrap:wrap}.chips span{background:rgba(255,255,255,.16);padding:4px 10px;border-radius:99px;font-size:13px}
.der{display:flex;gap:12px;align-items:center}.der a{color:#fff}.top button{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.6);border-radius:6px;padding:5px 12px;cursor:pointer}
.barra{display:flex;gap:6px;padding:8px 14px;flex-wrap:wrap;align-items:center;background:#eef0e6}.barra button,.barra input{padding:6px 10px;border:1px solid #c3c9b4;border-radius:6px;background:#fff;font:inherit;color:#1f2a1c}
.barra button{cursor:pointer}.barra button.on{background:#2f5d34;color:#fff;border-color:#2f5d34}.aviso{font-size:13px;color:#2f5d34}
.app{display:flex;flex-direction:column;height:100dvh}.cuerpo{flex:1;display:flex;min-height:0}.cuerpo>div:first-child{flex:1}
.lado{width:290px;overflow:auto;padding:12px;border-left:1px solid #c3c9b4;background:#eef0e6;color:#1f2a1c}
.lado label{display:block;font-size:12px;margin-top:8px;font-weight:600}.lado input,.lado select,.lado textarea{width:100%;box-sizing:border-box;padding:6px}
.fila{display:flex;gap:4px}.et-wrap{overflow:visible}.et{transform:translate(-50%,-50%);text-align:center;white-space:nowrap;color:#fff;font-weight:700;font-family:system-ui;font-size:var(--fs,12px);text-shadow:0 0 3px #000,0 0 3px #000}.ic{font-size:1.8em;line-height:1.1}.it{font-size:1.4em;line-height:1.25}.it span{font-weight:700;font-size:.72em}.lejos .ha{display:none}
@media(max-width:700px){.top{padding:6px 10px;gap:8px}.marca{font-size:16px}.chips span{font-size:11px;padding:2px 8px}.der a,.top button{font-size:13px}
.barra{flex-wrap:nowrap;overflow-x:auto;padding:6px 10px}.barra form,.barra .aviso{flex:none}.barra button,.barra input{font-size:13px;padding:5px 8px;white-space:nowrap;flex:none}.barra input{width:150px}
.cuerpo{position:relative}.lado{position:absolute;left:0;right:0;bottom:0;width:auto;max-height:42dvh;border-left:0;border-top:2px solid #2f5d34;z-index:1000}}`}</style>
    <header className="top">
      <div className="marca">🌾 Mi campo</div>
      <div className="chips"><span>Campo <b>{nf(tot.campo)} ha</b></span><span>En lotes <b>{nf(tot.lote)} ha</b></span></div>
      <div className="der">{admin && <a href="/usuarios">Usuarios</a>}<form action={salir}><button>Salir</button></form></div>
    </header>
    <div className="barra">
      <form onSubmit={buscar} style={{ display: 'flex', gap: 4 }}><input name="q" placeholder="Buscar pueblo o ciudad" /><button>Buscar</button></form>
      <button onClick={() => irAlCampo()}>Ir a mi campo</button>
      {edita && ['campo', 'lote', 'punto'].map(m => <button key={m} className={modo === m ? 'on' : ''} onClick={() => elegir(modo === m ? '' : m)}>Dibujar {m}</button>)}
      {modo && modo !== 'punto' && <button onClick={() => ref.current.pts.length > 2 ? guardarFigura(modo, ref.current.pts) : setAviso('Marcá al menos 3 esquinas')}>Cerrar figura</button>}
      <span className="aviso">{aviso}</span>
    </div>
    <div className="cuerpo">
      <div ref={div} />
      {sel && <aside className="lado">
        <b>{sel.tipo === 'punto' ? 'Infraestructura' : `${nf(Number(sel.ha))} ha`}</b>
        <label>Nombre<input value={form.nombre || ''} onChange={e => set('nombre', e.target.value)} readOnly={!edita} /></label>
        {sel.tipo !== 'punto' && <label>Titular (dueño)<input value={form.titular || ''} onChange={e => set('titular', e.target.value)} readOnly={!edita} /></label>}
        {sel.tipo === 'lote' && <label>Uso<select value={form.uso || 'Sembrado'} onChange={e => set('uso', e.target.value)} disabled={!edita}>{Object.keys(USOS).map(u => <option key={u}>{u}</option>)}</select></label>}
        {sel.tipo === 'punto' && <><label>Tipo<select value={form.clase || 'molino'} onChange={e => set('clase', e.target.value)} disabled={!edita}>{Object.entries(PUNTOS).map(([k, v]) => <option key={k} value={k}>{v[0]} {v[1]}</option>)}</select></label>
          <label>Estado<select value={form.estado || 'Bueno'} onChange={e => set('estado', e.target.value)} disabled={!edita}>{['Bueno', 'Regular', 'A reparar'].map(u => <option key={u}>{u}</option>)}</select></label></>}
        {sel.tipo === 'lote' && <>
          <label>Qué hay en el lote</label>
          {cont.map((c, i) => <div className="fila" key={i}>
            <select value={c.tipo} onChange={e => setCont(i, 'tipo', e.target.value)} disabled={!edita}>{Object.entries(ITEMS).map(([k, v]) => <option key={k} value={k}>{v[0]} {v[1]}</option>)}</select>
            <input value={c.cant || ''} placeholder="ha o cantidad" onChange={e => setCont(i, 'cant', e.target.value)} readOnly={!edita} />
            {edita && <button type="button" onClick={() => set('contenido', cont.filter((_, j) => j !== i))}>✕</button>}
          </div>)}
          {edita && <button type="button" onClick={() => set('contenido', [...cont, { tipo: 'maiz', cant: '' }])}>+ Agregar</button>}
        </>}
        <label>Notas<textarea rows={3} value={form.notas || ''} onChange={e => set('notas', e.target.value)} readOnly={!edita} /></label>
        <div className="fila" style={{ marginTop: 10 }}>
          {edita && <button onClick={() => { api('PUT', { id: sel.id, datos: form }); ref.current.selId = null; setSel(null); }}>Guardar</button>}
          {edita && <button onClick={() => { if (confirm('¿Borrar esta figura?')) { api('DELETE', { id: sel.id }); ref.current.selId = null; setSel(null); } }}>Borrar</button>}
          <button onClick={() => { ref.current.selId = null; setSel(null); }}>Cerrar</button>
        </div>
        {edita && sel.tipo !== 'punto' && <p style={{ fontSize: 12 }}>Arrastrá las esquinas (puntos blancos) o los puntos del medio de cada lado para doblar el borde. Doble toque en una esquina la elimina.</p>}
      </aside>}
    </div>
  </div>;
}
