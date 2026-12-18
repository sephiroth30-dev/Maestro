import React, { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Database,
  Globe,
  Server,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Activity,
  Edit2,
  Trash2,
  ChevronRight,
  X,
  Loader2,
  AlertCircle,
  History,
} from 'lucide-react';
import {
  connectorKeys,
  useConnectors,
  useCreateConnector,
  useUpdateConnector,
  useDeleteConnector,
  useTestConnector,
  useTestNewConnector,
  useTriggerSync,
  useSyncHistory,
  useDeleteConnectorData,
  useDeleteOrphanData,
  useColumnDiagnostico,
  useSetFuenteActiva,
  type Conector,
  type TipoConector,
  type FrecuenciaSync,
  type Sincronizacion,
  type ConnectionTestResult,
  type ColumnDiagnosticoResult,
  type CreateConnectorInput,
  type UpdateConnectorInput,
} from '../../api/connectors.js';
import { invalidarReportes } from '../../api/reportes.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Normalize a datetime string that may lack timezone info (MySQL returns naive strings).
// We treat all naive datetimes as UTC to match the server storage convention.
function parseServerDate(dateStr: string): Date {
  // Already has timezone info (Z or +HH:MM or -HH:MM)
  if (/[Z+\-]\d{2}:?\d{2}$/.test(dateStr) || dateStr.endsWith('Z')) {
    return new Date(dateStr);
  }
  // Naive string — normalize space to T and append Z to treat as UTC
  return new Date(dateStr.replace(' ', 'T') + 'Z');
}

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return 'Nunca';
  const serverDate = parseServerDate(dateStr);
  const diff = Date.now() - serverDate.getTime();
  const mins = Math.floor(Math.abs(diff) / 60000);
  if (diff < -30_000) return 'Ahora';
  if (mins < 1) return 'Hace un momento';
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `Hace ${days} día${days > 1 ? 's' : ''}`;
}

function formatAbsoluteTime(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = parseServerDate(dateStr);
  return d.toLocaleString('es-CO', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
    timeZone: 'America/Bogota',
  });
}

const FRECUENCIA_LABELS: Record<FrecuenciaSync, string> = {
  '30min': 'Cada 30 min',
  '1h': 'Cada hora',
  '4h': 'Cada 4 horas',
  'daily': 'Diario 8pm',
  'manual': 'Manual',
};

// Expected interval in ms per frecuencia (with 20% grace margin)
const FRECUENCIA_MAX_AGE_MS: Record<FrecuenciaSync, number> = {
  '30min': 30 * 60 * 1000 * 1.2,
  '1h':    60 * 60 * 1000 * 1.2,
  '4h':    4  * 60 * 60 * 1000 * 1.2,
  'daily': 24 * 60 * 60 * 1000 * 1.2,
  'manual': Infinity,
};

function isSyncLate(conector: Conector): boolean {
  if (conector.frecuenciaSync === 'manual' || !conector.activo) return false;
  if (!conector.ultimaSync) return true; // never synced
  const ageMs = Date.now() - parseServerDate(conector.ultimaSync).getTime();
  return ageMs > FRECUENCIA_MAX_AGE_MS[conector.frecuenciaSync];
}

const TIPO_ICONS: Record<TipoConector, React.ReactNode> = {
  GOOGLE_SHEETS: <Database size={22} className="text-emerald-600" />,
  REST_API: <Globe size={22} className="text-blue-600" />,
  POSTGRESQL: <Server size={22} className="text-purple-600" />,
  CSV: <Database size={22} className="text-slate-600" />,
};

const TIPO_BADGE_CLASSES: Record<TipoConector, string> = {
  GOOGLE_SHEETS: 'badge badge--emerald',
  REST_API: 'badge badge--blue',
  POSTGRESQL: 'badge badge--purple',
  CSV: 'badge badge--slate',
};

const TIPO_LABELS: Record<TipoConector, string> = {
  GOOGLE_SHEETS: 'Google Sheets',
  REST_API: 'REST API',
  POSTGRESQL: 'PostgreSQL',
  CSV: 'CSV',
};

const ESTADO_CLASSES: Record<string, string> = {
  COMPLETADA: 'badge badge--emerald',
  EN_PROCESO: 'badge badge--blue',
  FALLIDA: 'badge badge--red',
  PARCIAL: 'badge badge--yellow',
};

const ESTADO_LABELS: Record<string, string> = {
  COMPLETADA: 'Completada',
  EN_PROCESO: 'En proceso',
  FALLIDA: 'Fallida',
  PARCIAL: 'Parcial',
};

// ─── ConnectorCard ────────────────────────────────────────────────────────────

interface ConnectorCardProps {
  conector: Conector;
  /**
   * Si ALGUNA fuente está marcada. La tarjeta sola no puede saberlo, y sin ese
   * dato marcaría "No alimenta el dashboard" en todas cuando no hay ninguna
   * marcada — que es justo el caso contrario: entonces el dashboard las suma
   * todas, y quien lo dice es el aviso naranja de arriba.
   */
  hayFuenteActiva: boolean;
  onEdit: (c: Conector) => void;
  onDelete: (c: Conector) => void;
  onHistory: (c: Conector) => void;
}

