"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.esDiaHabil = esDiaHabil;
exports.contarDiasHabiles = contarDiasHabiles;
exports.diasHabilesRestantesDesde = diasHabilesRestantesDesde;
/**
 * Días hábiles de la clínica: lunes a viernes SIN festivos de Colombia (la clínica no atiende en festivos).
 * Lógica pura, sin base de datos ni red, para poder probarla aparte.
 */
const festivos_co_js_1 = require("./festivos-co.js");
const pad = (n) => String(n).padStart(2, '0');
/** ¿Es día hábil? `mes` va de 1 a 12. Lunes a viernes que no sea festivo. */
function esDiaHabil(anio, mes, dia) {
    const dow = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
    if (dow < 1 || dow > 5)
        return false;
    return !(0, festivos_co_js_1.esFestivoCO)(`${anio}-${pad(mes)}-${pad(dia)}`);
}
/** Días hábiles de [inicio, fin] (ambos incluidos; fechas UTC). */
function contarDiasHabiles(inicio, fin) {
    let n = 0;
    const cur = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth(), inicio.getUTCDate()));
    while (cur.getTime() <= fin.getTime()) {
        if (esDiaHabil(cur.getUTCFullYear(), cur.getUTCMonth() + 1, cur.getUTCDate()))
            n++;
        cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return n;
}
/**
 * Días hábiles que faltan del mes a partir de mañana (hoy no cuenta, sea hábil o festivo).
 * `hoy` es la fecha del calendario de la clínica, leída con los métodos UTC.
 */
function diasHabilesRestantesDesde(mesIdx, anio, hoy) {
    const hoyDia = hoy.getUTCDate();
    const hoyMes = hoy.getUTCMonth() + 1;
    const hoyAnio = hoy.getUTCFullYear();
    const ultimo = new Date(Date.UTC(anio, mesIdx, 0)).getUTCDate();
    const desde = (hoyAnio === anio && hoyMes === mesIdx) ? hoyDia + 1 : 1;
    let n = 0;
    for (let d = desde; d <= ultimo; d++) {
        if (esDiaHabil(anio, mesIdx, d))
            n++;
    }
    return n;
}
//# sourceMappingURL=dias-habiles.js.map