import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle, AlertCircle, Settings, Database, Building2, BarChart3, ShieldCheck, Stethoscope, UserCog, Users, Settings2, Sliders } from 'lucide-react';
import { usePresupuestos, useUpsertPresupuesto, useSinEntidadDiagnostico } from '../../api/reportes.js';
import type { Presupuesto } from '../../api/reportes.js';
import TabEntidades from './TabEntidades.js';
import TabDiagnostico from './TabDiagnostico.js';
import TabSinEntidad from './TabSinEntidad.js';
import TabServicios from './TabServicios.js';
import TabProfesionales from './TabProfesionales.js';
import Conectores from './Conectores.js';
import Usuarios from './Usuarios.js';
import CapacidadConfig from './CapacidadConfig.js';
import ReglaHonorarios from './ReglaHonorarios.js';
import { HelpButton } from '../../help/HelpButton.js';

// ─── Tab type ─────────────────────────────────────────────────────────────────

type ConfigTab =
  | 'entidades' | 'profesionales' | 'servicios' | 'presupuestos'
  | 'diagnostico' | 'sin-entidad'
  | 'usuarios' | 'honorarios'
  | 'capacidad' | 'fuentes';

/** Qué artículo de ayuda corresponde a cada pestaña. */
const AYUDA_POR_TAB: Record<string, string> = {
  entidades: 'config-catalogos',
  profesionales: 'config-catalogos',
  servicios: 'config-catalogos',
  presupuestos: 'config-catalogos',
  diagnostico: 'config-catalogos',
  'sin-entidad': 'config-catalogos',
  usuarios: 'config-usuarios',
  honorarios: 'config-reglas',
  capacidad: 'capacidad',
  fuentes: 'config-fuentes',
};

// ─── Presupuestos helpers ─────────────────────────────────────────────────────

const MESES_ES = [
  '', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const COP_FMT = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

function fmtCOP(value: number): string {
  return COP_FMT.format(value);
}

function getYearOptions(): number[] {
  const current = new Date().getFullYear();
  return [current - 2, current - 1, current, current + 1, current + 2];
}

// ─── Month Row ────────────────────────────────────────────────────────────────

interface MonthCardProps {
  mes: number;
  anio: number;
  current: Presupuesto | undefined;
  /**
   * Monto copiado del año anterior, aún SIN guardar. Mientras exista, la fila no se
   * autoguarda al salir del campo: solo se guarda con el botón «Guardar» del aviso.
   */
  borrador?: string;
  onBorrador?: (valor: string) => void;
}

function MonthRow({ mes, anio, current, borrador, onBorrador }: MonthCardProps): React.ReactElement {
  const upsert = useUpsertPresupuesto();
  const [monto, setMonto] = useState(current ? String(current.monto) : '');
  const [notas, setNotas] = useState(current?.notas ?? '');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    setMonto(current ? String(current.monto) : '');
    setNotas(current?.notas ?? '');
  }, [current?.monto, current?.notas]);

  const enBorrador = borrador !== undefined;

  async function save(): Promise<void> {
    if (enBorrador) return;
    const montoNum = parseInt(monto.replace(/\D/g, ''), 10) || 0;
    const notasTrimmed = notas.trim();
    if (montoNum === (current?.monto ?? 0) && notasTrimmed === (current?.notas ?? '')) return;
    setStatus('saving');
    try {
      await upsert.mutateAsync({ anio, mes, monto: montoNum, notas: notasTrimmed || undefined });
      setStatus('saved');
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setStatus('idle'), 2000);
    } catch {
      setStatus('error');
    }
  }

  const montoMostrado = enBorrador ? borrador : monto;
  const montoNum = parseInt(montoMostrado.replace(/\D/g, ''), 10) || 0;
  const isSet = montoNum > 0 || (current?.monto ?? 0) > 0;
  const cambiado = enBorrador && montoNum !== (current?.monto ?? 0);

  return (
    <tr className="presup-row">
      <td className={`presup-mes${isSet ? '' : ' presup-mes--unset'}`}>{MESES_ES[mes]}</td>
      <td className="presup-monto-cell">
        <input
          type="number"
          className="presup-input"
          value={montoMostrado}
          min={0}
          step={100000}
          placeholder="0"
          style={cambiado ? { background: '#fef9c3' } : undefined}
          onChange={(e) => {
            setStatus('idle');
            if (enBorrador) onBorrador?.(e.target.value); else setMonto(e.target.value);
          }}
          onBlur={() => void save()}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
      </td>
      <td className="presup-notas-cell">
        <input
          type="text"
          className="presup-input presup-input--notas"
          value={notas}
          maxLength={100}
          readOnly={enBorrador}
          placeholder="Notas opcionales…"
          onChange={(e) => { setStatus('idle'); setNotas(e.target.value); }}
          onBlur={() => void save()}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
      </td>
      <td className="presup-status-cell">
        {status === 'saving' && <Loader2 size={13} className="spin" style={{ color: '#3b82f6' }} />}
        {status === 'saved'  && <CheckCircle size={13} style={{ color: '#10b981' }} />}
        {status === 'error'  && <AlertCircle size={13} style={{ color: '#ef4444' }} />}
        {cambiado && <span title="Copiado, sin guardar" style={{ color: '#a16207', fontSize: 11, whiteSpace: 'nowrap' }}>sin guardar</span>}
        {status === 'idle' && isSet && !cambiado && <CheckCircle size={13} style={{ color: '#10b981', opacity: 0.4 }} />}
      </td>
    </tr>
  );
}

