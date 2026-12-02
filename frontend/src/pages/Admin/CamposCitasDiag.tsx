import React, { useState } from 'react';
import { Loader2, AlertCircle, Search, Copy, Check } from 'lucide-react';
import { useRevisarCamposCitas, type CamposCitasResultado, type EstadoCamposCitas, type RutaCampoCita } from '../../api/reportes.js';

const NUM = new Intl.NumberFormat('es-CO');

const ESTADOS: Array<{ valor: EstadoCamposCitas; texto: string }> = [
  { valor: 'I', texto: 'I · Incumplidas' },
  { valor: 'C', texto: 'C · Cumplidas' },
  { valor: 'P', texto: 'P · Pendientes' },
];

/** Mensaje del servidor (409 «sincronización en curso», 502 de Medifolios…) o uno por omisión. */
function mensajeDe(err: unknown, porOmision: string): string {
  const m = (err as { response?: { data?: { message?: unknown } } } | null)?.response?.data?.message;
  return typeof m === 'string' && m ? m : porOmision;
}

/** Último segmento del nombre de la ruta (`motivo.nombre` → `nombre`, `obs[]` → `obs`). */
const ultimo = (ruta: string): string => (ruta.split('.').pop() ?? ruta).replace(/\[\]$/, '');

/**
 * ¿Hay indicios de reprogramación? Sí si algún texto coincide con «reprogramada»,
 * «reagendada», «aplazada»… o si hay un campo (no sensible, con valores) llamado
 * repro*, cancel* o motivo*.
 */
export function posibleReprogramacion(r: CamposCitasResultado): { si: boolean; razones: string[] } {
  const razones: string[] = [];
  for (const c of r.coincidenciasReprogramacion) {
    razones.push(`Texto de reprogramación en «${c.ruta}» (${NUM.format(c.filas)} filas)`);
  }
  for (const f of r.rutas) {
    if (!f.sensible && f.conValor > 0 && /repro|cancel|motivo/i.test(ultimo(f.ruta))) {
      razones.push(`Campo «${f.ruta}» presente con valor en ${NUM.format(f.conValor)} filas`);
    }
  }
  return { si: razones.length > 0, razones };
}

const valoresTexto = (f: RutaCampoCita): string => {
  if (f.sensible) return 'sensible (sin valores)';
  if (f.valores) return f.valores.map((v) => `${v.valor} (${v.filas})`).join(', ');
  if (f.distintos !== undefined) return `${f.distintos} valores distintos`;
  return '';
};

/** Texto plano para pegar en un mensaje. Solo lleva lo que el servidor envió (nunca valores sensibles). */
export function textoResultado(r: CamposCitasResultado): string {
  const p = posibleReprogramacion(r);
  const lineas = [
    `Campos de /citas/listar · estado ${r.estado} · ${r.rango.desde} a ${r.rango.hasta} · ${r.totalFilas} filas · ${r.ejecutadoEn}`,
    `Posible reprogramación: ${p.si ? 'sí' : 'no'}`,
    ...p.razones.map((x) => `  - ${x}`),
    '',
    'ruta | presente | con valor | tipo | valores',
    ...r.rutas.map((f) => `${f.ruta} | ${f.filas}/${r.totalFilas} | ${f.conValor} | ${f.tipos.join('/')} | ${valoresTexto(f)}`),
  ];
  return lineas.join('\n');
}

/**
 * Diagnóstico de campos de citas (solo ADMIN): qué campos trae Medifolios en una muestra de
 * citas, para saber si distingue «reprogramada» de «incumplida». Hace UNA petición por clic.
 * El servidor no envía valores de pacientes ni texto libre: solo presencia, conteo y tipo.
 */
