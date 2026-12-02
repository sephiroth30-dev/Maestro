"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MENSAJE_OCUPADO = void 0;
exports.revisarCamposCitas = revisarCamposCitas;
const logger_js_1 = require("../config/logger.js");
const connector_service_js_1 = require("./connector.service.js");
const sync_lock_service_js_1 = require("./sync-lock.service.js");
const citas_sync_service_js_1 = require("./citas-sync.service.js");
const citas_campos_js_1 = require("./citas-campos.js");
exports.MENSAJE_OCUPADO = 'Hay una sincronización en curso; inténtalo en unos minutos';
async function revisarCamposCitas(conectorId, params, ahora = new Date()) {
    const candado = await (0, sync_lock_service_js_1.adquirirCandadoSync)(conectorId);
    if (!candado)
        return { ok: false, motivo: 'ocupado', mensaje: exports.MENSAJE_OCUPADO };
    try {
        const conector = await connector_service_js_1.connectorService.getById(conectorId);
        const cfg = (0, citas_sync_service_js_1.configAgenda)(conector);
        if (!cfg)
            return { ok: false, motivo: 'sin_agenda', mensaje: 'La agenda de citas no está activada en este conector' };
        const filas = await (0, citas_sync_service_js_1.pedirCitasCrudas)(conector, cfg, { fechaInicial: params.desde, fechaFinal: params.hasta, estadoCita: params.estado }, params.limite);
        const analisis = (0, citas_campos_js_1.analizarCamposCitas)(filas);
        // Solo conteos: nunca se registra el contenido de las filas.
        logger_js_1.logger.info('Diagnóstico de campos de citas', {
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
    }
    finally {
        await candado.liberar();
    }
}
//# sourceMappingURL=citas-campos.service.js.map