// ─── Presupuestos tab ─────────────────────────────────────────────────────────

function TabPresupuestos(): React.ReactElement {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const yearOptions = getYearOptions();
  const { data: presupuestos, isLoading, isError } = usePresupuestos();
  const upsert = useUpsertPresupuesto();

  // Montos copiados del año anterior, SIN guardar: se revisan y se guardan con el botón del aviso.
  const [copia, setCopia] = useState<{ origen: number; destino: number; montos: Record<number, string> } | null>(null);
  const [estadoCopia, setEstadoCopia] = useState<'idle' | 'saving' | 'error'>('idle');
  const borradorActivo = copia !== null && copia.destino === selectedYear ? copia : null;

  const byMonthKey = React.useMemo(() => {
    const map = new Map<string, Presupuesto>();
    if (presupuestos) {
      for (const p of presupuestos) map.set(`${p.anio}-${p.mes}`, p);
    }
    return map;
  }, [presupuestos]);

  const totalPresupuestado = Array.from({ length: 12 }, (_, i) => i + 1)
    .reduce((sum, mes) => sum + (byMonthKey.get(`${selectedYear}-${mes}`)?.monto ?? 0), 0);

  const totalAnioAnterior = Array.from({ length: 12 }, (_, i) => i + 1)
    .reduce((sum, mes) => sum + (byMonthKey.get(`${selectedYear - 1}-${mes}`)?.monto ?? 0), 0);

  // Rellena los 12 campos con lo del año anterior. NO guarda: el usuario revisa y guarda.
  // Un mes sin presupuesto el año anterior conserva lo que ya tenía, no se pisa con 0.
  function copiarAnioAnterior(): void {
    const montos: Record<number, string> = {};
    for (let mes = 1; mes <= 12; mes++) {
      const previo = byMonthKey.get(`${selectedYear - 1}-${mes}`)?.monto ?? 0;
      const actual = byMonthKey.get(`${selectedYear}-${mes}`)?.monto ?? 0;
      montos[mes] = String(previo > 0 ? previo : actual);
    }
    setEstadoCopia('idle');
    setCopia({ origen: selectedYear - 1, destino: selectedYear, montos });
  }

  async function guardarCopia(): Promise<void> {
    if (!borradorActivo) return;
    setEstadoCopia('saving');
    try {
      for (let mes = 1; mes <= 12; mes++) {
        const actual = byMonthKey.get(`${selectedYear}-${mes}`);
        const monto = parseInt((borradorActivo.montos[mes] ?? '').replace(/\D/g, ''), 10) || 0;
        if (monto === (actual?.monto ?? 0)) continue;
        await upsert.mutateAsync({ anio: selectedYear, mes, monto, notas: actual?.notas || undefined });
      }
      setCopia(null);
      setEstadoCopia('idle');
    } catch {
      setEstadoCopia('error');
    }
  }

  if (isError) {
    return (
      <div className="reportes-error">
        <AlertCircle size={16} />
        Error al cargar los presupuestos. Reintente recargando la página.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="page-loading">
        <Loader2 size={32} className="spin" style={{ color: '#3b82f6' }} />
        <p style={{ color: '#64748b' }}>Cargando presupuestos…</p>
      </div>
    );
  }

  return (
    <div>
      <div className="presup-header">
        <div className="config-year-selector">
          <label className="form-label" htmlFor="year-select">Año</label>
          <select
            id="year-select"
            className="form-input form-select config-year-select"
            value={selectedYear}
            onChange={(e) => { setSelectedYear(Number(e.target.value)); setCopia(null); setEstadoCopia('idle'); }}
          >
            {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <button
          type="button"
          className="btn btn--secondary"
          data-testid="presup-copiar"
          disabled={totalAnioAnterior <= 0 || estadoCopia === 'saving'}
          onClick={copiarAnioAnterior}
          title={totalAnioAnterior <= 0 ? `No hay presupuesto cargado en ${selectedYear - 1}` : undefined}
        >
          Copiar del año anterior
        </button>
        {totalAnioAnterior <= 0 && (
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>
            No hay presupuesto cargado en {selectedYear - 1}: no hay qué copiar.
          </span>
        )}
        {totalPresupuestado > 0 && (
          <span className="presup-total-badge">
            Total {selectedYear}: <strong>{fmtCOP(totalPresupuestado)}</strong>
          </span>
        )}
      </div>

      {borradorActivo && (
        <div
          data-testid="presup-copia-aviso"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px',
            margin: '12px 0', padding: '10px 14px', background: '#fef9c3', border: '1px solid #fde047',
            borderRadius: '8px', fontSize: '13px', color: '#713f12',
          }}
        >
          <span>
            <strong>Copiados de {borradorActivo.origen}: revisa los montos y guarda.</strong>{' '}
            Todavía no se ha guardado nada.
            {estadoCopia === 'error' && <span style={{ color: '#b91c1c' }}> Error al guardar: intenta de nuevo.</span>}
          </span>
          <span style={{ display: 'flex', gap: '6px' }}>
            <button type="button" className="btn btn--primary" data-testid="presup-copia-guardar"
              disabled={estadoCopia === 'saving'} onClick={() => void guardarCopia()}>
              {estadoCopia === 'saving' ? 'Guardando…' : `Guardar presupuesto ${borradorActivo.destino}`}
            </button>
            <button type="button" className="btn btn--ghost" disabled={estadoCopia === 'saving'}
              onClick={() => { setCopia(null); setEstadoCopia('idle'); }}>
              Descartar
            </button>
          </span>
        </div>
      )}

      <div className="table-scroll">
      <table className="presup-table">
        <thead>
          <tr>
            <th>Mes</th>
            <th>Presupuesto (COP)</th>
            <th>Notas</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 12 }, (_, i) => i + 1).map((mes) => (
            <MonthRow
              key={`${selectedYear}-${mes}`}
              mes={mes}
              anio={selectedYear}
              current={byMonthKey.get(`${selectedYear}-${mes}`)}
              borrador={borradorActivo?.montos[mes]}
              onBorrador={(v) => setCopia((c) => (c ? { ...c, montos: { ...c.montos, [mes]: v } } : c))}
            />
          ))}
        </tbody>
        {totalPresupuestado > 0 && (
          <tfoot>
            <tr className="presup-row presup-row--total">
              <td className="presup-total-label">Total</td>
              <td className="presup-monto-cell">
                <input readOnly className="presup-input presup-input--total" value={fmtCOP(totalPresupuestado)} />
              </td>
              <td /><td />
            </tr>
          </tfoot>
        )}
      </table>
      </div>

      <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px' }}>
        Tab o Enter para pasar al siguiente campo · Los cambios se guardan automáticamente al salir del campo
      </p>
    </div>
  );
}