export default function CamposCitasDiag(): React.ReactElement {
  const [estado, setEstado] = useState<EstadoCamposCitas>('I');
  const [copiado, setCopiado] = useState(false);
  const revisar = useRevisarCamposCitas();
  const r = revisar.data;
  const posible = r ? posibleReprogramacion(r) : null;

  async function copiar(): Promise<void> {
    if (!r) return;
    try {
      await navigator.clipboard.writeText(textoResultado(r));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <div data-testid="campos-citas">
      <h4 style={{ margin: '16px 0 4px' }}>Campos que trae Medifolios en las citas</h4>
      <p style={{ color: '#64748b', fontSize: 12, margin: '0 0 8px' }}>
        Lee una sola página de citas (hasta 100) y lista los campos de la respuesta, para saber si Medifolios distingue una cita
        reprogramada de una incumplida. Solo se muestran valores de campos de estado, motivo, origen y similares; de pacientes
        y textos libres solo se cuenta cuántas filas los traen.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <select
          value={estado} onChange={(e) => setEstado(e.target.value as EstadoCamposCitas)}
          disabled={revisar.isPending} data-testid="campos-estado" aria-label="Estado de las citas a revisar"
          style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #cbd5e1', fontSize: 13 }}
        >
          {ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{e.texto}</option>)}
        </select>
        <button
          type="button" className="btn btn--secondary btn--sm" data-testid="btn-campos-citas"
          disabled={revisar.isPending} onClick={() => revisar.mutate(estado)}
        >
          {revisar.isPending ? <Loader2 size={14} className="spin" /> : <Search size={14} />} Revisar campos de citas
        </button>
        {r && (
          <button type="button" className="btn btn--secondary btn--sm" data-testid="btn-copiar-campos" onClick={() => void copiar()}>
            {copiado ? <Check size={14} /> : <Copy size={14} />} {copiado ? 'Copiado' : 'Copiar resultado'}
          </button>
        )}
      </div>

      {revisar.isError && (
        <div className="entidades-config-banner" data-testid="campos-error" style={{ background: '#fef2f2', borderColor: '#fca5a5', color: '#991b1b', marginTop: 8 }}>
          <AlertCircle size={14} /><span>{mensajeDe(revisar.error, 'No se pudo revisar los campos de las citas.')}</span>
        </div>
      )}

      {r && posible && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>
            Estado {r.estado} · {r.rango.desde} a {r.rango.hasta} · {NUM.format(r.totalFilas)} filas leídas
          </div>
          <p data-testid="campos-posible" style={{ margin: '0 0 4px', fontWeight: 600, color: posible.si ? '#166534' : '#92400e' }}>
            Posible reprogramación: {posible.si ? 'sí' : 'no'}
          </p>
          {posible.razones.length > 0 && (
            <ul style={{ margin: '0 0 8px', paddingLeft: 18, fontSize: 12, color: '#475569' }}>
              {posible.razones.map((x) => <li key={x}>{x}</li>)}
            </ul>
          )}
          {r.totalFilas === 0 ? (
            <p style={{ color: '#64748b', fontSize: 13 }}>Medifolios no devolvió citas en ese rango; prueba con otro estado.</p>
          ) : (
            <div className="tabla-entidades-wrapper">
              <table className="tabla-entidades-table" data-testid="tabla-campos-citas" style={{ fontSize: 13 }}>
                <thead>
                  <tr>
                    <th className="tabla-entidades-th">Campo</th>
                    <th className="tabla-entidades-th" style={{ textAlign: 'right' }}>Presente en</th>
                    <th className="tabla-entidades-th" style={{ textAlign: 'right' }}>Con valor</th>
                    <th className="tabla-entidades-th">Tipo</th>
                    <th className="tabla-entidades-th">Valores</th>
                  </tr>
                </thead>
                <tbody>
                  {r.rutas.map((f) => (
                    <tr key={f.ruta} className="tabla-entidades-tr">
                      <td className="tabla-entidades-td"><code>{f.ruta}</code></td>
                      <td className="tabla-entidades-td" style={{ textAlign: 'right' }}>{NUM.format(f.filas)} de {NUM.format(r.totalFilas)}</td>
                      <td className="tabla-entidades-td" style={{ textAlign: 'right' }}>{NUM.format(f.conValor)}</td>
                      <td className="tabla-entidades-td">{f.tipos.join(' / ')}</td>
                      <td className="tabla-entidades-td" style={{ color: f.sensible ? '#94a3b8' : undefined }}>{valoresTexto(f)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
