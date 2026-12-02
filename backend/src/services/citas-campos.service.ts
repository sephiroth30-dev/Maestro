import { logger } from '../config/logger.js';
import { connectorService } from './connector.service.js';
import { adquirirCandadoSync } from './sync-lock.service.js';
import { configAgenda, pedirCitasCrudas } from './citas-sync.service.js';
import {
  analizarCamposCitas,
  type AnalisisCampos,
  type EstadoDiagnostico,
  type ParametrosDiagnostico,
} from './citas-campos.js';

/**
 * Diagnóstico de campos de /citas/listar (solo lectura). Ver `citas-campos.ts` para
 * lo que se devuelve y la política de privacidad.
 *
 * Hace UNA petición (una página de `limite` filas) con el candado compartido del
 * conector —comparte token con las sincronizaciones y Medifolios emite uno solo por
 * usuario—. Si el candado está ocupado NO espera. No escribe en la base de negocio.
 */

export interface ResultadoCamposCitas extends AnalisisCampos {
  estado: EstadoDiagnostico;
  rango: { desde: string; hasta: string };
  ejecutadoEn: string;
}

export type RespuestaCamposCitas =
  | { ok: true; resultado: ResultadoCamposCitas }
  | { ok: false; motivo: 'ocupado' | 'sin_agenda'; mensaje: string };

export const MENSAJE_OCUPADO = 'Hay una sincronización en curso; inténtalo en unos minutos';

export async function revisarCamposCitas(
  conectorId: string,
  params: ParametrosDiagnostico,
  ahora: Date = new Date(),
): Promise<RespuestaCamposCitas> {
  const candado = await adquirirCandadoSync(conectorId);
  if (!candado) return { ok: false, motivo: 'ocupado', mensaje: MENSAJE_OCUPADO };
  try {
    const conector = await connectorService.getById(conectorId);
    const cfg = configAgenda(conector);
    if (!cfg) return { ok: false, motivo: 'sin_agenda', mensaje: 'La agenda de citas no está activada en este conector' };

    const filas = await pedirCitasCrudas(
      conector, cfg,
      { fechaInicial: params.desde, fechaFinal: params.hasta, estadoCita: params.estado },
      params.limite,
    );
    const analisis = analizarCamposCitas(filas);
    // Solo conteos: nunca se registra el contenido de las filas.
    logger.info('Diagnóstico de campos de citas', {
      conectorId, estado: params.estado, desde: params.desde, hasta: params.hasta, filas: analisis.totalFilas, rutas: analisis.rutas.length,
    });
    return {
      ok: true,
      resultado: {
        ...analisis,
        estado: params.estado,
        rango: { desde: params.desde, hasta: params.hasta },
        ejecutadoEn: ahora.toISOString(),
      },
    };
  } finally {
    await candado.liberar();
  }
}
