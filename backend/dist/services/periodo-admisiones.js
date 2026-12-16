"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enforceAdmisionesPeriod = enforceAdmisionesPeriod;
const agenda_ventana_js_1 = require("./agenda-ventana.js");
/**
 * ADMISIONES solo ve el mes en curso: se sobrescribe cualquier período pedido.
 *
 * Es imprescindible anular también `start_date`/`end_date`: `buildDateWhere`
 * PREFIERE el rango y descarta `mes_idx`/`anio` cuando ambas fechas vienen, así
 * que sobrescribir solo el mes deja el candado abierto — bastaría pedir
 * `?start_date=2020-01-01&end_date=2030-12-31` para llevarse el histórico completo.
 *
 * El «mes en curso» es el de la hora de Colombia, no el del reloj del servidor
 * (UTC): `ahora` se inyecta para poder probarlo.
 */
function enforceAdmisionesPeriod(rol, params, ahora = new Date()) {
    if (rol !== 'ADMISIONES')
        return params;
    const { mes, anio } = (0, agenda_ventana_js_1.mesAnioEnBogota)(ahora);
    return {
        ...params,
        mes_idx: mes,
        anio,
        start_date: undefined,
        end_date: undefined,
    };
}
//# sourceMappingURL=periodo-admisiones.js.map