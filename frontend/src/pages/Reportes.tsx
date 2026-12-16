import React, { useMemo, useRef, useState } from 'react';
import { RefreshCw, DollarSign, BarChart2, Users, Target, Award, X, Lock, AlertTriangle, CheckCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartTooltip,
  ResponsiveContainer, Cell, ReferenceLine, CartesianGrid,
} from 'recharts';
import { useKpis, useEntidades, useCumplimientoSemanal, useDiasSemana, useTendenciaAnio, useServicios, useAgenda, useIncumplidas, useMesesDisponibles, invalidarReportes } from '../api/reportes.js';
import { useQueryClient } from '@tanstack/react-query';
import type { DiaSemanaRow, EntidadRow, SemanaRow, TendenciaRow, AgendaEntidad } from '../api/reportes.js';
import KpiCard from '../components/widgets/KpiCard.js';
import SinPresupuesto from '../components/widgets/SinPresupuesto.js';
import KpiIncumplidas from '../components/widgets/KpiIncumplidas.js';
import ChartCumplimiento from '../components/widgets/ChartCumplimiento.js';
import ChartMixPagador from '../components/widgets/ChartMixPagador.js';
import TablaEntidades, { claveEntidad, type IncumplidasTabla, type IncumplidasFila } from '../components/widgets/TablaEntidades.js';
import TablaServicios from '../components/widgets/TablaServicios.js';
import { tipoLabel } from '../components/widgets/tipoLabel.js';
import ResumenComparativo from '../components/widgets/ResumenComparativo.js';
import { periodoConAgenda, agendaPorDiaSemana, completarDiasConAgenda, mesesParaSelector, avisoAgendaFueraDeHorizonte } from '../components/widgets/agenda.js';
import { PROYECCION_AGENDA } from '../config/features.js';
import ChartCumplimientoMensual from '../components/widgets/ChartCumplimientoMensual.js';
import { ExportButton } from '../export/index.js';
import { HelpButton } from '../help/HelpButton.js';
import { buildReportesDoc } from '../export/docs/reportesDoc.js';
import { buildDetalleDoc } from '../export/docs/pacientesDoc.js';
import { fetchDetalleAtenciones } from '../api/pacientes.js';

// ─── Month selector helper ────────────────────────────────────────────────────

const MESES_ES = [
  '', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const DIA_NOMBRES: Record<number, string> = {
  1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes',
};

interface MesAnio {
  mes: number;
  anio: number;
  label: string;
  /** Mes sin atenciones que se ofrece solo porque ya tiene citas agendadas. */
  futuro?: boolean;
}

function etiquetaMes(mes: number, anio: number): string {
  return `${MESES_ES[mes]} ${anio}`;
}

/**
 * Meses a ofrecer mientras el servidor aún no ha contestado.
 *
 * Es solo un relleno para que el selector nunca aparezca vacío: la lista buena
 * es la de `useMesesDisponibles`, que mira los datos reales. Esta se calcula
 * desde la fecha del navegador y por tanto puede ofrecer meses sin nada.
 */
function mesesDeRespaldo(): MesAnio[] {
  const now = new Date();
  const list: MesAnio[] = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mes = d.getMonth() + 1;
    const anio = d.getFullYear();
    list.push({ mes, anio, label: etiquetaMes(mes, anio) });
  }
  return list;
}