function ConnectorCard({
  conector,
  hayFuenteActiva,
  onEdit,
  onDelete,
  onHistory,
}: ConnectorCardProps): React.ReactElement {
  const qc = useQueryClient();
  const testMutation = useTestConnector();
  const syncMutation = useTriggerSync();
  const wipeMutation = useDeleteConnectorData();
  const colDiagMutation = useColumnDiagnostico();
  const fuenteMutation = useSetFuenteActiva();
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [syncPolling, setSyncPolling] = useState(false);
  const [wipeResult, setWipeResult] = useState<string | null>(null);
  const [colDiagResult, setColDiagResult] = useState<ColumnDiagnosticoResult | null>(null);
  const [colDiagError, setColDiagError] = useState<string | null>(null);
  const [fuenteError, setFuenteError] = useState<string | null>(null);

  // Only fetch history while polling; invalidate every 3s to detect completion
  const { data: polledHistory } = useSyncHistory(syncPolling ? conector.id : '');

  useEffect(() => {
    if (!syncPolling) return;
    const interval = setInterval(() => {
      void qc.invalidateQueries({ queryKey: connectorKeys.history(conector.id) });
      void qc.invalidateQueries({ queryKey: connectorKeys.lists() });
    }, 3000);
    return () => clearInterval(interval);
  }, [syncPolling, conector.id, qc]);

  // Stop polling when the latest record is in a terminal state
  useEffect(() => {
    if (!syncPolling || !polledHistory?.length) return;
    const latest = polledHistory[0];
    if (latest?.estado !== 'EN_PROCESO') {
      setSyncPolling(false);
      // Al terminar la sincronización cambiaron las atenciones, así que todos
      // los reportes quedaron obsoletos.
      //
      // Sin esto, cada panel se refrescaba cuando le tocaba su propio
      // temporizador de 10 minutos: unas tarjetas mostraban los datos nuevos y
      // otras seguían en cero, dando la impresión de que la sincronización
      // había fallado a medias.
      if (latest?.estado === 'COMPLETADA') invalidarReportes(qc);
    }
  }, [polledHistory, syncPolling, qc]);

  const handleTest = async (): Promise<void> => {
    setTestResult(null);
    try {
      const result = await testMutation.mutateAsync(conector.id);
      setTestResult(result);
    } catch {
      setTestResult({ success: false, message: 'Error al probar conexión' });
    }
  };

  const handleSync = async (): Promise<void> => {
    try {
      await syncMutation.mutateAsync(conector.id);
      setSyncPolling(true);
    } catch {
      // error handled by mutation state
    }
  };

  // Solo tiene sentido en un conector incremental: en los demás, «Sincronizar» ya
  // es completa.
  const esIncremental = (conector.config as { incremental?: { activo?: boolean } } | undefined)?.incremental?.activo === true;

  const handleSyncCompleta = async (): Promise<void> => {
    if (!window.confirm(
      `Sincronización completa de "${conector.nombre}"\n\nBaja TODO el histórico y reemplaza las atenciones de esta fuente. Con varios años cargados tarda unos 25 minutos. Mientras tanto el dashboard sigue mostrando los datos anteriores.\n\n¿Continuar?`
    )) return;
    try {
      await syncMutation.mutateAsync({ id: conector.id, modo: 'completa' });
      setSyncPolling(true);
    } catch {
      // error handled by mutation state
    }
  };

  const handleWipe = async (): Promise<void> => {
    if (!window.confirm(
      `¿Eliminar TODOS los datos de atenciones del conector "${conector.nombre}"?\n\nEsta acción no se puede deshacer. Debes re-sincronizar para recuperar los datos.`
    )) return;
    setWipeResult(null);
    try {
      const result = await wipeMutation.mutateAsync(conector.id);
      setWipeResult(`${result.deleted} registros eliminados. Sincroniza para reimportar.`);
      void qc.invalidateQueries({ queryKey: ['kpis'] });
      void qc.invalidateQueries({ queryKey: ['entidades'] });
      void qc.invalidateQueries({ queryKey: ['tendencia'] });
    } catch {
      setWipeResult('Error al limpiar los datos.');
    }
  };

  const handleColDiag = async (): Promise<void> => {
    setColDiagResult(null);
    setColDiagError(null);
    try {
      const result = await colDiagMutation.mutateAsync(conector.id);
      setColDiagResult(result);
    } catch (err) {
      setColDiagError(err instanceof Error ? err.message : 'Sin datos en caché. Sincroniza primero.');
    }
  };

  /**
   * Antes esto era un `void fuenteMutation.mutateAsync(...)` suelto: si el
   * servidor fallaba, el botón giraba un momento y no pasaba nada visible.
   *
   * El código HTTP va en el mensaje a propósito, porque los dos fallos
   * probables se distinguen solo por él: 404 = el backend desplegado no tiene
   * el endpoint; 500 = la columna `es_fuente_activa` no existe.
   */
  const handleFuente = async (): Promise<void> => {
    setFuenteError(null);
    try {
      await fuenteMutation.mutateAsync(conector.id);
    } catch (err) {
      const resp = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
      const status = resp?.status;
      // El `message` de axios solo repite el código que ya mostramos aparte
      // ("Request failed with status code 500"); el del servidor es el que de
      // verdad dice qué pasó.
      const detalle = resp?.data?.message
        ?? (err instanceof Error ? err.message : 'Error desconocido');
      setFuenteError(
        status !== undefined
          ? `No se pudo marcar como fuente (HTTP ${status}): ${detalle}`
          : `No se pudo marcar como fuente: ${detalle}`
      );
    }
  };

  const latestSync = polledHistory?.[0];
  const syncDone = !syncPolling && syncMutation.isSuccess;

  return (
    <div
      className={[
        'connector-card',
        !conector.activo ? 'connector-card--inactive' : '',
        conector.esFuenteActiva ? 'connector-card--fuente' : '',
        hayFuenteActiva && !conector.esFuenteActiva ? 'connector-card--no-fuente' : '',
      ].filter(Boolean).join(' ')}
    >
      <div className="connector-card-header">
        <div className="connector-card-icon">{TIPO_ICONS[conector.tipo]}</div>
        <div className="connector-card-meta">
          <h3 className="connector-card-name">{conector.nombre}</h3>
          <div className="connector-card-badges">
            <span className={TIPO_BADGE_CLASSES[conector.tipo]}>
              {TIPO_LABELS[conector.tipo]}
            </span>
            <span className={`badge ${conector.activo ? 'badge--emerald' : 'badge--slate'}`}>
              {conector.activo ? (
                <>
                  <span className="badge-dot badge-dot--green" />
                  Activo
                </>
              ) : (
                <>
                  <span className="badge-dot badge-dot--gray" />
                  Inactivo
                </>
              )}
            </span>
            {conector.esFuenteActiva && (
              <span className="badge badge--blue" title="El dashboard muestra los datos de esta fuente">
                <span className="badge-dot badge-dot--green" />
                Fuente del dashboard
              </span>
            )}
            {hayFuenteActiva && !conector.esFuenteActiva && (
              <span className="badge badge--gray" title="Esta fuente se guarda y se puede comparar en Diagnóstico, pero el dashboard no la muestra">
                <span className="badge-dot badge-dot--gray" />
                No alimenta el dashboard
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="connector-card-info">
        <div className="connector-info-row" title={`Fecha exacta (COT): ${formatAbsoluteTime(conector.ultimaSync)}`}>
          <Clock size={14} className="connector-info-icon" />
          <span className="connector-info-label">Última sync:</span>
          <span className="connector-info-value" style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <span>{formatRelativeTime(conector.ultimaSync)}</span>
            {conector.ultimaSync && (
              <span style={{ fontSize: 10, color: '#94a3b8' }}>{formatAbsoluteTime(conector.ultimaSync)}</span>
            )}
          </span>
        </div>
        <div className="connector-info-row">
          <Activity size={14} className="connector-info-icon" />
          <span className="connector-info-label">Frecuencia:</span>
          <span className="connector-info-value">
            {FRECUENCIA_LABELS[conector.frecuenciaSync] ?? conector.frecuenciaSync}
          </span>
        </div>
        {hayFuenteActiva && !conector.esFuenteActiva && (
          <div className="connector-card-nota-fuente">
            <Database size={13} />
            {/*
              El texto cambia según `activo` porque si no se contradice: una
              fuente pausada NO se sigue sincronizando, y decirlo haría dudar
              de qué está mirando el usuario.
            */}
            <span>
              {conector.activo ? (
                <>
                  Se sigue sincronizando y se puede comparar en <strong>Diagnóstico</strong>,
                  pero sus cifras no salen en el dashboard.
                </>
              ) : (
                <>Está pausada y tampoco alimenta el dashboard.</>
              )}
            </span>
          </div>
        )}
      </div>

      {/* Persistent status banners (always visible, not just during current session) */}
      {conector.lastSyncEstado === 'FALLIDA' && !syncPolling && !syncMutation.isPending && (
        <div className="connector-test-result connector-test-result--error">
          <XCircle size={14} />
          <span>Última sincronización falló — ver Historial para detalles</span>
        </div>
      )}
      {conector.lastSyncEstado !== 'FALLIDA' && isSyncLate(conector) && !syncPolling && !syncMutation.isPending && (
        <div className="connector-test-result connector-test-result--warning">
          <AlertCircle size={14} />
          <span>Sincronización atrasada — se esperaba hace más de {FRECUENCIA_LABELS[conector.frecuenciaSync].toLowerCase()}</span>
        </div>
      )}

      {/* Test result inline */}
      {testResult && (
        <div
          className={`connector-test-result ${
            testResult.success
              ? 'connector-test-result--success'
              : 'connector-test-result--error'
          }`}
        >
          {testResult.success ? (
            <CheckCircle size={14} />
          ) : (
            <XCircle size={14} />
          )}
          <span>{testResult.message}</span>
          {testResult.latencyMs !== undefined && testResult.success && (
            <span className="connector-test-latency">{testResult.latencyMs}ms</span>
          )}
        </div>
      )}

      {/* Sync status */}
      {syncMutation.isError && (
        <div className="connector-test-result connector-test-result--error">
          <XCircle size={14} />
          <span>Error al iniciar sincronización</span>
        </div>
      )}
      {syncPolling && (
        <div className="connector-test-result connector-test-result--info">
          <Loader2 size={14} className="spin" />
          <span>Sincronizando en segundo plano...</span>
        </div>
      )}
      {syncDone && latestSync && (
        <div
          className={`connector-test-result ${
            latestSync.estado === 'COMPLETADA'
              ? 'connector-test-result--success'
              : latestSync.estado === 'FALLIDA'
              ? 'connector-test-result--error'
              : 'connector-test-result--warning'
          }`}
        >
          {latestSync.estado === 'COMPLETADA' ? (
            <CheckCircle size={14} />
          ) : (
            <XCircle size={14} />
          )}
          <span>
            {latestSync.estado === 'COMPLETADA'
              ? `Sincronizado: ${latestSync.filasNuevas} filas nuevas (${latestSync.filasLeidas} leídas)`
              : latestSync.estado === 'FALLIDA'
              ? 'Error en la sincronización — ver Historial'
              : `Parcial: ${latestSync.filasNuevas} filas nuevas`}
          </span>
        </div>
      )}
      {syncDone && !latestSync && (
        <div className="connector-test-result connector-test-result--info">
          <CheckCircle size={14} />
          <span>Sincronización iniciada — revisa el Historial</span>
        </div>
      )}

      {wipeResult && (
        <div className={`connector-test-result ${wipeMutation.isError ? 'connector-test-result--error' : 'connector-test-result--warning'}`}>
          {wipeMutation.isError ? <XCircle size={14} /> : <CheckCircle size={14} />}
          <span>{wipeResult}</span>
        </div>
      )}

      {colDiagError && (
        <div className="connector-test-result connector-test-result--error">
          <XCircle size={14} />
          <span>{colDiagError}</span>
        </div>
      )}

      {fuenteError && (
        <div className="connector-test-result connector-test-result--error">
          <XCircle size={14} />
          <span>{fuenteError}</span>
        </div>
      )}

      {colDiagResult && (
        <div className="col-diag-panel">
          {(() => {
            const COP = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
            const MESES = ['','Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
            return (
              <>
                <div className="col-diag-title">
                  Totales en BD — {colDiagResult.totalAtenciones.toLocaleString('es-CO')} atenciones · {COP.format(colDiagResult.totalValorBruto)}
                </div>
                <div className="col-diag-sums">
                  {colDiagResult.meses.map((m) => (
                    <div key={`${m.anio}-${m.mes}`} className="col-diag-sum-row">
                      <span className="col-diag-sum-name">{MESES[m.mes]} {m.anio}</span>
                      <span className="col-diag-sum-val">{COP.format(m.totalValorBruto)}</span>
                      <span className="col-diag-sum-name" style={{ color: '#94a3b8' }}>{m.atenciones.toLocaleString('es-CO')} atenc.</span>
                      {m.sinValor > 0 && (
                        <span style={{ color: '#ef4444', fontSize: '10px' }}>{m.sinValor} sin valor</span>
                      )}
                    </div>
                  ))}
                </div>
              </>
            );
          })()}
        </div>
      )}

      <div className="connector-card-actions">
        <button
          type="button"
          className="btn btn--sm btn--primary"
          onClick={() => { void handleSync(); }}
          disabled={syncMutation.isPending || syncPolling || !conector.activo}
          title="Sincronizar ahora"
        >
          {(syncMutation.isPending || syncPolling) ? (
            <Loader2 size={13} className="spin" />
          ) : (
            <RefreshCw size={13} />
          )}
          {syncPolling ? 'Sincronizando...' : 'Sincronizar'}
        </button>

        {esIncremental && (
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => { void handleSyncCompleta(); }}
            disabled={syncMutation.isPending || syncPolling || !conector.activo}
            title="Baja todo el histórico y lo reemplaza (unos 25 minutos). «Sincronizar» solo refresca los últimos meses."
          >
            <Database size={13} />
            Completa
          </button>
        )}

        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={() => { void handleTest(); }}
          disabled={testMutation.isPending || !conector.activo}
          title="Probar conexión"
        >
          {testMutation.isPending ? (
            <Loader2 size={13} className="spin" />
          ) : (
            <Activity size={13} />
          )}
          Probar
        </button>

        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={() => onHistory(conector)}
          title="Ver historial"
        >
          <History size={13} />
          Historial
        </button>

        {!conector.esFuenteActiva && (
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => { void handleFuente(); }}
            disabled={fuenteMutation.isPending}
            title="Hacer que el dashboard muestre los datos de esta fuente"
          >
            {fuenteMutation.isPending ? (
              <Loader2 size={13} className="spin" />
            ) : (
              <Database size={13} />
            )}
            Usar como fuente
          </button>
        )}

        <button
          type="button"
          className="btn btn--sm btn--ghost btn--danger-ghost"
          onClick={() => { void handleWipe(); }}
          disabled={wipeMutation.isPending}
          title="Eliminar todos los datos importados de este conector"
        >
          {wipeMutation.isPending ? (
            <Loader2 size={13} className="spin" />
          ) : (
            <Trash2 size={13} />
          )}
          Limpiar datos
        </button>

        {conector.tipo === 'GOOGLE_SHEETS' && (
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={() => { void handleColDiag(); }}
            disabled={colDiagMutation.isPending}
            title="Ver qué columnas detecta este conector y las sumas por columna"
          >
            {colDiagMutation.isPending ? <Loader2 size={13} className="spin" /> : <Activity size={13} />}
            Columnas
          </button>
        )}

        <div className="connector-card-actions-right">
          <button
            type="button"
            className="btn btn--sm btn--icon"
            onClick={() => onEdit(conector)}
            title="Editar"
          >
            <Edit2 size={14} />
          </button>
          <button
            type="button"
            className="btn btn--sm btn--icon btn--icon-danger"
            onClick={() => onDelete(conector)}
            title="Eliminar"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── SyncHistoryDrawer ────────────────────────────────────────────────────────

interface SyncHistoryDrawerProps {
  conector: Conector;
  onClose: () => void;
}

function SyncHistoryDrawer({
  conector,
  onClose,
}: SyncHistoryDrawerProps): React.ReactElement {
  const { data: history, isLoading } = useSyncHistory(conector.id);

  return (
    <div className="drawer-overlay" onClick={onClose} role="presentation">
      <div
        className="drawer"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Historial de sincronizaciones"
      >
        <div className="drawer-header">
          <div>
            <h2 className="drawer-title">Historial de sincronizaciones</h2>
            <p className="drawer-subtitle">{conector.nombre}</p>
          </div>
          <button
            type="button"
            className="btn btn--sm btn--icon"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {isLoading ? (
            <div className="drawer-loading">
              <Loader2 size={24} className="spin text-blue-500" />
              <span>Cargando historial...</span>
            </div>
          ) : !history || history.length === 0 ? (
            <div className="drawer-empty">
              <History size={40} className="text-slate-300" />
              <p>No hay sincronizaciones registradas</p>
            </div>
          ) : (
            <table className="history-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Filas leídas</th>
                  <th>Filas nuevas</th>
                  <th>Duración</th>
                  <th>Error</th>
                </tr>
              </thead>
              <tbody>
                {history.map((s: Sincronizacion) => {
                  const startDate = parseServerDate(s.iniciadaAt);
                  const duration =
                    s.finalizadaAt
                      ? `${Math.round(
                          (parseServerDate(s.finalizadaAt).getTime() - startDate.getTime()) / 1000
                        )}s`
                      : '—';
                  return (
                    <tr key={s.id}>
                      <td>
                        {parseServerDate(s.iniciadaAt).toLocaleString('es-CO', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                          timeZone: 'America/Bogota',
                        })}
                      </td>
                      <td>
                        <span className={ESTADO_CLASSES[s.estado] ?? 'badge badge--slate'}>
                          {ESTADO_LABELS[s.estado] ?? s.estado}
                        </span>
                      </td>
                      <td>{s.filasLeidas}</td>
                      <td>{s.filasNuevas}</td>
                      <td>{duration}</td>
                      <td>
                        {s.errores ? (
                          <span
                            className="history-error"
                            title={JSON.stringify(s.errores)}
                          >
                            <AlertCircle size={14} />
                            {(s.errores as Record<string, string>)['message'] ?? 'Ver detalle'}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── ConnectorForm (step-by-step modal) ──────────────────────────────────────

type FormStep = 1 | 2;

interface ConnectorFormState {
  nombre: string;
  tipo: TipoConector | '';
  frecuenciaSync: FrecuenciaSync;
  // Sheets fields
  sheetsMode: 'spreadsheet' | 'folder';
  spreadsheetId: string;
  folderId: string;
  fileNamePattern: string;
  sheetName: string;
  credentialsJson: string;
  // REST fields
  baseUrl: string;
  endpoint: string;
  authType: 'none' | 'bearer' | 'basic' | 'apiKeyHeader' | 'login';
  authValue: string;
  authHeaderName: string;
  // Autenticación por login (usuario y contraseña que devuelven un token)
  loginEndpoint: string;
  loginBodyFormat: 'form' | 'json';
  loginUsuario: string;
  loginPassword: string;
  loginTokenPath: string;
  tokenPlacement: 'header' | 'queryParam' | 'both';
  tokenParamName: string;
  tokenHeaderName: string;
  /** Campos fijos extra del cuerpo del login, p. ej. token_authenticator vacío. */
  loginBodyExtra: Array<{ key: string; value: string }>;
  // Paginación
  paginar: boolean;
  paginaParam: string;
  limiteParam: string;
  limite: string;
  totalPaginasPath: string;
  maxPaginas: string;
  // Sincronización incremental
  incremental: boolean;
  incrementalMeses: string;
  incrementalParam: string;
  // Agenda de citas (proyección)
  agenda: boolean;
  agendaCitas: string;
  agendaConvenios: string;
  headers: Array<{ key: string; value: string }>;
  /** Ruta al arreglo dentro del JSON, p. ej. 'data.items'. */
  dataPath: string;
  timeoutSec: string;
  /** Campo canónico -> nombre en el origen. */
  fieldMap: Record<string, string>;
}

/**
 * Los ocho campos que el mapeador de atenciones sabe reconocer.
 *
 * Se declaran aquí porque casi ninguna API devuelve exactamente estos nombres:
 * sin la correspondencia, la sincronización lee los registros pero no logra
 * mapear ninguno.
 */
const CAMPOS_CANONICOS: Array<{ clave: string; etiqueta: string; obligatorio?: boolean }> = [
  { clave: 'fecha', etiqueta: 'Fecha de la atención', obligatorio: true },
  { clave: 'valor', etiqueta: 'Valor facturado', obligatorio: true },
  { clave: 'descripcion', etiqueta: 'Descripción / procedimiento' },
  { clave: 'entidad', etiqueta: 'Entidad o pagador' },
  { clave: 'profesional', etiqueta: 'Profesional' },
  { clave: 'paciente', etiqueta: 'Nombre del paciente' },
  { clave: 'documento', etiqueta: 'Documento del paciente' },
  { clave: 'autorizacion', etiqueta: 'Número de autorización' },
];

const DEFAULT_FORM: ConnectorFormState = {
  nombre: '',
  tipo: '',
  frecuenciaSync: 'daily',
  sheetsMode: 'spreadsheet',
  spreadsheetId: '',
  folderId: '',
  fileNamePattern: '',
  sheetName: '',
  credentialsJson: '',
  baseUrl: '',
  endpoint: '',
  authType: 'none',
  authValue: '',
  authHeaderName: '',
  loginEndpoint: '',
  loginBodyFormat: 'form',
  loginUsuario: '',
  loginPassword: '',
  loginTokenPath: '',
  tokenPlacement: 'header',
  tokenParamName: '',
  tokenHeaderName: '',
  loginBodyExtra: [],
  paginar: false,
  paginaParam: '',
  limiteParam: '',
  limite: '',
  totalPaginasPath: '',
  maxPaginas: '',
  incremental: false,
  incrementalMeses: '',
  incrementalParam: '',
  agenda: false,
  agendaCitas: '',
  agendaConvenios: '',
  headers: [],
  dataPath: '',
  timeoutSec: '',
  fieldMap: {},
};

interface ConnectorModalProps {
  editing: Conector | null;
  onClose: () => void;
}

function ConnectorModal({
  editing,
  onClose,
}: ConnectorModalProps): React.ReactElement {
  const createMutation = useCreateConnector();
  const updateMutation = useUpdateConnector();
  const testNewMutation = useTestNewConnector();
  const testExistingMutation = useTestConnector();

  const [step, setStep] = useState<FormStep>(editing ? 2 : 1);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);

  // Init form from editing conector
  const initFormFromEditing = (): ConnectorFormState => {
    if (!editing) return DEFAULT_FORM;
    const cfg = editing.config as Record<string, unknown>;
    const base: ConnectorFormState = {
      nombre: editing.nombre,
      tipo: editing.tipo,
      frecuenciaSync: editing.frecuenciaSync,
      sheetsMode: 'spreadsheet',
      spreadsheetId: '',
      folderId: '',
      fileNamePattern: '',
      sheetName: '',
      credentialsJson: '',
      baseUrl: '',
      endpoint: '',
      authType: 'none',
      authValue: '',
      authHeaderName: '',
      loginEndpoint: '',
      loginBodyFormat: 'form',
      loginUsuario: '',
      loginPassword: '',
      loginTokenPath: '',
      tokenPlacement: 'header',
      tokenParamName: '',
      tokenHeaderName: '',
      loginBodyExtra: [],
      paginar: false,
      paginaParam: '',
      limiteParam: '',
      limite: '',
      totalPaginasPath: '',
      maxPaginas: '',
      incremental: false,
      incrementalMeses: '',
      incrementalParam: '',
      agenda: false,
      agendaCitas: '',
      agendaConvenios: '',
      headers: [],
      dataPath: '',
      timeoutSec: '',
      fieldMap: {},
    };
    if (editing.tipo === 'GOOGLE_SHEETS') {
      base.folderId = (cfg['folderId'] as string) ?? '';
      base.spreadsheetId = (cfg['spreadsheetId'] as string) ?? '';
      base.sheetsMode = base.folderId ? 'folder' : 'spreadsheet';
      base.fileNamePattern = (cfg['fileNamePattern'] as string) ?? '';
      base.sheetName = (cfg['sheetName'] as string) ?? '';
      base.credentialsJson =
        typeof cfg['credentials'] === 'object'
          ? JSON.stringify(cfg['credentials'], null, 2)
          : (cfg['credentials'] as string) ?? '';
    } else if (editing.tipo === 'REST_API') {
      base.baseUrl = (cfg['baseUrl'] as string) ?? '';
      base.endpoint = (cfg['endpoint'] as string) ?? '';
      base.authType = (cfg[
        'authType'] as 'none' | 'bearer' | 'basic' | 'apiKeyHeader' | 'login') ?? 'none';
      // El backend devuelve las credenciales enmascaradas; si no se tocan, se
      // reenvían tal cual y el servidor repone el valor real.
      base.authValue = (cfg['authValue'] as string) ?? '';
      base.authHeaderName = (cfg['authHeaderName'] as string) ?? '';
      base.loginEndpoint = (cfg['loginEndpoint'] as string) ?? '';
      base.loginBodyFormat = (cfg['loginBodyFormat'] as 'form' | 'json') ?? 'form';
      base.loginUsuario = (cfg['loginUsuario'] as string) ?? '';
      base.loginPassword = (cfg['password'] as string) ?? '';
      base.loginTokenPath = (cfg['loginTokenPath'] as string) ?? '';
      base.tokenPlacement = (cfg['tokenPlacement'] as 'header' | 'queryParam' | 'both') ?? 'header';
      base.tokenParamName = (cfg['tokenParamName'] as string) ?? '';
      base.tokenHeaderName = (cfg['tokenHeaderName'] as string) ?? '';
      base.paginar = Boolean(cfg['paginar']);
      base.paginaParam = (cfg['paginaParam'] as string) ?? '';
      base.limiteParam = (cfg['limiteParam'] as string) ?? '';
      base.limite = cfg['limite'] ? String(cfg['limite']) : '';
      base.totalPaginasPath = (cfg['totalPaginasPath'] as string) ?? '';
      base.maxPaginas = cfg['maxPaginas'] ? String(cfg['maxPaginas']) : '';
      const inc = cfg['incremental'] as { activo?: boolean; ventanaMeses?: number; desdeParam?: string } | undefined;
      base.incremental = inc?.activo === true;
      base.incrementalMeses = inc?.ventanaMeses ? String(inc.ventanaMeses) : '';
      base.incrementalParam = inc?.desdeParam ?? '';
      const ag = cfg['agenda'] as { activo?: boolean; endpointCitas?: string; endpointConvenios?: string } | undefined;
      base.agenda = ag?.activo === true;
      base.agendaCitas = ag?.endpointCitas ?? '';
      base.agendaConvenios = ag?.endpointConvenios ?? '';
      const extra = cfg['loginBodyExtra'] as Record<string, string> | undefined;
      if (extra) {
        base.loginBodyExtra = Object.entries(extra).map(([key, value]) => ({ key, value }));
      }
      base.dataPath = (cfg['dataPath'] as string) ?? '';
      base.timeoutSec = cfg['timeoutSec'] ? String(cfg['timeoutSec']) : '';
      base.fieldMap = (cfg['fieldMap'] as Record<string, string>) ?? {};
      const hdrs = cfg['headers'] as Record<string, string> | undefined;
      if (hdrs) {
        base.headers = Object.entries(hdrs).map(([key, value]) => ({ key, value }));
      }
    }
    return base;
  };

  const [form, setForm] = useState<ConnectorFormState>(initFormFromEditing);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = <K extends keyof ConnectorFormState>(
    key: K,
    value: ConnectorFormState[K]
  ): void => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
    setTestResult(null);
  };

  // Build config object from form
  const buildConfig = (): Record<string, unknown> => {
    if (form.tipo === 'GOOGLE_SHEETS') {
      let credentials: unknown;
      try {
        credentials = JSON.parse(form.credentialsJson);
      } catch {
        credentials = form.credentialsJson;
      }
      if (form.sheetsMode === 'folder') {
        return {
          folderId: form.folderId.trim(),
          ...(form.sheetName.trim() && { sheetName: form.sheetName.trim() }),
          ...(form.fileNamePattern.trim() && { fileNamePattern: form.fileNamePattern.trim() }),
          credentials,
        };
      }
      return {
        spreadsheetId: form.spreadsheetId.trim(),
        ...(form.sheetName.trim() && { sheetName: form.sheetName.trim() }),
        credentials,
      };
    }
    if (form.tipo === 'REST_API') {
      const headersObj: Record<string, string> = {};
      for (const h of form.headers) {
        if (h.key.trim()) headersObj[h.key.trim()] = h.value;
      }
      const fieldMap: Record<string, string> = {};
      for (const [k, v] of Object.entries(form.fieldMap)) {
        if (v.trim()) fieldMap[k] = v.trim();
      }
      const loginExtra: Record<string, string> = {};
      for (const c of form.loginBodyExtra) {
        // Se conserva el valor vacío a propósito: Medifolios exige que
        // `token_authenticator` viaje aunque no lleve contenido.
        if (c.key.trim()) loginExtra[c.key.trim()] = c.value;
      }
      const esLogin = form.authType === 'login';
      return {
        baseUrl: form.baseUrl.trim(),
        ...(form.endpoint.trim() && { endpoint: form.endpoint.trim() }),
        ...(Object.keys(headersObj).length > 0 && { headers: headersObj }),
        authType: form.authType,
        ...(form.authValue && { authValue: form.authValue }),
        ...(form.authType === 'apiKeyHeader' && { authHeaderName: form.authHeaderName.trim() }),
        ...(esLogin && {
          loginEndpoint: form.loginEndpoint.trim(),
          loginBodyFormat: form.loginBodyFormat,
          loginUsuario: form.loginUsuario.trim(),
          password: form.loginPassword,
          loginTokenPath: form.loginTokenPath.trim(),
          tokenPlacement: form.tokenPlacement,
          ...(form.tokenParamName.trim() && { tokenParamName: form.tokenParamName.trim() }),
          ...(form.tokenPlacement === 'both' && form.tokenHeaderName.trim() && {
            tokenHeaderName: form.tokenHeaderName.trim(),
          }),
          ...(Object.keys(loginExtra).length > 0 && { loginBodyExtra: loginExtra }),
        }),
        ...(form.paginar && {
          paginar: true,
          ...(form.paginaParam.trim() && { paginaParam: form.paginaParam.trim() }),
          ...(form.limiteParam.trim() && { limiteParam: form.limiteParam.trim() }),
          ...(form.limite.trim() && { limite: Number(form.limite) }),
          ...(form.totalPaginasPath.trim() && { totalPaginasPath: form.totalPaginasPath.trim() }),
          ...(form.maxPaginas.trim() && { maxPaginas: Number(form.maxPaginas) }),
        }),
        ...(form.incremental && {
          incremental: {
            activo: true,
            ventanaMeses: Number(form.incrementalMeses) || 2,
            desdeParam: form.incrementalParam.trim() || 'fechaDesde',
          },
        }),
        ...(form.agenda && {
          agenda: {
            activo: true,
            endpointCitas: form.agendaCitas.trim() || 'citas/listar',
            endpointConvenios: form.agendaConvenios.trim() || 'catalogos/convenios',
          },
        }),
        ...(form.dataPath.trim() && { dataPath: form.dataPath.trim() }),
        ...(form.timeoutSec.trim() && { timeoutSec: Number(form.timeoutSec) }),
        ...(Object.keys(fieldMap).length > 0 && { fieldMap }),
      };
    }
    return {};
  };

  const validateStep2 = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.nombre.trim()) errs['nombre'] = 'El nombre es requerido';
    if (form.tipo === 'GOOGLE_SHEETS') {
      if (form.sheetsMode === 'folder') {
        if (!form.folderId.trim()) errs['folderId'] = 'El ID de la carpeta es requerido';
      } else {
        if (!form.spreadsheetId.trim()) errs['spreadsheetId'] = 'El ID de la hoja es requerido';
      }
      if (!form.credentialsJson.trim()) errs['credentialsJson'] = 'Las credenciales son requeridas';
    }
    if (form.tipo === 'REST_API') {
      if (form.authType === 'apiKeyHeader' && !form.authHeaderName.trim()) {
        errs['authHeaderName'] = 'Indica el nombre de la cabecera (p. ej. X-Auth-Token)';
      }
      if (form.authType === 'login') {
        if (!form.loginEndpoint.trim()) errs['loginEndpoint'] = 'Indica la ruta del login (p. ej. auth)';
        if (!form.loginUsuario.trim()) errs['loginUsuario'] = 'El usuario es requerido';
        if (!form.loginPassword) errs['loginPassword'] = 'La contraseña es requerida';
        if (!form.loginTokenPath.trim()) {
          errs['loginTokenPath'] = 'Indica dónde viene el token en la respuesta (p. ej. data.token)';
        }
      }
      if (!form.baseUrl.trim()) errs['baseUrl'] = 'La URL base es requerida';
      try {
        new URL(form.baseUrl);
      } catch {
        errs['baseUrl'] = 'URL inválida';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleTest = async (): Promise<void> => {
    if (!validateStep2()) return;
    setTestResult(null);
    try {
      const config = buildConfig();
      if (editing) {
        const result = await testExistingMutation.mutateAsync(editing.id);
        setTestResult(result);
      } else {
        const result = await testNewMutation.mutateAsync({
          nombre: form.nombre,
          tipo: form.tipo as TipoConector,
          config,
        });
        setTestResult(result);
      }
    } catch {
      setTestResult({ success: false, message: 'Error al probar conexión' });
    }
  };

  const handleSave = async (): Promise<void> => {
    if (!validateStep2()) return;
    const config = buildConfig();

    try {
      if (editing) {
        const input: UpdateConnectorInput = {
          nombre: form.nombre,
          config,
          frecuenciaSync: form.frecuenciaSync,
        };
        await updateMutation.mutateAsync({ id: editing.id, input });
      } else {
        const input: CreateConnectorInput = {
          nombre: form.nombre,
          tipo: form.tipo as TipoConector,
          config,
          frecuenciaSync: form.frecuenciaSync,
        };
        await createMutation.mutateAsync(input);
      }
      onClose();
    } catch (err) {
      setErrors({
        save:
          err instanceof Error
            ? err.message
            : 'Error al guardar conector',
      });
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isTesting = testNewMutation.isPending || testExistingMutation.isPending;

  const TIPO_OPTIONS: Array<{
    tipo: TipoConector;
    label: string;
    desc: string;
    icon: React.ReactNode;
    disabled?: boolean;
  }> = [
    {
      tipo: 'GOOGLE_SHEETS',
      label: 'Google Sheets',
      desc: 'Conecta con hojas de cálculo de Google',
      icon: <Database size={32} className="text-emerald-500" />,
    },
    {
      tipo: 'REST_API',
      label: 'REST API',
      desc: 'Conecta con cualquier API HTTP/REST',
      icon: <Globe size={32} className="text-blue-500" />,
    },
    {
      tipo: 'POSTGRESQL',
      label: 'PostgreSQL',
      desc: 'Conexión directa a base de datos',
      icon: <Server size={32} className="text-purple-400" />,
      disabled: true,
    },
  ];

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? 'Editar fuente' : 'Nueva fuente'}
      >
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {editing ? 'Editar fuente' : 'Nueva fuente de datos'}
            </h2>
            {!editing && (
              <p className="modal-step-indicator">
                Paso {step} de 2
              </p>
            )}
          </div>
          <button
            type="button"
            className="btn btn--sm btn--icon"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Step 1: Select type */}
          {step === 1 && (
            <div>
              <p className="modal-section-label">Selecciona el tipo de fuente</p>
              <div className="tipo-grid">
                {TIPO_OPTIONS.map((opt) => (
                  <button
                    key={opt.tipo}
                    type="button"
                    className={[
                      'tipo-card',
                      form.tipo === opt.tipo ? 'tipo-card--selected' : '',
                      opt.disabled ? 'tipo-card--disabled' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => {
                      if (!opt.disabled) setField('tipo', opt.tipo);
                    }}
                    disabled={opt.disabled}
                  >
                    <div className="tipo-card-icon">{opt.icon}</div>
                    <div className="tipo-card-label">{opt.label}</div>
                    <div className="tipo-card-desc">{opt.desc}</div>
                    {opt.disabled && (
                      <span className="tipo-card-soon">Próximamente</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Configure */}
          {step === 2 && (
            <div className="form-stack">
              {/* Nombre */}
              <div className="form-group">
                <label className="form-label" htmlFor="conn-nombre">
                  Nombre
                </label>
                <input
                  id="conn-nombre"
                  type="text"
                  className={`form-input ${errors['nombre'] ? 'form-input--error' : ''}`}
                  value={form.nombre}
                  onChange={(e) => setField('nombre', e.target.value)}
                  placeholder="Ej: Reportes mensuales"
                  autoFocus
                />
                {errors['nombre'] && (
                  <span className="form-error">{errors['nombre']}</span>
                )}
              </div>

              {/* Google Sheets fields */}
              {form.tipo === 'GOOGLE_SHEETS' && (
                <>
                  {/* Mode toggle */}
                  <div className="form-group">
                    <label className="form-label">Fuente</label>
                    <div className="mode-toggle">
                      <button
                        type="button"
                        className={`mode-toggle-btn ${form.sheetsMode === 'spreadsheet' ? 'mode-toggle-btn--active' : ''}`}
                        onClick={() => setField('sheetsMode', 'spreadsheet')}
                      >
                        <Database size={15} />
                        Hoja individual
                      </button>
                      <button
                        type="button"
                        className={`mode-toggle-btn ${form.sheetsMode === 'folder' ? 'mode-toggle-btn--active' : ''}`}
                        onClick={() => setField('sheetsMode', 'folder')}
                      >
                        <Server size={15} />
                        Carpeta de Drive
                      </button>
                    </div>
                    <p className="form-hint">
                      {form.sheetsMode === 'folder'
                        ? 'Sincroniza todas las planillas de una carpeta de Google Drive automáticamente.'
                        : 'Conecta con una sola planilla de Google Sheets.'}
                    </p>
                  </div>

                  {form.sheetsMode === 'spreadsheet' ? (
                    <div className="form-group">
                      <label className="form-label" htmlFor="conn-sheet-id">
                        Spreadsheet ID
                      </label>
                      <input
                        id="conn-sheet-id"
                        type="text"
                        className={`form-input ${errors['spreadsheetId'] ? 'form-input--error' : ''}`}
                        value={form.spreadsheetId}
                        onChange={(e) => setField('spreadsheetId', e.target.value)}
                        placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms"
                      />
                      <p className="form-hint">
                        El ID está en la URL:{' '}
                        <code>docs.google.com/spreadsheets/d/<strong>[ID]</strong>/edit</code>
                      </p>
                      {errors['spreadsheetId'] && (
                        <span className="form-error">{errors['spreadsheetId']}</span>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-folder-id">
                          ID de Carpeta (Google Drive)
                        </label>
                        <input
                          id="conn-folder-id"
                          type="text"
                          className={`form-input ${errors['folderId'] ? 'form-input--error' : ''}`}
                          value={form.folderId}
                          onChange={(e) => setField('folderId', e.target.value)}
                          placeholder="1a2B3c4D5e6F7g8H9i0J..."
                        />
                        <p className="form-hint">
                          El ID está en la URL de Drive:{' '}
                          <code>drive.google.com/drive/folders/<strong>[ID]</strong></code>
                          <br />
                          Comparte la carpeta con el email de la cuenta de servicio.
                        </p>
                        {errors['folderId'] && (
                          <span className="form-error">{errors['folderId']}</span>
                        )}
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-file-pattern">
                          Filtro de archivos <span className="config-optional">(opcional)</span>
                        </label>
                        <input
                          id="conn-file-pattern"
                          type="text"
                          className="form-input"
                          value={form.fileNamePattern}
                          onChange={(e) => setField('fileNamePattern', e.target.value)}
                          placeholder="^CUADRE"
                        />
                        <p className="form-hint">
                          Expresión regular para filtrar archivos por nombre (ignora mayúsculas).
                          Ejemplo: <code>^CUADRE</code> — solo sincroniza archivos cuyo nombre empieza con «CUADRE».
                          Dejar vacío para sincronizar todos los archivos de la carpeta.
                        </p>
                      </div>
                    </>
                  )}

                  <div className="form-group">
                    <label className="form-label" htmlFor="conn-sheet-name">
                      Hoja específica <span className="config-optional">(opcional)</span>
                    </label>
                    <input
                      id="conn-sheet-name"
                      type="text"
                      className="form-input"
                      value={form.sheetName}
                      onChange={(e) => setField('sheetName', e.target.value)}
                      placeholder="BASE_CONSOLIDADA_ANUAL"
                    />
                    <p className="form-hint">
                      Nombre exacto de la hoja a leer. Dejar vacío para detección automática
                      (prioridad: hoja consolidada → hojas de fecha → primera hoja).
                    </p>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="conn-credentials">
                      Credenciales (Service Account JSON)
                    </label>
                    <textarea
                      id="conn-credentials"
                      className={`form-input form-textarea ${errors['credentialsJson'] ? 'form-input--error' : ''}`}
                      value={form.credentialsJson}
                      onChange={(e) => setField('credentialsJson', e.target.value)}
                      placeholder='{"type": "service_account", "project_id": "...", ...}'
                      rows={6}
                    />
                    <p className="form-hint form-hint--warning">
                      La misma clave JSON sirve para todas las fuentes de datos.
                      Se almacena encriptada y nunca aparece en logs.
                    </p>
                    {errors['credentialsJson'] && (
                      <span className="form-error">{errors['credentialsJson']}</span>
                    )}
                  </div>
                </>
              )}

              {/* REST API fields */}
              {form.tipo === 'REST_API' && (
                <>
                  <div className="form-group">
                    <label className="form-label" htmlFor="conn-base-url">
                      URL Base
                    </label>
                    <input
                      id="conn-base-url"
                      type="url"
                      className={`form-input ${errors['baseUrl'] ? 'form-input--error' : ''}`}
                      value={form.baseUrl}
                      onChange={(e) => setField('baseUrl', e.target.value)}
                      placeholder="https://api.ejemplo.com/v1"
                    />
                    {errors['baseUrl'] && (
                      <span className="form-error">{errors['baseUrl']}</span>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="conn-endpoint">
                      Ruta del endpoint
                    </label>
                    <input
                      id="conn-endpoint"
                      type="text"
                      className="form-input"
                      value={form.endpoint}
                      onChange={(e) => setField('endpoint', e.target.value)}
                      placeholder="facturacion/atenciones"
                    />
                    <span className="form-hint">
                      Se cuelga de la URL base. Sin ella se consulta la raíz, que casi
                      nunca devuelve los datos.
                    </span>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      Autenticación
                    </label>
                    <select
                      className="form-input form-select"
                      value={form.authType}
                      onChange={(e) =>
                        setField(
                          'authType',
                          e.target.value as 'none' | 'bearer' | 'basic' | 'apiKeyHeader' | 'login',
                        )
                      }
                    >
                      <option value="none">Sin autenticación</option>
                      <option value="bearer">Bearer token</option>
                      <option value="basic">Basic auth</option>
                      <option value="apiKeyHeader">Token en cabecera propia</option>
                      <option value="login">Login con usuario y contraseña</option>
                    </select>
                    {form.authType === 'login' && (
                      <span className="form-hint">
                        Para APIs que no aceptan un token fijo: el sistema se autentica,
                        guarda el token que le devuelvan y lo renueva solo cuando caduca.
                        Es el caso de Medifolios.
                      </span>
                    )}
                    {form.authType === 'basic' && (
                      <span className="form-hint">
                        Basic auth es usuario y contraseña en base64. Si tu API pide un
                        token en una cabecera propia, usa la última opción.
                      </span>
                    )}
                  </div>

                  {form.authType === 'apiKeyHeader' && (
                    <div className="form-group">
                      <label className="form-label" htmlFor="conn-auth-header">
                        Nombre de la cabecera
                      </label>
                      <input
                        id="conn-auth-header"
                        type="text"
                        className={`form-input ${errors['authHeaderName'] ? 'form-input--error' : ''}`}
                        value={form.authHeaderName}
                        onChange={(e) => setField('authHeaderName', e.target.value)}
                        placeholder="X-Auth-Token"
                      />
                      {errors['authHeaderName'] && (
                        <span className="form-error">{errors['authHeaderName']}</span>
                      )}
                    </div>
                  )}

                  {form.authType === 'login' && (
                    <>
                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-login-endpoint">
                          Ruta del login
                        </label>
                        <input
                          id="conn-login-endpoint"
                          type="text"
                          className={`form-input ${errors['loginEndpoint'] ? 'form-input--error' : ''}`}
                          value={form.loginEndpoint}
                          onChange={(e) => setField('loginEndpoint', e.target.value)}
                          placeholder="auth"
                        />
                        <span className="form-hint">
                          Relativa a la URL base. Para Medifolios: <code>auth</code>
                        </span>
                        {errors['loginEndpoint'] && (
                          <span className="form-error">{errors['loginEndpoint']}</span>
                        )}
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-login-usuario">
                          Usuario
                        </label>
                        <input
                          id="conn-login-usuario"
                          type="text"
                          className={`form-input ${errors['loginUsuario'] ? 'form-input--error' : ''}`}
                          value={form.loginUsuario}
                          onChange={(e) => setField('loginUsuario', e.target.value)}
                          autoComplete="off"
                        />
                        {errors['loginUsuario'] && (
                          <span className="form-error">{errors['loginUsuario']}</span>
                        )}
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-login-password">
                          Contraseña
                        </label>
                        <input
                          id="conn-login-password"
                          type="password"
                          className={`form-input ${errors['loginPassword'] ? 'form-input--error' : ''}`}
                          value={form.loginPassword}
                          onChange={(e) => setField('loginPassword', e.target.value)}
                          autoComplete="new-password"
                        />
                        <span className="form-hint">
                          Se guarda cifrada en el servidor y nunca vuelve al navegador:
                          al editar verás <code>[REDACTED]</code>. Si no la tocas, se conserva.
                        </span>
                        {errors['loginPassword'] && (
                          <span className="form-error">{errors['loginPassword']}</span>
                        )}
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-login-format">
                          Formato del cuerpo del login
                        </label>
                        <select
                          id="conn-login-format"
                          className="form-input form-select"
                          value={form.loginBodyFormat}
                          onChange={(e) =>
                            setField('loginBodyFormat', e.target.value as 'form' | 'json')
                          }
                        >
                          <option value="form">Formulario (x-www-form-urlencoded)</option>
                          <option value="json">JSON</option>
                        </select>
                        <span className="form-hint">Medifolios usa formulario.</span>
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-login-token-path">
                          Dónde viene el token en la respuesta
                        </label>
                        <input
                          id="conn-login-token-path"
                          type="text"
                          className={`form-input ${errors['loginTokenPath'] ? 'form-input--error' : ''}`}
                          value={form.loginTokenPath}
                          onChange={(e) => setField('loginTokenPath', e.target.value)}
                          placeholder="data.token"
                        />
                        <span className="form-hint">
                          Ruta separada por puntos. Para Medifolios: <code>data.token</code>
                        </span>
                        {errors['loginTokenPath'] && (
                          <span className="form-error">{errors['loginTokenPath']}</span>
                        )}
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-token-placement">
                          Cómo se envía el token después
                        </label>
                        <select
                          id="conn-token-placement"
                          className="form-input form-select"
                          value={form.tokenPlacement}
                          onChange={(e) =>
                            setField('tokenPlacement', e.target.value as 'header' | 'queryParam' | 'both')
                          }
                        >
                          <option value="header">En una cabecera</option>
                          <option value="queryParam">Como parámetro en la URL</option>
                          <option value="both">De las dos formas a la vez</option>
                        </select>
                        <span className="form-hint">
                          En Medifolios depende del endpoint: <code>/facturacion/buscar</code> lo
                          espera en la URL y otros en la cabecera. <strong>De las dos formas</strong>
                          {' '}es lo más seguro si no sabes cuál usa el tuyo.
                        </span>
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-token-param">
                          {form.tokenPlacement === 'header'
                            ? 'Nombre de la cabecera'
                            : 'Nombre del parámetro en la URL'}
                        </label>
                        <input
                          id="conn-token-param"
                          type="text"
                          className="form-input"
                          value={form.tokenParamName}
                          onChange={(e) => setField('tokenParamName', e.target.value)}
                          placeholder={form.tokenPlacement === 'header' ? 'X-Auth-Token' : 'token'}
                        />
                      </div>

                      {form.tokenPlacement === 'both' && (
                        <div className="form-group">
                          <label className="form-label" htmlFor="conn-token-header">
                            Nombre de la cabecera
                          </label>
                          <input
                            id="conn-token-header"
                            type="text"
                            className="form-input"
                            value={form.tokenHeaderName}
                            onChange={(e) => setField('tokenHeaderName', e.target.value)}
                            placeholder="X-Auth-Token"
                          />
                        </div>
                      )}

                      <div className="form-group">
                        <div className="form-label-row">
                          <label className="form-label">Campos extra del login</label>
                          <button
                            type="button"
                            className="btn btn--xs btn--ghost"
                            onClick={() =>
                              setField('loginBodyExtra', [
                                ...form.loginBodyExtra,
                                { key: '', value: '' },
                              ])
                            }
                          >
                            <Plus size={12} /> Agregar
                          </button>
                        </div>
                        <span className="form-hint">
                          Medifolios exige <code>token_authenticator</code> aunque vaya vacío.
                        </span>
                        {form.loginBodyExtra.map((c, i) => (
                          <div key={i} className="header-row">
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Campo"
                              value={c.key}
                              onChange={(e) => {
                                const next = [...form.loginBodyExtra];
                                next[i] = { ...next[i]!, key: e.target.value };
                                setField('loginBodyExtra', next);
                              }}
                            />
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Valor (puede ir vacío)"
                              value={c.value}
                              onChange={(e) => {
                                const next = [...form.loginBodyExtra];
                                next[i] = { ...next[i]!, value: e.target.value };
                                setField('loginBodyExtra', next);
                              }}
                            />
                            <button
                              type="button"
                              className="btn btn--sm btn--icon btn--icon-danger"
                              onClick={() =>
                                setField(
                                  'loginBodyExtra',
                                  form.loginBodyExtra.filter((_, j) => j !== i),
                                )
                              }
                              aria-label="Quitar campo"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {form.authType !== 'none' && form.authType !== 'login' && (
                    <div className="form-group">
                      <label className="form-label" htmlFor="conn-auth-value">
                        {form.authType === 'bearer'
                          ? 'Token'
                          : form.authType === 'apiKeyHeader'
                            ? 'Valor del token'
                            : 'Credenciales (base64)'}
                      </label>
                      <input
                        id="conn-auth-value"
                        type="password"
                        className="form-input"
                        value={form.authValue}
                        onChange={(e) => setField('authValue', e.target.value)}
                        placeholder={
                          form.authType === 'bearer'
                            ? 'eyJhbGciOi...'
                            : 'dXNlcjpwYXNz'
                        }
                      />
                    </div>
                  )}

                  {/* Headers */}
                  <div className="form-group">
                    <div className="form-label-row">
                      <label className="form-label">
                        Headers adicionales
                      </label>
                      <button
                        type="button"
                        className="btn btn--xs btn--ghost"
                        onClick={() =>
                          setField('headers', [
                            ...form.headers,
                            { key: '', value: '' },
                          ])
                        }
                      >
                        <Plus size={12} /> Agregar
                      </button>
                    </div>
                    {form.headers.map((h, idx) => (
                      <div key={idx} className="header-row">
                        <input
                          type="text"
                          className="form-input"
                          placeholder="Header"
                          value={h.key}
                          onChange={(e) => {
                            const updated = [...form.headers];
                            updated[idx] = { ...h, key: e.target.value };
                            setField('headers', updated);
                          }}
                        />
                        <input
                          type="text"
                          className="form-input"
                          placeholder="Valor"
                          value={h.value}
                          onChange={(e) => {
                            const updated = [...form.headers];
                            updated[idx] = { ...h, value: e.target.value };
                            setField('headers', updated);
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn--sm btn--icon btn--icon-danger"
                          onClick={() => {
                            const updated = form.headers.filter(
                              (_, i) => i !== idx
                            );
                            setField('headers', updated);
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* ── Paginación ─────────────────────────────────────── */}
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={form.paginar}
                        onChange={(e) => setField('paginar', e.target.checked)}
                        style={{ width: 'auto', margin: 0 }}
                      />
                      La API devuelve los datos por páginas
                    </label>
                    <span className="form-hint">
                      Actívalo si la fuente entrega los registros de a lotes. Sin esto solo se
                      trae el primer lote y <strong>el resto se pierde sin ningún aviso</strong>:
                      el total saldría bajo y nada lo delataría.
                    </span>
                  </div>

                  {form.paginar && (
                    <>
                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-pagina-param">
                          Parámetro de página
                        </label>
                        <input
                          id="conn-pagina-param"
                          type="text"
                          className="form-input"
                          value={form.paginaParam}
                          onChange={(e) => setField('paginaParam', e.target.value)}
                          placeholder="pagina"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-limite-param">
                          Parámetro de tamaño de página
                        </label>
                        <input
                          id="conn-limite-param"
                          type="text"
                          className="form-input"
                          value={form.limiteParam}
                          onChange={(e) => setField('limiteParam', e.target.value)}
                          placeholder="limite"
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-limite">
                          Registros por página
                        </label>
                        <input
                          id="conn-limite"
                          type="number"
                          className="form-input"
                          value={form.limite}
                          onChange={(e) => setField('limite', e.target.value)}
                          placeholder="200"
                          min={1}
                          max={1000}
                        />
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-total-paginas">
                          Dónde viene el total de páginas
                        </label>
                        <input
                          id="conn-total-paginas"
                          type="text"
                          className="form-input"
                          value={form.totalPaginasPath}
                          onChange={(e) => setField('totalPaginasPath', e.target.value)}
                          placeholder="totalPaginas"
                        />
                        <span className="form-hint">
                          Ruta separada por puntos, igual que la del listado. Si la API no lo
                          informa, déjalo vacío: se seguirá pidiendo hasta que una página llegue
                          sin registros.
                        </span>
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-max-paginas">
                          Tope de páginas
                        </label>
                        <input
                          id="conn-max-paginas"
                          type="number"
                          className="form-input"
                          value={form.maxPaginas}
                          onChange={(e) => setField('maxPaginas', e.target.value)}
                          placeholder="500"
                          min={1}
                          max={5000}
                        />
                        <span className="form-hint">
                          Red de seguridad. Si se alcanza, la sincronización falla con un aviso
                          claro en vez de guardar un histórico a medias.
                        </span>
                      </div>
                    </>
                  )}

                  {/* ── Sincronización incremental ─────────────────────── */}
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={form.incremental}
                        onChange={(e) => setField('incremental', e.target.checked)}
                        style={{ width: 'auto', margin: 0 }}
                      />
                      Sincronización incremental
                    </label>
                    <span className="form-hint">
                      En lugar de bajar <strong>todo el histórico</strong> cada vez (con varios
                      años son unos 25 minutos), pide solo los últimos meses y reemplaza solo
                      esas fechas. Cada noche, a las 3 a. m., se hace además una sincronización
                      completa que corrige lo que haya cambiado fuera de esa ventana. Requiere
                      que la API acepte un filtro de fecha de inicio.
                    </span>
                  </div>

                  {form.incremental && (
                    <>
                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-inc-meses">
                          Meses a refrescar
                        </label>
                        <input
                          id="conn-inc-meses"
                          type="number"
                          className="form-input"
                          value={form.incrementalMeses}
                          onChange={(e) => setField('incrementalMeses', e.target.value)}
                          placeholder="2"
                          min={1}
                          max={12}
                        />
                        <span className="form-hint">
                          2 = el mes actual y el anterior. Un consumo puede corregirse hasta que
                          se cierra el mes, así que con 1 los ajustes del mes que acaba de
                          terminar no se refrescarían.
                        </span>
                      </div>

                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-inc-param">
                          Parámetro de fecha de inicio
                        </label>
                        <input
                          id="conn-inc-param"
                          type="text"
                          className="form-input"
                          value={form.incrementalParam}
                          onChange={(e) => setField('incrementalParam', e.target.value)}
                          placeholder="fechaDesde"
                        />
                        <span className="form-hint">
                          Cómo se llama en la API el filtro «desde esta fecha». En Medifolios es
                          <code> fechaDesde</code>.
                        </span>
                      </div>
                    </>
                  )}

                  {/* ── Agenda de citas (proyección) ───────────────────── */}
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={form.agenda}
                        onChange={(e) => setField('agenda', e.target.checked)}
                        style={{ width: 'auto', margin: 0 }}
                      />
                      Agenda de citas (proyección de facturación)
                    </label>
                    <span className="form-hint">
                      Además de los consumos, lee las citas <strong>pendientes</strong> con la misma
                      credencial para proyectar lo que se va a facturar (atendido + agendado). Se
                      sincroniza cada 15 minutos en horario de trabajo, nunca a la vez que los
                      consumos. El usuario de la API necesita el permiso <code>01010202</code>
                      (citas) y, opcionalmente, <code>01041504</code> (convenios); sin el segundo, la
                      EPS se vincula por nombre. El resultado se revisa en Diagnóstico.
                    </span>
                  </div>

                  {form.agenda && (
                    <>
                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-agenda-citas">Endpoint de citas</label>
                        <input
                          id="conn-agenda-citas"
                          type="text"
                          className="form-input"
                          value={form.agendaCitas}
                          onChange={(e) => setField('agendaCitas', e.target.value)}
                          placeholder="citas/listar"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label" htmlFor="conn-agenda-convenios">Endpoint de convenios</label>
                        <input
                          id="conn-agenda-convenios"
                          type="text"
                          className="form-input"
                          value={form.agendaConvenios}
                          onChange={(e) => setField('agendaConvenios', e.target.value)}
                          placeholder="catalogos/convenios"
                        />
                      </div>
                    </>
                  )}

                  {/* ── Correspondencia de campos ──────────────────────── */}
                  <div className="form-group">
                    <label className="form-label">Correspondencia de campos</label>
                    <span className="form-hint">
                      Indica cómo se llama cada dato en la respuesta de la API. Sin esto,
                      la sincronización lee los registros pero no logra guardar ninguno.
                      Déjalo vacío si el nombre ya coincide.
                    </span>
                    <div className="mapeo-campos">
                      {CAMPOS_CANONICOS.map((c) => (
                        <div key={c.clave} className="mapeo-campos__fila">
                          <label className="mapeo-campos__etiqueta" htmlFor={`map-${c.clave}`}>
                            {c.etiqueta}
                            {c.obligatorio && <span className="mapeo-campos__req">*</span>}
                          </label>
                          <input
                            id={`map-${c.clave}`}
                            type="text"
                            className="form-input"
                            placeholder={c.clave}
                            value={form.fieldMap[c.clave] ?? ''}
                            onChange={(e) =>
                              setField('fieldMap', { ...form.fieldMap, [c.clave]: e.target.value })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ── Opciones avanzadas ─────────────────────────────── */}
                  <details className="conn-avanzado">
                    <summary>Opciones avanzadas</summary>
                    <div className="form-group">
                      <label className="form-label" htmlFor="conn-datapath">
                        Ruta al listado dentro del JSON
                      </label>
                      <input
                        id="conn-datapath"
                        type="text"
                        className="form-input"
                        value={form.dataPath}
                        onChange={(e) => setField('dataPath', e.target.value)}
                        placeholder="data.items"
                      />
                      <span className="form-hint">
                        Solo si la respuesta envuelve los registros. Se detectan solas las
                        envolturas habituales: data, datos, items, results, resultado.
                      </span>
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="conn-timeout">
                        Tiempo máximo de espera (segundos)
                      </label>
                      <input
                        id="conn-timeout"
                        type="number"
                        min={1}
                        max={300}
                        className="form-input"
                        value={form.timeoutSec}
                        onChange={(e) => setField('timeoutSec', e.target.value)}
                        placeholder="10"
                      />
                      <span className="form-hint">
                        Cada sincronización pide el histórico completo; 10 segundos suele
                        quedarse corto con volúmenes grandes.
                      </span>
                    </div>
                  </details>
                </>
              )}

              {/* Frecuencia */}
              <div className="form-group">
                <label className="form-label" htmlFor="conn-frecuencia">
                  Frecuencia de sincronización
                </label>
                <select
                  id="conn-frecuencia"
                  className="form-input form-select"
                  value={form.frecuenciaSync}
                  onChange={(e) =>
                    setField('frecuenciaSync', e.target.value as FrecuenciaSync)
                  }
                >
                  {Object.entries(FRECUENCIA_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Test connection button */}
              <div className="form-group">
                <button
                  type="button"
                  className="btn btn--outline btn--full"
                  onClick={() => { void handleTest(); }}
                  disabled={isTesting}
                >
                  {isTesting ? (
                    <Loader2 size={15} className="spin" />
                  ) : (
                    <Activity size={15} />
                  )}
                  Probar conexión
                </button>

                {testResult && (
                  <div
                    className={`test-result-box ${
                      testResult.success
                        ? 'test-result-box--success'
                        : 'test-result-box--error'
                    }`}
                  >
                    {testResult.success ? (
                      <CheckCircle size={16} />
                    ) : (
                      <XCircle size={16} />
                    )}
                    <div>
                      <p className="test-result-msg">{testResult.message}</p>
                      {testResult.latencyMs !== undefined && testResult.success && (
                        <p className="test-result-latency">
                          Latencia: {testResult.latencyMs}ms
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Save error */}
              {errors['save'] && (
                <div className="test-result-box test-result-box--error">
                  <AlertCircle size={16} />
                  <p>{errors['save']}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          {step === 1 ? (
            <>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={onClose}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={!form.tipo}
                onClick={() => setStep(2)}
              >
                Continuar
                <ChevronRight size={16} />
              </button>
            </>
          ) : (
            <>
              {!editing && (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setStep(1)}
                >
                  Atrás
                </button>
              )}
              {editing && (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={onClose}
                >
                  Cancelar
                </button>
              )}
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => { void handleSave(); }}
                disabled={isSaving}
              >
                {isSaving ? (
                  <Loader2 size={15} className="spin" />
                ) : null}
                {editing ? 'Guardar cambios' : 'Crear fuente'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── DeleteConfirmModal ───────────────────────────────────────────────────────

interface DeleteConfirmProps {
  conector: Conector;
  onClose: () => void;
}

function DeleteConfirmModal({
  conector,
  onClose,
}: DeleteConfirmProps): React.ReactElement {
  const deleteMutation = useDeleteConnector();

  const handleDelete = async (): Promise<void> => {
    await deleteMutation.mutateAsync(conector.id);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <div
        className="modal modal--sm"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-body" style={{ textAlign: 'center', padding: '2rem' }}>
          <div className="delete-icon-wrap">
            <Trash2 size={32} className="text-red-500" />
          </div>
          <h2 className="modal-title" style={{ marginBottom: '0.5rem' }}>
            ¿Eliminar fuente?
          </h2>
          <p className="modal-subtitle">
            Se desactivará <strong>{conector.nombre}</strong>. El historial de
            sincronizaciones se conservará.
          </p>
        </div>
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => { void handleDelete(); }}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? (
              <Loader2 size={14} className="spin" />
            ) : null}
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Conectores(): React.ReactElement {
  const { data: conectores, isLoading, error } = useConnectors();
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editingConector, setEditingConector] = useState<Conector | null>(null);
  const [deletingConector, setDeletingConector] = useState<Conector | null>(null);
  const [historyConector, setHistoryConector] = useState<Conector | null>(null);
  const [orphanResult, setOrphanResult] = useState<string | null>(null);
  const orphanMutation = useDeleteOrphanData();

  const handleEdit = (c: Conector): void => {
    setEditingConector(c);
    setShowModal(true);
  };

  const handleCloseModal = (): void => {
    setShowModal(false);
    setEditingConector(null);
  };

  const handleCleanOrphan = async (): Promise<void> => {
    if (!window.confirm(
      '¿Eliminar los registros de atenciones de prueba (sin conector asignado)?\n\nEstos son datos ficticios del sistema que no provienen de ninguna fuente real. Esta acción no se puede deshacer.'
    )) return;
    setOrphanResult(null);
    try {
      const result = await orphanMutation.mutateAsync();
      setOrphanResult(`${result.deleted} registros de prueba eliminados.`);
      void qc.invalidateQueries({ queryKey: ['kpis'] });
      void qc.invalidateQueries({ queryKey: ['entidades'] });
      void qc.invalidateQueries({ queryKey: ['tendencia'] });
    } catch {
      setOrphanResult('Error al limpiar los registros de prueba.');
    }
  };

  return (
    <div className="page">
      {/* Page header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Fuentes de Datos</h1>
          <p className="page-subtitle">
            Gestiona las conexiones a tus fuentes de información
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {orphanResult && (
            <span style={{ fontSize: '0.8rem', color: orphanMutation.isError ? '#ef4444' : '#10b981' }}>
              {orphanResult}
            </span>
          )}
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => { void handleCleanOrphan(); }}
            disabled={orphanMutation.isPending}
            title="Eliminar registros de prueba sin conector asignado"
          >
            {orphanMutation.isPending ? <Loader2 size={14} className="spin" /> : <Trash2 size={14} />}
            Limpiar pruebas
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setShowModal(true)}
          >
            <Plus size={16} />
            Nueva fuente
          </button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="page-loading">
          <Loader2 size={32} className="spin text-blue-500" />
          <span>Cargando fuentes de datos...</span>
        </div>
      ) : error ? (
        <div className="page-error">
          <AlertCircle size={32} className="text-red-500" />
          <p>Error al cargar fuentes de datos</p>
          <p className="page-error-detail">
            {error instanceof Error ? error.message : 'Error desconocido'}
          </p>
        </div>
      ) : !conectores || conectores.length === 0 ? (
        <div className="page-empty">
          <Database size={48} className="text-slate-300" />
          <h2 className="page-empty-title">Sin fuentes configuradas</h2>
          <p className="page-empty-text">
            Agrega tu primera fuente de datos para comenzar a sincronizar
            información.
          </p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setShowModal(true)}
          >
            <Plus size={16} />
            Agregar fuente
          </button>
        </div>
      ) : (
        <>
        {conectores.length > 1 && !conectores.some((c) => c.esFuenteActiva) && (
          <div
            className="entidades-config-banner"
            style={{ background: '#fff7ed', borderColor: '#fdba74', color: '#9a3412', marginBottom: '1rem' }}
          >
            <AlertCircle size={14} />
            <span>
              Hay <strong>{conectores.length} fuentes</strong> y ninguna marcada como fuente del
              dashboard, así que los reportes están <strong>sumando todas</strong>. Si dos
              fuentes cubren el mismo mes, esa facturación aparece duplicada. Marca una con
              <strong> Usar como fuente</strong>.
            </span>
          </div>
        )}
        <div className="connectors-grid">
          {conectores.map((c) => (
            <ConnectorCard
              key={c.id}
              conector={c}
              hayFuenteActiva={conectores.some((x) => x.esFuenteActiva)}
              onEdit={handleEdit}
              onDelete={setDeletingConector}
              onHistory={setHistoryConector}
            />
          ))}
        </div>
        </>
      )}

      {/* Modals */}
      {showModal && (
        <ConnectorModal
          editing={editingConector}
          onClose={handleCloseModal}
        />
      )}

      {deletingConector && (
        <DeleteConfirmModal
          conector={deletingConector}
          onClose={() => setDeletingConector(null)}
        />
      )}

      {historyConector && (
        <SyncHistoryDrawer
          conector={historyConector}
          onClose={() => setHistoryConector(null)}
        />
      )}
    </div>
  );
}