// ─── Nav section structure ────────────────────────────────────────────────────

interface NavSection {
  label: string;
  items: Array<{
    id: ConfigTab;
    label: string;
    icon: React.ReactNode;
    badge?: React.ReactNode;
    danger?: boolean;
  }>;
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function Configuracion(): React.ReactElement {
  // `?tab=presupuestos` abre esa pestaña (enlace desde «Sin presupuesto cargado»).
  const [searchParams] = useSearchParams();
  const tabInicial = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<ConfigTab>(
    tabInicial !== null && tabInicial in AYUDA_POR_TAB ? (tabInicial as ConfigTab) : 'entidades',
  );

  // La ayuda de esta pantalla depende de la pestaña: no es lo mismo estar en
  // Usuarios que en Fuentes de datos.
  const articuloAyuda = AYUDA_POR_TAB[activeTab] ?? 'config-catalogos';

  // En móvil el menú es una barra horizontal desplazable: la pestaña activa se centra para que siempre quede visible.
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const activo = nav?.querySelector<HTMLElement>('.config-nav-item--active');
    if (!nav || !activo || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: activo.offsetLeft - (nav.clientWidth - activo.offsetWidth) / 2 });
  }, [activeTab]);

  const now = new Date();
  // Ventana de 2 meses (actual + anterior), no solo hoy: un cargue mal clasificado del mes
  // pasado tiene que encender este aviso apenas ocurra, sin depender de que alguien recuerde
  // revisar el mes exacto en la pestaña Sin Entidad después de cada sincronización.
  const inicioVentana = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const finVentana = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  const fmtFecha = (d: Date): string => d.toISOString().slice(0, 10);
  const { data: sinEntidadData } = useSinEntidadDiagnostico(
    now.getMonth() + 1, now.getFullYear(),
    fmtFecha(inicioVentana), fmtFecha(finVentana),
  );
  const hasSinEntidad = (sinEntidadData?.length ?? 0) > 0;

  const NAV_SECTIONS: NavSection[] = [
    {
      label: 'Datos',
      items: [
        { id: 'entidades',     label: 'Entidades',       icon: <Building2 size={14} /> },
        { id: 'profesionales', label: 'Profesionales',    icon: <UserCog size={14} /> },
        { id: 'servicios',     label: 'Procedimientos',   icon: <Stethoscope size={14} /> },
        { id: 'presupuestos',  label: 'Presupuestos',     icon: <BarChart3 size={14} /> },
      ],
    },
    {
      label: 'Calidad',
      items: [
        { id: 'diagnostico',  label: 'Diagnóstico',  icon: <ShieldCheck size={14} /> },
        {
          id: 'sin-entidad',
          label: 'Sin Entidad',
          icon: <AlertCircle size={14} />,
          badge: hasSinEntidad ? (
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#dc2626', display: 'inline-block', marginLeft: 2 }} />
          ) : undefined,
        },
      ],
    },
    {
      label: 'Administración',
      items: [
        { id: 'usuarios',   label: 'Usuarios',           icon: <Users size={14} /> },
        { id: 'honorarios', label: 'Reglas Honorarios',  icon: <Sliders size={14} /> },
      ],
    },
    {
      label: 'Sistema',
      items: [
        { id: 'capacidad', label: 'Cap. Instalada', icon: <Settings2 size={14} /> },
        { id: 'fuentes',   label: 'Fuentes de datos', icon: <Database size={14} />, danger: true },
      ],
    },
  ];

  return (
    <div className="page">
      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Settings size={22} />
            Configuración
          </h1>
          <p className="page-subtitle">Parámetros del sistema · Datos · Usuarios · Fuentes</p>
        </div>
        <HelpButton articulo={articuloAyuda} />
      </div>

      <div className="config-layout">
        {/* ── Left navigation ─────────────────────────────────────────────── */}
        <nav className="config-nav" ref={navRef} aria-label="Secciones de configuración">
          {NAV_SECTIONS.map((section) => (
            <div key={section.label}>
              <div className="config-nav-section-label">{section.label}</div>
              {section.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={[
                    'config-nav-item',
                    activeTab === item.id ? 'config-nav-item--active' : '',
                    item.danger ? 'config-nav-item--danger' : '',
                  ].filter(Boolean).join(' ')}
                  aria-current={activeTab === item.id ? 'page' : undefined}
                  onClick={() => setActiveTab(item.id)}
                >
                  {item.icon}
                  {item.label}
                  {item.badge}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* ── Content ──────────────────────────────────────────────────────── */}
        <div className="config-main">
          {activeTab === 'entidades'     && <TabEntidades />}
          {activeTab === 'profesionales' && <TabProfesionales />}
          {activeTab === 'servicios'     && <TabServicios />}
          {activeTab === 'presupuestos'  && <TabPresupuestos />}
          {activeTab === 'diagnostico'   && <TabDiagnostico />}
          {activeTab === 'sin-entidad'   && <TabSinEntidad />}
          {activeTab === 'usuarios'      && <Usuarios />}
          {activeTab === 'honorarios'    && <ReglaHonorarios />}
          {activeTab === 'capacidad'     && <CapacidadConfig />}
          {activeTab === 'fuentes'       && <Conectores />}
        </div>
      </div>
    </div>
  );
}