const MESES_CORTO = ['', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/**
 * El mismo día un año antes, para comparar «lo que va del año» con «lo que iba
 * el año pasado a esta fecha».
 *
 * Se compara el MISMO tramo y no el año anterior completo: diez meses contra
 * doce favorecerían al viejo y darían un «crecimiento» negativo que no existe.
 * El 29 de febrero se recorta al último día de febrero del año anterior.
 */
function desplazarUnAnio(fecha: string): string {
  const [y, m, d] = fecha.split('-').map(Number) as [number, number, number];
  const diasDelMes = new Date(y - 1, m, 0).getDate();
  return `${y - 1}-${String(m).padStart(2, '0')}-${String(Math.min(d, diasDelMes)).padStart(2, '0')}`;
}

/** «Ene–Nov 2026» para un tramo dentro de un mismo año. */
function etiquetaTramo(inicio: string, fin: string): string {
  const [, mi, di] = inicio.split('-').map(Number) as [number, number, number];
  const [yf, mf, df] = fin.split('-').map(Number) as [number, number, number];
  // Un año calendario completo se llama por su número.
  if (mi === 1 && di === 1 && mf === 12 && df === 31) return String(yf);
  return mi === mf ? `${MESES_CORTO[mf]} ${yf}` : `${MESES_CORTO[mi]}–${MESES_CORTO[mf]} ${yf}`;
}

/** Posición de un mes concreto dentro de la lista, o -1. */
function indiceDeMes(lista: MesAnio[], mes: number, anio: number): number {
  return lista.findIndex((m) => m.mes === mes && m.anio === anio);
}

/**
 * Variación porcentual entre dos cifras.
 *
 * Devuelve `null` cuando la base es cero: "creció un ∞ %" no dice nada, y
 * mostrar 100 % sería mentir sobre un mes que partía de cero.
 */
function variacionPct(actual: number, base: number): number | null {
  if (base === 0) return null;
  return ((actual - base) / base) * 100;
}

// ─── Filter types & helpers ───────────────────────────────────────────────────

type FilterMode = 'mes' | 'anio' | 'rango';


// Use LOCAL calendar date — toISOString() converts to UTC and shifts the day
// when the client is in a negative-offset timezone (Colombia = UTC-5).
function fmt(d: Date): string {
  const y  = d.getFullYear();
  const m  = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

// dia_num (1=Mon…5=Fri) → MySQL DAYOFWEEK (2=Mon…6=Fri)
function toMysqlDow(diaNum: number): number {
  return diaNum + 1;
}

function getPreset(preset: string): { start: string; end: string } {
  const today = new Date();
  switch (preset) {
    case 'hoy':
      return { start: fmt(today), end: fmt(today) };
    case 'ayer': {
      const ayer = new Date(today);
      ayer.setDate(today.getDate() - 1);
      return { start: fmt(ayer), end: fmt(ayer) };
    }
    case 'semana': {
      const dow = today.getDay();
      const mon = new Date(today);
      mon.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      return { start: fmt(mon), end: fmt(sun) };
    }
    case 'semana_pasada': {
      const dow = today.getDay();
      const daysToLastMon = (dow === 0 ? 6 : dow - 1) + 7;
      const lastMon = new Date(today);
      lastMon.setDate(today.getDate() - daysToLastMon);
      const lastSun = new Date(lastMon);
      lastSun.setDate(lastMon.getDate() + 6);
      return { start: fmt(lastMon), end: fmt(lastSun) };
    }
    case '7dias': {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      return { start: fmt(start), end: fmt(today) };
    }
    case '30dias': {
      const start = new Date(today);
      start.setDate(today.getDate() - 29);
      return { start: fmt(start), end: fmt(today) };
    }
    default:
      return { start: '', end: '' };
  }
}

function getCurrentMonthRange(): { start: string; end: string } {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDay  = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { start: fmt(firstDay), end: fmt(lastDay) };
}

function countWorkingDaysInRange(start: string, end: string): number {
  let count = 0;
  const cur = new Date(start + 'T00:00:00Z');
  const endDate = new Date(end + 'T00:00:00Z');
  while (cur <= endDate) {
    const dow = cur.getUTCDay();
    if (dow >= 1 && dow <= 5) count++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return count;
}

// ─── Días de semana mini card ─────────────────────────────────────────────────

interface DiasSemanaMiniProps {
  /** Valor agendado por día de la semana (1 = lunes). Se apila sobre lo facturado. */
  agenda?: Map<number, number>;
  /** Periodo con el que comparar; se dibuja como segunda barra de cada día. */
  comparado?: { label: string; rows: DiaSemanaRow[] } | null;
  label?: string;
  rows: DiaSemanaRow[];
  selectedDia: number | null;
  onDayClick: (diaNum: number) => void;
}

function DiasSemanaMini({ rows: filasServidor, selectedDia, onDayClick, comparado, label, agenda }: DiasSemanaMiniProps): React.ReactElement {
  // Los días que solo tienen agenda (nada facturado aún) se añaden: el servidor
  // solo devuelve días con facturación.
  const rows = agenda ? completarDiasConAgenda(filasServidor, agenda) : filasServidor;
  // El comparado se casa por día de la semana (lunes con lunes). Se funde en las
  // mismas filas para que el gráfico tenga un solo conjunto de datos.
  const compPorDia = new Map((comparado?.rows ?? []).map((r) => [r.dia_num, r.total]));
  const datos = rows.map((r) => ({ ...r, comparado: compPorDia.get(r.dia_num) ?? 0, agendado: agenda?.get(r.dia_num) ?? 0 }));
  const maxVal = Math.max(...rows.map((r) => r.total + (agenda?.get(r.dia_num) ?? 0)), ...(comparado?.rows ?? []).map((r) => r.total), 1);
  // El realce del «mejor día» se decide por lo FACTURADO: con la agenda sumada,
  // el día más alto sería el de más citas por atender y ninguno quedaría resaltado.
  const maxFact = Math.max(...rows.map((r) => r.total), 1);
  const fmtShort = (n: number): string =>
    n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : `$${(n / 1_000).toFixed(0)}K`;

  function getBarColor(r: DiaSemanaRow): string {
    if (selectedDia !== null) {
      return r.dia_num === selectedDia ? '#1d4ed8' : '#bfdbfe';
    }
    const isMax = r.total === maxFact;
    return isMax ? '#2563eb' : '#93c5fd';
  }

  return (
    <div className="kpi-card kpi-card--blue" style={{ cursor: 'default' }}>
      <div className="kpi-card-header" style={{ justifyContent: 'space-between' }}>
        <span className="kpi-card-title">Facturado por día</span>
        {selectedDia !== null && (
          <span style={{ fontSize: '0.65rem', color: '#2563eb', fontWeight: 600 }}>
            {DIA_NOMBRES[selectedDia]}
          </span>
        )}
      </div>
      <ResponsiveContainer width="100%" height={110}>
        <BarChart
          data={datos}
          margin={{ top: 4, right: 4, left: 4, bottom: 0 }}
          barCategoryGap="20%"
          onClick={(payload) => {
            if (payload?.activePayload?.[0]) {
              const diaNum = (payload.activePayload[0].payload as DiaSemanaRow).dia_num;
              onDayClick(diaNum);
            }
          }}
          style={{ cursor: 'pointer' }}
        >
          <XAxis
            dataKey="dia"
            tickFormatter={(v: string) => v.slice(0, 3)}
            tick={{ fontSize: 10, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide domain={[0, maxVal * 1.15]} />
          {/* Trama: lo agendado aún no se atendió, así que no puede verse sólido ni parecerse a lo facturado. */}
          {agenda && (
            <defs>
              <pattern id="trama-agendado-mini" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="6" height="6" fill="#e0e7ff" />
                <line x1="0" y1="0" x2="0" y2="6" stroke="#818cf8" strokeWidth="2.5" />
              </pattern>
            </defs>
          )}
          <RechartTooltip
            formatter={(val: number, name: string) => [fmtShort(val), name]}
            contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e2e8f0' }}
            cursor={{ fill: '#f1f5f9' }}
          />
          {comparado && (
            <Bar dataKey="comparado" name={comparado.label} fill="#c7d2fe" radius={[3, 3, 0, 0]} />
          )}
          <Bar dataKey="total" stackId={agenda ? 'actual' : undefined} name={label ?? 'Total'} radius={agenda ? [0, 0, 0, 0] : [3, 3, 0, 0]}>
            {rows.map((r) => (
              <Cell key={r.dia_num} fill={getBarColor(r)} />
            ))}
          </Bar>
          {agenda && (
            <Bar dataKey="agendado" stackId="actual" name="Agendado" fill="url(#trama-agendado-mini)" stroke="#818cf8" strokeWidth={1} radius={[3, 3, 0, 0]} />
          )}
        </BarChart>
      </ResponsiveContainer>
      <p style={{ fontSize: '0.62rem', color: '#94a3b8', textAlign: 'center', marginTop: 2 }}>
        Haz clic en un día para filtrar
      </p>
    </div>
  );
}

// ─── Facturado por mes (annual view) ─────────────────────────────────────────

interface FacturadoPorMesProps {
  rows: TendenciaRow[];
}

function FacturadoPorMes({ rows }: FacturadoPorMesProps): React.ReactElement {
  const maxVal = Math.max(...rows.map((r) => r.total), 1);
  const fmtShort = (n: number): string =>
    n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : `$${(n / 1_000).toFixed(0)}K`;

  return (
    <div className="kpi-card kpi-card--blue" style={{ cursor: 'default' }}>
      <div className="kpi-card-header">
        <span className="kpi-card-title">Facturado por mes</span>
      </div>
      <ResponsiveContainer width="100%" height={110}>
        <BarChart data={rows} margin={{ top: 4, right: 4, left: 4, bottom: 0 }} barCategoryGap="20%">
          <XAxis
            dataKey="mes"
            tickFormatter={(v: string) => v.split(' ')[0] ?? v}
            tick={{ fontSize: 10, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis hide domain={[0, maxVal * 1.15]} />
          <RechartTooltip
            formatter={(val: number) => [fmtShort(val), 'Total']}
            contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e2e8f0' }}
            cursor={{ fill: '#f1f5f9' }}
          />
          <Bar dataKey="total" radius={[3, 3, 0, 0]}>
            {rows.map((r) => (
              <Cell
                key={`${r.anio}-${r.mesIdx}`}
                fill={r.presupuesto > 0 && r.total >= r.presupuesto ? '#16a34a' : '#3b82f6'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p style={{ fontSize: '0.62rem', color: '#94a3b8', textAlign: 'center', marginTop: 2 }}>
        Verde = meta cumplida · Azul = en progreso / sin meta
      </p>
    </div>
  );
}

// El gráfico mensual del año vive en `components/widgets/ChartCumplimientoMensual`:
// ahora dibuja siempre enero–diciembre y admite un segundo año para comparar.

// ─── Cumplimiento diario (range mode) ────────────────────────────────────────

interface DiaCumpData { dia: string; total: number; pct: number }

function ChartCumplimientoDiario({
  rows: filasServidor,
  dailyTarget,
  agenda,
}: {
  rows: DiaSemanaRow[];
  dailyTarget: number;
  /** Valor agendado por día de la semana (1 = lunes). Se apila sobre lo facturado. */
  agenda?: Map<number, number>;
}): React.ReactElement {
  const rows = agenda ? completarDiasConAgenda(filasServidor, agenda) : filasServidor;
  const fmtMoney = (n: number): string =>
    n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : `$${(n / 1_000).toFixed(0)}K`;

  const data: DiaCumpData[] = rows.map((r) => ({
    dia:   r.dia.substring(0, 3),
    total: r.total,
    pct:   dailyTarget > 0 ? Math.round((r.total / dailyTarget) * 1000) / 10 : 0,
    agendado: agenda?.get(r.dia_num) ?? 0,
  }));

  function barColor(pct: number): string {
    if (!dailyTarget) return '#3b82f6';
    if (pct >= 100)   return '#22c55e';
    if (pct >= 80)    return '#f59e0b';
    return '#ef4444';
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 16, right: 24, left: 8, bottom: 0 }}>
        {agenda && (
          <defs>
            <pattern id="trama-agendado-dia" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="7" height="7" fill="#e0e7ff" />
              <line x1="0" y1="0" x2="0" y2="7" stroke="#818cf8" strokeWidth="3" />
            </pattern>
          </defs>
        )}
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="dia" tick={{ fontSize: 12, fill: '#64748b' }} />
        <YAxis
          tickFormatter={fmtMoney}
          tick={{ fontSize: 11, fill: '#64748b' }}
          width={54}
          domain={[0, 'auto']}
        />
        {dailyTarget > 0 && (
          <ReferenceLine
            y={dailyTarget}
            stroke="#6366f1"
            strokeDasharray="6 3"
            strokeWidth={2}
            label={{ value: `Meta ${fmtMoney(dailyTarget)}`, position: 'insideTopRight', fontSize: 10, fill: '#6366f1', dy: -4 }}
          />
        )}
        <RechartTooltip
          formatter={(val: number, name: string) => [fmtMoney(val), name === 'agendado' ? 'Agendado' : 'Facturado']}
          labelFormatter={(label: string) => {
            const row = data.find((d) => d.dia === label);
            return row && dailyTarget > 0
              ? `${label} · ${row.pct.toFixed(1)}% de meta`
              : label;
          }}
          contentStyle={{ fontSize: 11, borderRadius: 6, border: '1px solid #e2e8f0' }}
        />
        <Bar dataKey="total" stackId={agenda ? 'actual' : undefined} maxBarSize={64} name="Facturado">
          {data.map((entry, i) => (
            <Cell key={`cell-${i}`} fill={barColor(entry.pct)} />
          ))}
        </Bar>
        {agenda && (
          <Bar dataKey="agendado" stackId="actual" maxBarSize={64} name="agendado" fill="url(#trama-agendado-dia)" stroke="#818cf8" strokeWidth={1} radius={[3, 3, 0, 0]} />
        )}
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function KpiSkeleton(): React.ReactElement {
  return (
    <div className="kpi-card kpi-card--blue animate-pulse">
      <div className="kpi-skeleton-title" />
      <div className="kpi-skeleton-value" />
      <div className="kpi-skeleton-bar" />
    </div>
  );
}

function ChartSkeleton({ height = 300 }: { height?: number }): React.ReactElement {
  return <div className="animate-pulse bg-gray-200 rounded" style={{ height }} />;
}

// ─── Error state ──────────────────────────────────────────────────────────────

function ErrorState({ onRetry }: { onRetry: () => void }): React.ReactElement {
  return (
    <div className="reportes-error">
      <p>Error al cargar los datos.</p>
      <button type="button" className="btn btn--secondary" onClick={onRetry}>
        <RefreshCw size={14} />
        Reintentar
      </button>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function Reportes(): React.ReactElement {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmisiones = user?.rol === 'ADMISIONES';

  // Los meses vienen de los datos, no del calendario del navegador: así el
  // selector no ofrece meses vacíos y sí ofrece todo el historial, que es lo
  // que hace falta para comparar contra el mismo mes del año pasado.
  const mesesQ = useMesesDisponibles();
  // El servidor también manda los meses FUTUROS con agenda (`futuro: true`, sin
  // atenciones). Esos se ofrecen en el selector principal para ver lo agendado,
  // pero no son destino de comparación ni cuentan como año con datos.
  const mesesConFuturos: MesAnio[] = useMemo(() => {
    const dato = mesesQ.data;
    if (!dato || dato.length === 0) return mesesDeRespaldo();
    return dato.map((m) => ({ mes: m.mes, anio: m.anio, label: etiquetaMes(m.mes, m.anio), futuro: m.futuro === true }));
  }, [mesesQ.data]);
  // La lista COMPLETA de meses con datos sigue haciendo falta aunque el selector
  // no la muestre: el año anterior tiene que existir como destino de la comparación.
  const mesesTodos: MesAnio[] = useMemo(
    () => mesesConFuturos.filter((m) => !m.futuro),
    [mesesConFuturos],
  );

  // El selector principal ofrece todos los meses futuros con agenda más los 12 meses
  // reales más recientes (ventana móvil: no depende del año calendario, así el cambio
  // de año no esconde el histórico reciente).
  const meses: MesAnio[] = useMemo(
    () => mesesParaSelector(mesesConFuturos, mesesTodos),
    [mesesConFuturos, mesesTodos],
  );

  // El mes elegido se guarda por su VALOR, no por su posición: la lista llega
  // del servidor y cambia de tamaño al cargarse, así que un índice guardado
  // apuntaría a otro mes distinto en cuanto llegara la respuesta.
  const [mesElegido, setMesElegido] = useState<{ mes: number; anio: number } | null>(null);
  const selected: MesAnio = useMemo(() => {
    // ADMISIONES va siempre al mes EN CURSO, aunque todavía no tenga datos:
    // el servidor le impone ese periodo (`enforceAdmisionesPeriod`), así que
    // si aquí se eligiera "el mes más reciente con datos" el encabezado diría
    // un mes y las cifras serían de otro.
    if (isAdmisiones) {
      const hoy = new Date();
      const mes = hoy.getMonth() + 1;
      const anio = hoy.getFullYear();
      return { mes, anio, label: etiquetaMes(mes, anio) };
    }
    // Por omisión, el más reciente CON datos: un mes futuro solo se ve si se elige.
    const masReciente = meses.find((m) => !m.futuro) ?? meses[0]!;
    if (!mesElegido) return masReciente;
    const i = indiceDeMes(meses, mesElegido.mes, mesElegido.anio);
    return i >= 0 ? meses[i]! : masReciente;
  }, [meses, mesElegido, isAdmisiones]);
  const selectedIdx = indiceDeMes(meses, selected.mes, selected.anio);

  // ─── Comparación contra otro mes ────────────────────────────────────────────
  //
  // El caso que la motiva es el interanual: enero 2026 contra enero 2025. Por
  // eso el mes por omisión es el mismo mes del año anterior; comparar contra
  // el mes inmediatamente anterior mezclaría estacionalidades distintas
  // (diciembre y enero no se parecen en una clínica).
  const [compararActivo, setCompararActivo] = useState(false);
  const [mesComparadoManual, setMesComparadoManual] = useState<{ mes: number; anio: number } | null>(null);

  // Solo se puede comparar contra un mes que exista en los datos. Si el año
  // anterior no está cargado, no hay nada que ofrecer y el control se oculta
  // en vez de prometer una comparación vacía.
  const mesesComparables = useMemo(
    () => mesesTodos.filter((m) => !(m.mes === selected.mes && m.anio === selected.anio)),
    [mesesTodos, selected.mes, selected.anio],
  );
  const mesAnioAnterior = useMemo(
    () => mesesTodos.find((m) => m.mes === selected.mes && m.anio === selected.anio - 1) ?? null,
    [mesesTodos, selected.mes, selected.anio],
  );
  const mesComparado: MesAnio | null = useMemo(() => {
    if (!compararActivo) return null;
    if (mesComparadoManual) {
      const i = indiceDeMes(mesesTodos, mesComparadoManual.mes, mesComparadoManual.anio);
      if (i >= 0) return mesesTodos[i]!;
    }
    return mesAnioAnterior ?? mesesComparables[0] ?? null;
  }, [compararActivo, mesComparadoManual, mesesTodos, mesAnioAnterior, mesesComparables]);

  const [filterMode, setFilterMode] = useState<FilterMode>('mes');
  const [rangeStart, setRangeStart] = useState<string>('');
  const [rangeEnd,   setRangeEnd]   = useState<string>('');

  // ─── Filtro por año ─────────────────────────────────────────────────────────
  //
  // Los años salen de los datos cargados, no del calendario: con histórico de
  // años anteriores aparecen solos. El año se guarda por su VALOR (no por su
  // posición) por el mismo motivo que el mes: la lista llega del servidor.
  const [anioElegido, setAnioElegido] = useState<number | null>(null);
  const aniosDisponibles = useMemo(
    () => [...new Set(mesesTodos.map((m) => m.anio))].sort((a, b) => b - a),
    [mesesTodos],
  );
  const anioSel: number | null = useMemo(() => {
    if (anioElegido !== null && aniosDisponibles.includes(anioElegido)) return anioElegido;
    return aniosDisponibles[0] ?? null;
  }, [anioElegido, aniosDisponibles]);
  const isAnioMode = filterMode === 'anio';

  // Alert dismiss: key encodes the current period so it reappears on every filter change
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  // Day-of-week click filter (dia_num: 1=Mon…5=Fri, null=off)
  const [selectedDia, setSelectedDia] = useState<number | null>(null);

  // Tipo click filter (client-side, only affects entity table)
  const [selectedTipo, setSelectedTipo] = useState<string | null>(null);

  // Group filter from Mix Pagador summary cards (caja / cobro)
  const [selectedGroup, setSelectedGroup] = useState<'caja' | 'cobro' | null>(null);

  // Entity row click filter (changes KPIs via backend entidad_id)
  const [selectedEntidadId,   setSelectedEntidadId]   = useState<string | null>(null);
  const [selectedEntidadName, setSelectedEntidadName] = useState<string | null>(null);

  // Full period dates (never overridden by day filter)
  //
  // Modo Año: 1 de enero → 31 de diciembre. En el año en curso el final es HOY:
  // un año a medias no se mide contra el calendario entero, y es el mismo corte
  // que usa la comparación contra el año anterior.
  const hoyIso = fmt(new Date());
  const anioEnCurso = new Date().getFullYear();
  const periodStart = filterMode === 'rango' && rangeStart
    ? rangeStart
    : isAnioMode && anioSel !== null ? `${anioSel}-01-01` : undefined;
  const periodEnd = filterMode === 'rango' && rangeEnd
    ? rangeEnd
    : isAnioMode && anioSel !== null ? (anioSel === anioEnCurso ? hoyIso : `${anioSel}-12-31`) : undefined;

  // dia_semana: MySQL DAYOFWEEK (2=Lun … 6=Vie), undefined when no day selected
  const diaSemana = selectedDia !== null ? toMysqlDow(selectedDia) : undefined;

  // Period dates are never changed — dia_semana is an additive filter on the same period
  const kpisQ         = useKpis(selected.mes, selected.anio, selectedEntidadId ?? undefined, periodStart, periodEnd, diaSemana);
  const entidadesQ    = useEntidades(selected.mes, selected.anio, periodStart, periodEnd, diaSemana);
  // Citas incumplidas por EPS: siguen el mismo filtro que las demás (mes, año, rango, semana, día, día de la
  // semana y entidad). Es un conteo de CITAS por el día de la cita, no de facturación.
  const incumplidasQ  = useIncumplidas(selected.mes, selected.anio, periodStart, periodEnd, selectedEntidadId ?? undefined, diaSemana);

  // ─── Proyección por agenda ──────────────────────────────────────────────────
  //
  // Proyectado = lo ya atendido (facturado) + lo agendado (citas pendientes del
  // periodo). Sigue EXACTAMENTE el filtro aplicado —mes, año, rango, atajos,
  // semana, día, entidad—: se pide con los mismos parámetros que los KPIs.
  //
  // Un periodo que ya terminó no tiene agenda pendiente: no se pide.
  const agendaAplica = PROYECCION_AGENDA && periodoConAgenda(filterMode, { mes: selected.mes, anio: selected.anio }, periodEnd, hoyIso);
  const agendaQ = useAgenda(selected.mes, selected.anio, periodStart, periodEnd, selectedEntidadId ?? undefined, diaSemana, agendaAplica);
  const agendaDatos = agendaAplica ? agendaQ.data : undefined;
  // ¿La agenda llega hasta el final del periodo? Si no, el proyectado puede
  // quedar corto y hay que decirlo; si sí, no hace falta (en un día sería ruido).
  const finPeriodo = filterMode === 'mes'
    ? `${selected.anio}-${String(selected.mes).padStart(2, '0')}-${String(new Date(selected.anio, selected.mes, 0).getDate()).padStart(2, '0')}`
    : periodEnd;
  const agendaIncompleta = Boolean(agendaDatos?.horizonte && finPeriodo && agendaDatos.horizonte < finPeriodo);
  // Defensa: una cita PENDIENTE no puede estar en el pasado. Si el servidor
  // devolviera alguna (una no asistida sin cerrar), apilarla sobre una semana ya
  // cerrada mostraría «agenda» donde no puede haberla.
  const agendaPorDiaFuturo = useMemo(
    () => (agendaDatos ? agendaDatos.por_dia.filter((d) => d.fecha >= hoyIso) : []),
    [agendaDatos, hoyIso],
  );
  const agendaDiaSemana = useMemo(
    () => (agendaDatos && agendaDatos.total.citas > 0 ? agendaPorDiaSemana(agendaPorDiaFuturo) : undefined),
    [agendaDatos, agendaPorDiaFuturo],
  );

  // Que la agenda falle, no se haya sincronizado o esté vieja NO puede verse
  // igual que «no hay citas»: el proyectado saldría bajo sin que nadie lo notara.
  const horasDesdeSync = agendaDatos?.actualizado_en
    ? (Date.now() - Date.parse(agendaDatos.actualizado_en)) / 3_600_000
    : null;
  // Periodo fuera de lo cargado y sin citas: «$0» en silencio no es honesto (ver `avisoAgendaFueraDeHorizonte`).
  const inicioPeriodo = filterMode === 'mes'
    ? `${selected.anio}-${String(selected.mes).padStart(2, '0')}-01`
    : periodStart;
  const avisoFueraDeHorizonte = agendaDatos
    ? avisoAgendaFueraDeHorizonte({
      periodoConAgenda: agendaAplica, citas: agendaDatos.total.citas, valor: agendaDatos.total.valor,
      horizonte: agendaDatos.horizonte, inicio: inicioPeriodo, fin: finPeriodo,
    })
    : null;
  const agendaAviso: string | undefined = !agendaAplica ? undefined
    : agendaQ.isError ? 'No se pudo cargar la agenda: el proyectado no está disponible.'
    : agendaDatos && agendaDatos.actualizado_en === null ? 'La agenda aún no se ha sincronizado.'
    : agendaDatos && agendaDatos.horizonte === null ? 'No hay citas cargadas en la agenda.'
    : avisoFueraDeHorizonte ? avisoFueraDeHorizonte
    : agendaDatos && horasDesdeSync !== null && horasDesdeSync > 6
      ? `La agenda se sincronizó hace ${Math.round(horasDesdeSync)} h: puede estar desactualizada.`
    : undefined;

  // Referencia para el crecimiento del proyectado: el mes anterior, ya cerrado.
  // Solo tiene sentido al mirar un mes.
  const mesPrev = selected.mes === 1 ? { mes: 12, anio: selected.anio - 1 } : { mes: selected.mes - 1, anio: selected.anio };
  // El mes anterior se pide SIN filtros, así que solo es comparable cuando el mes
  // mostrado tampoco los lleva: con un día o una EPS filtrados sería comparar
  // manzanas con peras (y una petición inútil).
  const sinFiltrosFinos = selectedDia === null && selectedEntidadId === null;
  const kpisPrevQ = useKpis(mesPrev.mes, mesPrev.anio, undefined, undefined, undefined, undefined, agendaAplica && filterMode === 'mes' && sinFiltrosFinos);
  const cumplimientoQ = useCumplimientoSemanal(selected.mes, selected.anio, periodStart, periodEnd);
  // diasQ always uses full period so bars stay stable while filtering
  const diasQ = useDiasSemana(selected.mes, selected.anio, periodStart, periodEnd);
  const serviciosQ  = useServicios(selected.mes, selected.anio, periodStart, periodEnd, selectedEntidadId, diaSemana ?? null);

  // ─── Consultas del mes comparado ────────────────────────────────────────────
  //
  // Son los mismos hooks con otro mes: React Query los cachea por clave, así
  // que comparar contra un mes ya visitado no cuesta una petición nueva.
  //
  // La comparación es SIEMPRE mes contra mes completo: no arrastra el filtro
  // de día de la semana ni el rango de fechas, porque "enero 2025 contra enero
  // 2026, pero solo los martes" responde a una pregunta que nadie hizo y que
  // además invita a leer mal la cifra.
  //
  // Dos casos, mismos hooks:
  //  · modo Mes  → el mes elegido (por omisión, el mismo del año anterior);
  //  · atajo Año → el mismo tramo del año anterior (1 ene → mismo día), pasado
  //                como rango de fechas. Los hooks ya aceptaban \`start/end\`.
  // Los rangos arbitrarios no se comparan: «el mismo rango del año pasado» no es
  // una pregunta bien definida.
  const periodoComp: { label: string; mes: number; anio: number; start?: string; end?: string } | null = useMemo(() => {
    if (!compararActivo) return null;
    if (filterMode === 'mes') {
      return mesComparado ? { label: mesComparado.label, mes: mesComparado.mes, anio: mesComparado.anio } : null;
    }
    // Sin datos del año anterior no hay contra qué comparar: la casilla ni se
    // ofrece (ver más abajo), y aquí tampoco se inventa un periodo vacío.
    if (isAnioMode && periodStart && periodEnd && anioSel !== null && aniosDisponibles.includes(anioSel - 1)) {
      const start = desplazarUnAnio(periodStart);
      const end = desplazarUnAnio(periodEnd);
      return { label: etiquetaTramo(start, end), mes: selected.mes, anio: selected.anio, start, end };
    }
    return null;
  }, [compararActivo, filterMode, mesComparado, isAnioMode, periodStart, periodEnd, anioSel, aniosDisponibles, selected.mes, selected.anio]);

  // Cómo se llama el periodo MOSTRADO, para rotular las dos series.
  const labelActual = isAnioMode && periodStart && periodEnd ? etiquetaTramo(periodStart, periodEnd) : selected.label;

  const compMes  = periodoComp?.mes  ?? selected.mes;
  const compAnio = periodoComp?.anio ?? selected.anio;
  const activoComp = periodoComp !== null;
  const kpisCompQ      = useKpis(compMes, compAnio, selectedEntidadId ?? undefined, periodoComp?.start, periodoComp?.end, undefined, activoComp);
  const entidadesCompQ = useEntidades(compMes, compAnio, periodoComp?.start, periodoComp?.end, undefined, activoComp);
  const serviciosCompQ = useServicios(compMes, compAnio, periodoComp?.start, periodoComp?.end, null, null, activoComp);
  const diasCompQ      = useDiasSemana(compMes, compAnio, periodoComp?.start, periodoComp?.end, activoComp);
  // Las semanas solo existen en el gráfico de modo Mes; el modo Año dibuja meses.
  const cumplCompQ     = useCumplimientoSemanal(compMes, compAnio, undefined, undefined, activoComp && filterMode === 'mes');

  // Lo que reciben los gráficos. `null` mientras el mes comparado no haya
  // llegado: así el gráfico se dibuja con el periodo actual y la serie
  // comparada aparece al llegar, sin que la pantalla parpadee ni se quede
  // esperando una consulta que puede tardar.
  const compDias = periodoComp && diasCompQ.data
    ? { label: periodoComp.label, rows: diasCompQ.data } : null;
  const compSemanas = periodoComp && filterMode === 'mes' && cumplCompQ.data
    ? { label: periodoComp.label, semanas: cumplCompQ.data.semanas } : null;

  // Modo Año: los meses del año elegido (cualquiera con datos, no solo los
  // últimos) y, al comparar, los del año anterior para dibujar las dos series.
  const tendenciaQ = useTendenciaAnio(anioSel, isAnioMode);
  const tendenciaCompQ = useTendenciaAnio(anioSel !== null ? anioSel - 1 : null, isAnioMode && periodoComp !== null);
  const tendenciaAnio = (tendenciaQ.data ?? []).slice().sort((a, b) => a.mesIdx - b.mesIdx); // Ene=1 → Dic=12
  // El gráfico enfrenta AÑOS mes a mes y dibuja el anterior completo, así que se
  // rotula con el año: «Ene–Nov 2025» prometería menos meses de los que muestra.
  const compMensual = periodoComp && anioSel !== null && tendenciaCompQ.data
    ? { label: String(anioSel - 1), rows: tendenciaCompQ.data } : null;
  // «Meses en meta» se mide sobre los meses con actividad: contar contra meses
  // futuros ya presupuestados haría imposible llegar al 100 % en el año en curso.
  const mesesConDatos = tendenciaAnio.filter((r) => r.total > 0);
  const mesesEnMeta = mesesConDatos.filter((r) => r.presupuesto > 0 && r.total >= r.presupuesto).length;

  // Variación de cada KPI contra el mes comparado. `undefined` cuando no hay
  // comparación activa o cuando la base es cero: KpiCard ya oculta el delta en
  // ese caso, y así no se inventa un "+100 %" sobre un mes vacío.
  const comp = activoComp ? kpisCompQ.data : undefined;
  const deltaDe = (actual: number | undefined, base: number | undefined): number | undefined => {
    if (actual === undefined || base === undefined) return undefined;
    const v = variacionPct(actual, base);
    return v ?? undefined;
  };
  const deltaLabel = periodoComp ? `vs ${periodoComp.label}` : undefined;

  // Mapas del mes comparado, para que las tablas puedan enfrentar fila a fila.
  const compEntidades = useMemo(() => {
    if (!periodoComp || !entidadesCompQ.data) return null;
    const porClave = new Map<string, number>();
    for (const r of entidadesCompQ.data.rows) porClave.set(claveEntidad(r), r.valor_bruto);
    return { label: periodoComp.label, porClave };
  }, [periodoComp, entidadesCompQ.data]);

  const compServicios = useMemo(() => {
    if (!periodoComp || !serviciosCompQ.data) return null;
    const porClave = new Map<string, number>();
    for (const r of serviciosCompQ.data.rows) porClave.set(r.nombre, r.valor_bruto);
    return { label: periodoComp.label, porClave };
  }, [periodoComp, serviciosCompQ.data]);

  const isLoading = kpisQ.isLoading || entidadesQ.isLoading;
  const hasError  = kpisQ.isError  || entidadesQ.isError;

  const isRangoMode = filterMode === 'rango';
  const workingDays = isRangoMode && periodStart && periodEnd
    ? countWorkingDaysInRange(periodStart, periodEnd) : 0;
  const dailyTarget = workingDays > 0 ? (kpisQ.data?.presupuesto ?? 0) / workingDays : 0;
  const diasEnMeta = (diasQ.data ?? []).filter((d) => dailyTarget > 0 && d.total >= dailyTarget).length;

  // Flujo de Caja alert — shows when Particulares + Caja < 20 % of period revenue
  const FLUJO_CAJA_TARGET = 20;
  const entidadRows = entidadesQ.data?.rows ?? [];
  const totalPeriodo = entidadRows.reduce((s, r) => s + r.valor_bruto, 0);
  const flujoTotal   = entidadRows
    .filter((r) => r.es_grupo || r.tipo === 'PARTICULAR')
    .reduce((s, r) => s + r.valor_bruto, 0);
  const flujoPct: number | null = totalPeriodo > 0 ? (flujoTotal / totalPeriodo) * 100 : null;
  const alertPeriodKey = [filterMode, selected.mes, selected.anio, periodStart ?? '', periodEnd ?? ''].join('-');
  // Lo que recibe la ficha de Facturación, en el diseño normal y en el compacto.
  // La referencia del mes anterior solo va cuando no hay filtros finos (ver arriba).
  const agendaFicha = agendaDatos ? {
    valor: agendaDatos.total.valor,
    citas: agendaDatos.total.citas,
    sinValor: agendaDatos.total.citas_sin_valor,
    horizonte: agendaIncompleta ? agendaDatos.horizonte : null,
    atendidoLabel: periodStart && periodStart === periodEnd && periodStart === hoyIso ? 'Atendido hoy' : 'Atendido a la fecha',
    referencia: filterMode === 'mes' && sinFiltrosFinos && kpisPrevQ.data && kpisPrevQ.data.facturacion_bruta > 0
      ? { label: MESES_ES[mesPrev.mes] ?? '', valor: kpisPrevQ.data.facturacion_bruta }
      : undefined,
  } : undefined;

  const alertaVisible  = flujoPct !== null && !entidadesQ.isLoading && dismissedKey !== alertPeriodKey;
  const alertaSeverity = (flujoPct ?? 0) >= FLUJO_CAJA_TARGET ? 'green' : (flujoPct ?? 0) < 10 ? 'red' : 'amber';

  // Context flags — drive adaptive layout
  const isDayFilter    = selectedDia !== null;
  const isEntityFilter = selectedEntidadId !== null;
  const isCompactMode  = isDayFilter || isEntityFilter;

  // Filtered rows for entity table — tipo, group and entity filters are client-side
  const filasFacturadas = useMemo(() => entidadesQ.data?.rows ?? [], [entidadesQ.data]);

  // La agenda por EPS, cruzada por la misma clave que la tabla. Si el servidor
  // devolviera varias filas de una misma EPS (p. ej. una por tipo de servicio),
  // se SUMAN: con un Map ingenuo la última pisaba a las demás y el «Agendado» de
  // la tabla quedaba por debajo del total de la ficha.
  const agendaPorClave = useMemo(() => {
    if (!agendaDatos) return null;
    const m = new Map<string, AgendaEntidad>();
    for (const a of agendaDatos.por_entidad) {
      const k = claveEntidad({ id: a.entidad_id, entidad: a.entidad });
      const prev = m.get(k);
      m.set(k, prev
        ? { ...prev, citas: prev.citas + a.citas, valor: prev.valor + a.valor,
            citas_sin_valor: prev.citas_sin_valor + a.citas_sin_valor, promedio_3m: prev.promedio_3m ?? a.promedio_3m }
        : a);
    }
    return m;
  }, [agendaDatos]);

  // Una EPS puede tener citas agendadas y NADA facturado todavía en el periodo
  // (un convenio que arranca, o la primera semana del mes). Sin estas filas
  // quedaría fuera de la tabla justo cuando más importa verla.
  // Lo mismo vale para una EPS con citas INCUMPLIDAS y nada facturado: justo la que se quiere seguir.
  const incumplidasPorClave = useMemo(() => {
    const m = new Map<string, { id: string | null; entidad: string; tipo: string; inc: number; cum: number }>();
    for (const e of incumplidasQ.data?.por_entidad ?? []) {
      const k = claveEntidad({ id: e.entidad_id, entidad: e.entidad });
      const prev = m.get(k);
      m.set(k, prev
        ? { ...prev, inc: prev.inc + e.incumplidas, cum: prev.cum + e.cumplidas }
        : { id: e.entidad_id, entidad: e.entidad, tipo: e.tipo, inc: e.incumplidas, cum: e.cumplidas });
    }
    return m;
  }, [incumplidasQ.data]);
  // La columna solo se muestra si hay datos de verdad (agenda activada y algo ya cargado). Si el servidor devolviera
  // varias filas de una misma EPS, ya se sumaron arriba.
  const incumplidasTabla = useMemo((): IncumplidasTabla | null => {
    const d = incumplidasQ.data;
    if (!d || d.cobertura.estado === null || d.cobertura.estado === 'nunca' || d.cobertura.desde === null) return null;
    // Un periodo entero anterior a lo cargado no tiene conteo (la tarjeta dice «—»): la tabla tampoco muestra ceros.
    if (d.periodo.hasta < d.cobertura.desde) return null;
    let maximo = 0;
    const porClave = new Map<string, IncumplidasFila>();
    for (const [k, v] of incumplidasPorClave) {
      porClave.set(k, { incumplidas: v.inc });
      if (v.inc > maximo) maximo = v.inc;
    }
    return { porClave, maximo };
  }, [incumplidasQ.data, incumplidasPorClave]);

  const filasSoloAgenda = useMemo((): EntidadRow[] => {
    const facturadas = new Set(filasFacturadas.map(claveEntidad));
    const sinFacturar = new Map<string, EntidadRow>();
    for (const [k, a] of agendaPorClave ?? []) {
      if (!facturadas.has(k)) sinFacturar.set(k, { id: a.entidad_id, entidad: a.entidad, tipo: a.tipo, es_grupo: false, cantidad: 0, valor_bruto: 0, participacion_pct: 0 });
    }
    for (const [k, v] of incumplidasTabla ? incumplidasPorClave : []) {
      if (!facturadas.has(k) && !sinFacturar.has(k) && v.inc > 0) {
        sinFacturar.set(k, { id: v.id, entidad: v.entidad, tipo: v.tipo, es_grupo: false, cantidad: 0, valor_bruto: 0, participacion_pct: 0 });
      }
    }
    return [...sinFacturar.values()];
  }, [agendaPorClave, incumplidasPorClave, incumplidasTabla, filasFacturadas]);

  // Sin filas sintéticas devuelve la MISMA referencia que antes (la de la
  // consulta): con el interruptor apagado nada se recalcula de más.
  const allRows = useMemo(
    () => (filasSoloAgenda.length === 0 ? filasFacturadas : [...filasFacturadas, ...filasSoloAgenda]),
    [filasFacturadas, filasSoloAgenda],
  );
  const clavesSoloAgenda = useMemo(() => new Set(filasSoloAgenda.map(claveEntidad)), [filasSoloAgenda]);

  const agendaEntidades = useMemo(
    () => agendaPorClave
      ? {
          porClave: agendaPorClave,
          // El promedio es MENSUAL: solo se compara cuando lo mostrado es un mes
          // completo. Con un filtro de día de la semana (el filtro sigue siendo
          // «mes»), lo proyectado serían solo esos martes frente a un mes entero
          // y todas las EPS saldrían −75 %.
          conPromedio: filterMode === 'mes' && diaSemana === undefined,
        }
      : null,
    [agendaPorClave, filterMode, diaSemana],
  );
  const tableRows: EntidadRow[] = selectedTipo
    ? allRows.filter((r) => {
        if (selectedTipo.endsWith('__CAJA')) {
          const base = selectedTipo.replace('__CAJA', '');
          return r.tipo === base && r.es_grupo;
        }
        return r.tipo === selectedTipo && !r.es_grupo;
      })
    : selectedEntidadId
    ? allRows.filter((r) => r.id === selectedEntidadId)
    : selectedGroup
    ? allRows.filter((r) =>
        selectedGroup === 'caja'
          ? r.es_grupo || r.tipo === 'PARTICULAR'
          : !r.es_grupo && r.tipo !== 'PARTICULAR'
      )
    : allRows;

  function clearDayFilter(): void { setSelectedDia(null); }
  function clearTipoFilter(): void { setSelectedTipo(null); }
  function clearGroupFilter(): void { setSelectedGroup(null); }
  function clearEntityFilter(): void { setSelectedEntidadId(null); setSelectedEntidadName(null); }

  function handleDayClick(diaNum: number): void {
    setSelectedDia((prev) => (prev === diaNum ? null : diaNum));
  }

  function handleWeekClick(semana: SemanaRow): void {
    setFilterMode('rango');
    setRangeStart(semana.fecha_ini);
    setRangeEnd(semana.fecha_fin);
    setSelectedDia(null);
    setSelectedTipo(null);
    setSelectedGroup(null);
    setSelectedEntidadId(null);
    setSelectedEntidadName(null);
  }

  function handleTipoClick(tipo: string): void {
    setSelectedTipo((prev) => (prev === tipo ? null : tipo));
    setSelectedGroup(null);
    setSelectedEntidadId(null);
    setSelectedEntidadName(null);
  }

  function handleGroupClick(group: 'caja' | 'cobro'): void {
    setSelectedGroup((prev) => (prev === group ? null : group));
    setSelectedTipo(null);
    setSelectedEntidadId(null);
    setSelectedEntidadName(null);
  }

  function handleEntityClick(row: EntidadRow): void {
    if (!row.id) return;
    if (selectedEntidadId === row.id) {
      setSelectedEntidadId(null);
      setSelectedEntidadName(null);
    } else {
      setSelectedEntidadId(row.id);
      setSelectedEntidadName(row.entidad);
      setSelectedTipo(null);
      setSelectedGroup(null);
    }
  }

  function handleRefresh(): void {
    // Se invalida TODO el grupo en vez de refrescar consulta por consulta:
    // dejaba fuera Mix por Servicio y la tendencia, que se quedaban con datos
    // viejos mientras el resto se actualizaba.
    invalidarReportes(queryClient);
  }

  function handleModeSwitch(mode: FilterMode): void {
    setFilterMode(mode);
    setSelectedDia(null);
    setSelectedTipo(null);
    setSelectedEntidadId(null);
    setSelectedEntidadName(null);
    if (mode === 'rango' && !rangeStart && !rangeEnd) {
      const { start, end } = getCurrentMonthRange();
      setRangeStart(start);
      setRangeEnd(end);
    }
  }

  function applyPreset(preset: string): void {
    const { start, end } = getPreset(preset);
    setRangeStart(start);
    setRangeEnd(end);
    setFilterMode('rango');
    setSelectedDia(null);
  }

  // ── Exportación ────────────────────────────────────────────────────────────
  const refCumplimiento = useRef<HTMLDivElement>(null);
  const refMix          = useRef<HTMLDivElement>(null);

  const periodLabel = isAnioMode
    ? `Año ${anioSel ?? ''}${anioSel === anioEnCurso ? ' (a la fecha)' : ''}`
    : filterMode === 'rango' && periodStart && periodEnd
      ? `${periodStart} a ${periodEnd}`
      : selected.label;

  const diaLabel      = isDayFilter ? (DIA_NOMBRES[selectedDia!] ?? null) : null;
  const groupLabel    = selectedGroup === 'caja' ? 'Flujo de caja' : selectedGroup === 'cobro' ? 'Cobro a entidades' : null;

  // El detalle fila-por-fila NO vive en el cliente: son miles de registros que
  // solo se piden al exportar. Por eso va en su propio botón con `resolveDoc`,
  // y no como una sección más del reporte agregado.
  const detalleFilters = useMemo(
    () => [
      { label: 'Período', value: periodLabel },
      ...(diaLabel ? [{ label: 'Día', value: diaLabel }] : []),
      ...(selectedEntidadName ? [{ label: 'Entidad', value: selectedEntidadName }] : []),
    ],
    [periodLabel, diaLabel, selectedEntidadName],
  );

  const buildDetallePreview = useMemo(() => () => buildDetalleDoc({
    periodLabel,
    filters: detalleFilters,
    rows: [],
    total: 0,
    truncado: false,
  }), [periodLabel, detalleFilters]);

  const resolveDetalleDoc = React.useCallback(async () => {
    const res = await fetchDetalleAtenciones(
      selected.mes, selected.anio, periodStart, periodEnd,
      selectedEntidadId ?? undefined, diaSemana,
    );
    return buildDetalleDoc({
      periodLabel,
      filters: detalleFilters,
      rows: res.rows,
      total: res.total,
      truncado: res.truncado,
    });
  }, [selected.mes, selected.anio, periodStart, periodEnd, selectedEntidadId, diaSemana, periodLabel, detalleFilters]);

  const buildExportDoc = useMemo(() => () => {
    const filters: { label: string; value: string }[] = [
      { label: 'Modo', value: filterMode === 'rango' ? 'Rango de fechas' : filterMode === 'anio' ? 'Año' : 'Mes' },
      { label: 'Periodo', value: periodLabel },
    ];
    if (diaLabel)            filters.push({ label: 'Dia', value: diaLabel });
    if (groupLabel)          filters.push({ label: 'Grupo', value: groupLabel });
    if (selectedTipo)        filters.push({ label: 'Tipo', value: tipoLabel(selectedTipo) });
    if (selectedEntidadName) filters.push({ label: 'Entidad', value: selectedEntidadName });

    return buildReportesDoc({
      periodLabel,
      filters,
      kpis: kpisQ.data,
      flujoPct,
      flujoTarget: FLUJO_CAJA_TARGET,
      dias: diasQ.data ?? [],
      semanas: cumplimientoQ.data?.semanas ?? [],
      tendenciaAnio,
      // Las filas que solo existen por la agenda (valor facturado 0) no son
      // facturación: exportarlas mostraría EPS con 0 atenciones y $0, e inflaría
      // el «Se exportan N filas». El documento no tiene columnas de agenda.
      // Las filas que solo existen por la agenda no se exportan, SALVO las que tienen incumplidas: esas sí son un dato
      // que se quiere ver (y dejarlas fuera haría que el total del documento quedara por debajo del de la tarjeta).
      entidades: tableRows.filter((r) => !clavesSoloAgenda.has(claveEntidad(r)) || (incumplidasTabla?.porClave.get(claveEntidad(r))?.incumplidas ?? 0) > 0),
      entidadesAll: filasFacturadas,
      incumplidas: incumplidasTabla
        ? {
            de: (r: EntidadRow) => {
              const f = incumplidasTabla.porClave.get(claveEntidad(r));
              return { incumplidas: f?.incumplidas ?? 0 };
            },
            // No se exporta una cifra corta sin decirlo.
            nota: incumplidasQ.data && !incumplidasQ.data.cobertura.completa && incumplidasQ.data.cobertura.desde
              ? `Las citas incumplidas están cargadas ${incumplidasQ.data.cobertura.hasta ? `del ${incumplidasQ.data.cobertura.desde} al ${incumplidasQ.data.cobertura.hasta}` : `desde el ${incumplidasQ.data.cobertura.desde}`}: fuera de ese tramo el conteo puede quedar corto.`
              : incumplidasQ.data?.cobertura.estado === 'error'
                ? 'La última sincronización de citas incumplidas falló: las cifras pueden estar desactualizadas.'
                : null,
          }
        : null,
      servicios: serviciosQ.data,
      isAnioMode,
      isRangoMode,
      getChartCumplimiento: () => refCumplimiento.current,
      getChartMix: () => refMix.current,
    });
  }, [
    filterMode, periodLabel, diaLabel, groupLabel, selectedTipo, selectedEntidadName,
    kpisQ.data, flujoPct, diasQ.data, cumplimientoQ.data, tendenciaAnio,
    tableRows, filasFacturadas, clavesSoloAgenda, incumplidasTabla, serviciosQ.data, isAnioMode, isRangoMode,
  ]);

  return (
    <div className="page">
      {/* Header */}
      <div className="page-header reportes-header">
        <div>
          <h1 className="page-title">Reportes de Facturación</h1>
          <p className="page-subtitle">Clínica Neurofic — Indicadores del período seleccionado</p>
        </div>
        <div className="reportes-header-controls">
          {isAdmisiones ? (
            <span className="reportes-period-locked">
              <Lock size={13} /> Solo mes actual
            </span>
          ) : (
            <>
              <div className="filter-mode-tabs">
                <button type="button"
                  className={`filter-mode-tab${filterMode === 'mes' ? ' filter-mode-tab--active' : ''}`}
                  onClick={() => handleModeSwitch('mes')}>Mes</button>
                <button type="button"
                  className={`filter-mode-tab${filterMode === 'anio' ? ' filter-mode-tab--active' : ''}`}
                  onClick={() => handleModeSwitch('anio')}>Año</button>
                <button type="button"
                  className={`filter-mode-tab${filterMode === 'rango' ? ' filter-mode-tab--active' : ''}`}
                  onClick={() => handleModeSwitch('rango')}>Rango</button>
              </div>

              {filterMode === 'mes' && (
                <select
                  className="reportes-month-select"
                  value={selectedIdx >= 0 ? selectedIdx : 0}
                  onChange={(e) => {
                    const m = meses[Number(e.target.value)];
                    if (m) setMesElegido({ mes: m.mes, anio: m.anio });
                    setSelectedDia(null);
                  }}
                >
                  {meses.map((m) => (
                    <option key={`${m.anio}-${m.mes}`} value={indiceDeMes(meses, m.mes, m.anio)}>
                      {m.futuro ? `${m.label} (agenda)` : m.label}
                    </option>
                  ))}
                </select>
              )}

              {/*
                Comparación contra otro mes. Solo tiene sentido en modo Mes:
                en modo Rango el periodo es arbitrario y "el mismo rango del
                año pasado" no es una pregunta bien definida.

                Si no hay ningún otro mes cargado, el control no aparece: sin
                historial no hay nada contra qué comparar, y un selector vacío
                haría pensar que la comparación está rota.
              */}
              {filterMode === 'mes' && mesesComparables.length > 0 && (
                <div className="comparar-control">
                  <label className="comparar-toggle" title="Compara este mes contra otro, normalmente el mismo mes del año anterior">
                    <input
                      type="checkbox"
                      checked={compararActivo}
                      onChange={(e) => setCompararActivo(e.target.checked)}
                    />
                    <span>Comparar</span>
                  </label>
                  {compararActivo && (
                    <select
                      className="reportes-month-select reportes-month-select--comp"
                      value={mesComparado ? indiceDeMes(mesesTodos, mesComparado.mes, mesComparado.anio) : -1}
                      onChange={(e) => {
                        const m = mesesTodos[Number(e.target.value)];
                        if (m) setMesComparadoManual({ mes: m.mes, anio: m.anio });
                      }}
                      aria-label="Mes con el que comparar"
                    >
                      {mesesComparables.map((m) => (
                        <option key={`c-${m.anio}-${m.mes}`} value={indiceDeMes(mesesTodos, m.mes, m.anio)}>
                          vs {m.label}
                          {m.anio === selected.anio - 1 && m.mes === selected.mes ? '  (año anterior)' : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/*
                Filtro por año. Los años salen de los datos cargados, así que al
                cargar histórico de años anteriores aparecen solos. Al elegir uno,
                los gráficos pasan a meses completos.
              */}
              {filterMode === 'anio' && anioSel !== null && (
                <>
                  <select
                    className="reportes-month-select"
                    value={anioSel}
                    onChange={(e) => { setAnioElegido(Number(e.target.value)); setSelectedDia(null); }}
                    aria-label="Año"
                  >
                    {aniosDisponibles.map((a) => (
                      <option key={a} value={a}>
                        {a === anioEnCurso ? `${a} (a la fecha)` : a}
                      </option>
                    ))}
                  </select>

                  {/* Sin datos del año anterior no hay contra qué comparar: la casilla no aparece. */}
                  {aniosDisponibles.includes(anioSel - 1) && (
                    <div className="comparar-control">
                      <label
                        className="comparar-toggle"
                        title={anioSel === anioEnCurso
                          ? 'Compara lo que va del año con el mismo tramo del año anterior'
                          : 'Compara el año completo con el año anterior'}
                      >
                        <input
                          type="checkbox"
                          checked={compararActivo}
                          onChange={(e) => setCompararActivo(e.target.checked)}
                        />
                        <span>Comparar</span>
                      </label>
                      {compararActivo && periodoComp && (
                        <span className="comparar-fijo">vs {periodoComp.label}</span>
                      )}
                    </div>
                  )}
                </>
              )}

              {filterMode === 'rango' && (
                <div className="filter-bar">
                  <div className="preset-btns">
                    <button type="button" className="preset-btn" onClick={() => applyPreset('hoy')}>Hoy</button>
                    <button type="button" className="preset-btn" onClick={() => applyPreset('ayer')}>Ayer</button>
                    <button type="button" className="preset-btn" onClick={() => applyPreset('semana')}>Esta semana</button>
                    <button type="button" className="preset-btn" onClick={() => applyPreset('semana_pasada')}>Sem. pasada</button>
                  </div>
                  <div className="date-range-group">
                    <input type="date" className="date-input" value={rangeStart}
                      onChange={(e) => { setRangeStart(e.target.value); setSelectedDia(null); }} aria-label="Fecha inicio" />
                    <span style={{ color: '#94a3b8', fontSize: '0.875rem' }}>—</span>
                    <input type="date" className="date-input" value={rangeEnd}
                      onChange={(e) => { setRangeEnd(e.target.value); setSelectedDia(null); }} aria-label="Fecha fin" />
                  </div>
                </div>
              )}
            </>
          )}

          <HelpButton articulo="reportes" />
          <ExportButton buildDoc={buildExportDoc} disabled={isLoading} />

          <ExportButton
            buildDoc={buildDetallePreview}
            resolveDoc={resolveDetalleDoc}
            disabled={isLoading}
            label="Detalle"
          />

          <button type="button" className="btn btn--secondary btn--icon"
            onClick={handleRefresh} disabled={isLoading}
            title="Actualizar vista desde la base de datos local (no importa datos nuevos desde las fuentes — para eso ve a Configuración → Fuentes)">
            <RefreshCw size={15} className={isLoading ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {/* Active filter badges */}
      {(diaLabel || selectedTipo || selectedEntidadName || groupLabel) && (
        <div className="filter-badges-row">
          {diaLabel && (
            <div className="dia-filter-badge">
              <span>Día: <strong>{diaLabel}</strong></span>
              <button type="button" onClick={clearDayFilter} className="dia-filter-clear" title="Quitar filtro">
                <X size={13} />
              </button>
            </div>
          )}
          {groupLabel && (
            <div className={`dia-filter-badge dia-filter-badge--${selectedGroup === 'caja' ? 'green' : 'blue'}`}>
              <span>Grupo: <strong>{groupLabel}</strong></span>
              <button type="button" onClick={clearGroupFilter} className="dia-filter-clear" title="Quitar filtro">
                <X size={13} />
              </button>
            </div>
          )}
          {selectedTipo && (
            <div className="dia-filter-badge dia-filter-badge--purple">
              <span>Tipo: <strong>{tipoLabel(selectedTipo)}</strong></span>
              <button type="button" onClick={clearTipoFilter} className="dia-filter-clear" title="Quitar filtro">
                <X size={13} />
              </button>
            </div>
          )}
          {selectedEntidadName && (
            <div className="dia-filter-badge dia-filter-badge--green">
              <span>Entidad: <strong>{selectedEntidadName}</strong></span>
              <button type="button" onClick={clearEntityFilter} className="dia-filter-clear" title="Quitar filtro">
                <X size={13} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Alerta Flujo de Caja — siempre visible, refleja el período activo ── */}
      {alertaVisible && (
        <div className={`alerta-kpi alerta-kpi--${alertaSeverity}`}>
          <div className="alerta-kpi__icon">
            {alertaSeverity === 'green'
              ? <CheckCircle size={17} />
              : <AlertTriangle size={17} />}
          </div>
          <div className="alerta-kpi__body">
            <span className="alerta-kpi__title">
              {alertaSeverity === 'green'
                ? 'Flujo de Caja en meta — Particulares van bien en este período'
                : alertaSeverity === 'red'
                ? 'Flujo de Caja crítico — urgente reforzar Particulares'
                : 'Flujo de Caja bajo objetivo — refuerza Particulares'}
            </span>
            <span className="alerta-kpi__detail">
              {alertaSeverity === 'green'
                ? `${(flujoPct ?? 0).toFixed(1)}% del período son ingresos por caja · Meta: ${FLUJO_CAJA_TARGET}% · Superado por ${((flujoPct ?? 0) - FLUJO_CAJA_TARGET).toFixed(1)} pp`
                : `${(flujoPct ?? 0).toFixed(1)}% del período son ingresos por caja · Meta: ${FLUJO_CAJA_TARGET}% · Faltan ${(FLUJO_CAJA_TARGET - (flujoPct ?? 0)).toFixed(1)} pp`}
            </span>
            <div className="alerta-kpi__bar-wrap">
              <div
                className="alerta-kpi__bar-fill"
                style={{ width: `${Math.min(((flujoPct ?? 0) / FLUJO_CAJA_TARGET) * 100, 100)}%` }}
              />
            </div>
          </div>
          <div className="alerta-kpi__stat">
            <span className="alerta-kpi__stat-val">{(flujoPct ?? 0).toFixed(1)}%</span>
            <span className="alerta-kpi__stat-of">/ {FLUJO_CAJA_TARGET}%</span>
          </div>
          <button
            type="button"
            className="alerta-kpi__close"
            onClick={() => setDismissedKey(alertPeriodKey)}
            title="Cerrar alerta"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {hasError && <ErrorState onRetry={handleRefresh} />}

      {/* ── MODO COMPACTO: día o entidad activos → solo lo relevante ── */}
      {isCompactMode ? (
        <>
          {/* KPI Row: Bruta + Atenciones + Ticket (sin Cumplimiento — no aplica) */}
          <div className="kpi-grid kpi-grid--4">
            {kpisQ.isLoading ? (
              <><KpiSkeleton /><KpiSkeleton /><KpiSkeleton /></>
            ) : kpisQ.data ? (
              <>
                <KpiCard titulo="Facturación Bruta" valor={kpisQ.data.facturacion_bruta} formato="currency"
                  icon={<DollarSign size={16} />} color="blue"
                  agenda={agendaFicha} avisoAgenda={agendaAviso} />
                <KpiCard titulo="Atenciones" valor={kpisQ.data.atenciones} formato="number"
                  icon={<Users size={16} />} color="purple" />
                <KpiCard titulo="Ticket Promedio" valor={kpisQ.data.ticket_promedio} formato="currency"
                  icon={<BarChart2 size={16} />} color="amber" />
              </>
            ) : null}
            <KpiIncumplidas data={incumplidasQ.data} cargando={incumplidasQ.isLoading} error={incumplidasQ.isError} actualizando={incumplidasQ.isPlaceholderData} />
          </div>

          {/* Bar chart + Mix Pagador lado a lado */}
          <div className="charts-row charts-row--dias-entidades" style={{ marginBottom: 'var(--space-6)' }}>
            {((diasQ.data && diasQ.data.length > 0) || agendaDiaSemana) && (
              <DiasSemanaMini rows={diasQ.data ?? []} selectedDia={selectedDia} onDayClick={handleDayClick} agenda={agendaDiaSemana} />
            )}
            <div className="chart-card" style={{ flex: 2 }}>
              <h2 className="chart-title">
                Mix Pagador
                {diaLabel && <span className="chart-title-badge">{diaLabel}</span>}
                {selectedEntidadName && <span className="chart-title-badge chart-title-badge--green">{selectedEntidadName}</span>}
              </h2>
              {entidadesQ.isLoading ? <ChartSkeleton height={200} /> :
               entidadesQ.isError   ? <ErrorState onRetry={() => void entidadesQ.refetch()} /> :
               entidadesQ.data      ? (
                 <ChartMixPagador
                   rows={entidadesQ.data.rows}
                   selectedTipo={selectedTipo}
                   onTipoClick={handleTipoClick}
                   selectedGroup={selectedGroup}
                   onGroupClick={handleGroupClick}
                 />
               ) : null}
            </div>
          </div>
        </>
      ) : (
        <>
          {/* ── MODO NORMAL: layout completo ── */}

          {/* KPI Row 1 — 4 cards + citas incumplidas */}
          <div className="kpi-grid kpi-grid--5">
            {kpisQ.isLoading ? (
              <><KpiSkeleton /><KpiSkeleton /><KpiSkeleton /><KpiSkeleton /></>
            ) : kpisQ.data ? (
              <>
                {/* Sin barra de meta: el % de cumplimiento ya lo da la tarjeta de al lado. */}
                <KpiCard titulo="Facturación Bruta" valor={kpisQ.data.facturacion_bruta} formato="currency"
                  icon={<DollarSign size={16} />} color="blue"
                  agenda={agendaFicha}
                  avisoAgenda={agendaAviso}
                  comparacion={periodoComp && comp ? {
                    labelActual: labelActual,
                    label: periodoComp.label,
                    valor: comp.facturacion_bruta,
                    crecimientoPct: variacionPct(kpisQ.data.facturacion_bruta, comp.facturacion_bruta),
                  } : undefined} />
                <KpiCard titulo="Cumplimiento" valor={kpisQ.data.cumplimiento_pct} formato="percent"
                  meta={100} metaLabel="Objetivo" icon={<Target size={16} />}
                  sinMeta={kpisQ.data.presupuesto > 0 ? undefined : <SinPresupuesto esAdmin={user?.rol === 'ADMIN'} periodo={filterMode === 'mes' ? 'mes' : 'periodo'} />}
                  proyeccionPct={agendaDatos && agendaDatos.total.citas > 0 && kpisQ.data.presupuesto > 0
                    ? ((kpisQ.data.facturacion_bruta + agendaDatos.total.valor) / kpisQ.data.presupuesto) * 100
                    : undefined}
                  delta={deltaDe(kpisQ.data.cumplimiento_pct, comp?.cumplimiento_pct)} deltaLabel={deltaLabel}
                  color={kpisQ.data.cumplimiento_pct >= 100 ? 'green' : kpisQ.data.cumplimiento_pct >= 80 ? 'amber' : 'rose'} />
                <KpiCard titulo="Atenciones" valor={kpisQ.data.atenciones} formato="number"
                  delta={deltaDe(kpisQ.data.atenciones, comp?.atenciones)} deltaLabel={deltaLabel}
                  icon={<Users size={16} />} color="purple" />
                <KpiCard titulo="Ticket Promedio" valor={kpisQ.data.ticket_promedio} formato="currency"
                  delta={deltaDe(kpisQ.data.ticket_promedio, comp?.ticket_promedio)} deltaLabel={deltaLabel}
                  icon={<BarChart2 size={16} />} color="amber" />
              </>
            ) : null}
            <KpiIncumplidas data={incumplidasQ.data} cargando={incumplidasQ.isLoading} error={incumplidasQ.isError} actualizando={incumplidasQ.isPlaceholderData} />
          </div>

          {/* Totales de los dos periodos frente a frente (solo con "Comparar" activo) */}
          {periodoComp && kpisQ.data && comp && entidadesQ.data && entidadesCompQ.data && (
            <ResumenComparativo
              actual={{ label: labelActual, kpis: kpisQ.data, entidades: entidadesQ.data.rows }}
              comparado={{ label: periodoComp.label, kpis: comp, entidades: entidadesCompQ.data.rows }}
            />
          )}

          {/* KPI Row 2 — annual: monthly bars + Meses en Meta | normal: day bars + Semanas en Meta */}
          <div className="kpi-grid kpi-grid--2 kpi-grid--sm">
            {isAnioMode ? (
              tendenciaQ.isLoading ? (
                <><KpiSkeleton /><KpiSkeleton /></>
              ) : (
                <>
                  {tendenciaAnio.length > 0 ? (
                    <FacturadoPorMes rows={tendenciaAnio} />
                  ) : <div />}
                  <KpiCard
                    titulo="Meses en Meta"
                    valor={mesesEnMeta}
                    formato="number"
                    meta={mesesConDatos.length}
                    metaLabel={`de ${mesesConDatos.length} mes.`}
                    icon={<Award size={14} />}
                    color="purple"
                  />
                </>
              )
            ) : (
              kpisQ.isLoading || diasQ.isLoading ? (
                <><KpiSkeleton /><KpiSkeleton /></>
              ) : (
                <>
                  {(diasQ.data && diasQ.data.length > 0) || agendaDiaSemana ? (
                    <DiasSemanaMini rows={diasQ.data ?? []} selectedDia={selectedDia} onDayClick={handleDayClick}
                      comparado={compDias} label={labelActual} agenda={agendaDiaSemana} />
                  ) : <div />}
                  {isRangoMode ? (
                    <KpiCard
                      titulo="Días en Meta"
                      valor={diasEnMeta}
                      formato="number"
                      meta={workingDays || diasQ.data?.length || 0}
                      metaLabel={`de ${workingDays || diasQ.data?.length || 0} días`}
                      icon={<Award size={14} />}
                      color={diasEnMeta > 0 ? 'green' : 'rose'}
                    />
                  ) : (
                    <KpiCard titulo="Semanas en Meta" valor={kpisQ.data?.semanas_en_meta ?? 0}
                      formato="number" meta={kpisQ.data?.semanas_total}
                      metaLabel={`de ${kpisQ.data?.semanas_total ?? 0} sem.`}
                      icon={<Award size={14} />} color="purple" />
                  )}
                </>
              )
            )}
          </div>

          {/* Charts Row: Cumplimiento (diario/semanal/mensual) + Mix Pagador */}
          <div className="charts-row">
            <div className="chart-card chart-card--2-3" ref={refCumplimiento}>
              <h2 className="chart-title">
                {isAnioMode ? 'Cumplimiento Mensual' : isRangoMode ? 'Cumplimiento Diario' : 'Cumplimiento Semanal'}
              </h2>
              {isAnioMode ? (
                tendenciaQ.isLoading ? <ChartSkeleton /> :
                tendenciaAnio.length > 0 ? (
                  <ChartCumplimientoMensual rows={tendenciaAnio} label={anioSel !== null ? String(anioSel) : undefined} comparado={compMensual} />
                ) : null
              ) : isRangoMode ? (
                diasQ.isLoading ? <ChartSkeleton /> :
                (diasQ.data && diasQ.data.length > 0) || agendaDiaSemana ? (
                  <ChartCumplimientoDiario rows={diasQ.data ?? []} dailyTarget={dailyTarget} agenda={agendaDiaSemana} />
                ) : <p style={{ color: '#94a3b8', fontSize: '0.875rem', textAlign: 'center', padding: '2rem 0' }}>Sin datos para el período</p>
              ) : (
                cumplimientoQ.isLoading ? <ChartSkeleton /> :
                cumplimientoQ.isError   ? <ErrorState onRetry={() => void cumplimientoQ.refetch()} /> :
                cumplimientoQ.data      ? (
                  <ChartCumplimiento
                    semanas={cumplimientoQ.data.semanas}
                    onWeekClick={handleWeekClick}
                    comparado={compSemanas}
                    label={compSemanas ? selected.label : undefined}
                    agendaPorDia={agendaDatos ? agendaPorDiaFuturo : undefined}
                  />
                ) : null
              )}
            </div>
            <div className="chart-card chart-card--1-3" ref={refMix}>
              <h2 className="chart-title">Mix Pagador</h2>
              {entidadesQ.isLoading ? <ChartSkeleton /> :
               entidadesQ.isError   ? <ErrorState onRetry={() => void entidadesQ.refetch()} /> :
               entidadesQ.data      ? (
                 <ChartMixPagador
                   rows={entidadesQ.data.rows}
                   selectedTipo={selectedTipo}
                   onTipoClick={handleTipoClick}
                   selectedGroup={selectedGroup}
                   onGroupClick={handleGroupClick}
                 />
               ) : null}
            </div>
          </div>
        </>
      )}

      {/* Facturación por Entidad — ancho completo, siempre visible */}
      <div className="chart-card">
        <h2 className="chart-title">
          Facturación por Entidad
          {diaLabel && <span className="chart-title-badge">{diaLabel}</span>}
          {groupLabel && <span className={`chart-title-badge chart-title-badge--${selectedGroup === 'caja' ? 'green' : 'blue'}`}>{groupLabel}</span>}
          {selectedTipo && <span className="chart-title-badge chart-title-badge--purple">{tipoLabel(selectedTipo)}</span>}
          {selectedEntidadName && <span className="chart-title-badge chart-title-badge--green">{selectedEntidadName}</span>}
        </h2>
        {entidadesQ.isLoading ? <ChartSkeleton /> :
         entidadesQ.isError   ? <ErrorState onRetry={() => void entidadesQ.refetch()} /> :
         entidadesQ.data      ? (
           <TablaEntidades
             rows={tableRows}
             onEntityClick={handleEntityClick}
             selectedEntidadId={selectedEntidadId}
             comparacion={compEntidades}
             agenda={agendaEntidades}
             incumplidas={incumplidasTabla}
           />
         ) : null}
      </div>

      {/* Mix por Servicio — análisis de volumen y rentabilidad */}
      <div className="chart-card">
        <h2 className="chart-title">
          Mix por Servicio
          {diaLabel && <span className="chart-title-badge">{diaLabel}</span>}
          {selectedEntidadName && <span className="chart-title-badge chart-title-badge--green">{selectedEntidadName}</span>}
        </h2>
        {serviciosQ.isLoading ? <ChartSkeleton /> :
         serviciosQ.isError   ? <ErrorState onRetry={() => void serviciosQ.refetch()} /> :
         serviciosQ.data      ? (
           <TablaServicios result={serviciosQ.data} entidadNombre={selectedEntidadName} comparacion={compServicios} />
         ) : null}
      </div>
    </div>
  );
}
