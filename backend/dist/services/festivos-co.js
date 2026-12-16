"use strict";
/**
 * Festivos de Colombia, CALCULADOS para cualquier año (sin tablas por año), sin base de datos ni red.
 *
 * Reglas (Ley 51 de 1983, «Ley Emiliani»):
 *  - Fijos: 1 ene, 1 may, 20 jul, 7 ago, 8 dic, 25 dic.
 *  - Trasladados al lunes siguiente (si ya cae lunes, se quedan): 6 ene, 19 mar, 29 jun, 15 ago,
 *    12 oct, 1 nov, 11 nov.
 *  - Semana Santa (desde el Domingo de Pascua): Jueves Santo (Pascua−3) y Viernes Santo (Pascua−2),
 *    que NO se trasladan.
 *  - Con Pascua, trasladados al lunes: Ascensión (Pascua+39 → lunes = +43), Corpus Christi
 *    (Pascua+60 → +64) y Sagrado Corazón (Pascua+68 → +71).
 *
 * Todo con aritmética UTC sobre `Date.UTC`: el resultado no depende de la zona horaria del servidor.
 * La clínica NO atiende en festivos: se usan para descontarlos de los días hábiles.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.festivosColombia = festivosColombia;
exports.esFestivoCO = esFestivoCO;
const MS_DIA = 86_400_000;
const pad = (n) => String(n).padStart(2, '0');
function aIso(ms) {
    const d = new Date(ms);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}
/** Domingo de Pascua (calendario gregoriano; algoritmo anónimo de Meeus/Jones/Butcher), en ms UTC. */
function domingoDePascua(anio) {
    const a = anio % 19;
    const b = Math.floor(anio / 100);
    const c = anio % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31);
    const dia = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(anio, mes - 1, dia);
}
/** Lleva una fecha (ms UTC) al lunes siguiente; si ya es lunes, se queda. */
function alLunes(ms) {
    const dow = new Date(ms).getUTCDay(); // 0 = domingo
    return ms + ((8 - dow) % 7) * MS_DIA;
}
const cache = new Map();
function calcular(anio) {
    const hit = cache.get(anio);
    if (hit)
        return hit;
    const fecha = (mes, dia) => Date.UTC(anio, mes - 1, dia);
    const pascua = domingoDePascua(anio);
    const desdePascua = (dias) => pascua + dias * MS_DIA;
    const ms = [
        // Fijos
        fecha(1, 1), fecha(5, 1), fecha(7, 20), fecha(8, 7), fecha(12, 8), fecha(12, 25),
        // Trasladados al lunes siguiente
        alLunes(fecha(1, 6)), alLunes(fecha(3, 19)), alLunes(fecha(6, 29)), alLunes(fecha(8, 15)),
        alLunes(fecha(10, 12)), alLunes(fecha(11, 1)), alLunes(fecha(11, 11)),
        // Semana Santa (no se trasladan)
        desdePascua(-3), desdePascua(-2),
        // Con Pascua, trasladados al lunes: Ascensión, Corpus Christi, Sagrado Corazón
        alLunes(desdePascua(39)), alLunes(desdePascua(60)), alLunes(desdePascua(68)),
    ];
    const lista = [...new Set(ms.map(aIso))].sort();
    const entrada = { lista, set: new Set(lista) };
    cache.set(anio, entrada);
    return entrada;
}
/** Festivos de Colombia de un año, como `YYYY-MM-DD` y ordenados. */
function festivosColombia(anio) {
    return [...calcular(anio).lista];
}
/** ¿La fecha `YYYY-MM-DD` es festivo en Colombia? Una fecha ilegible no es festivo. */
function esFestivoCO(fechaIso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaIso))
        return false;
    return calcular(Number(fechaIso.slice(0, 4))).set.has(fechaIso);
}
//# sourceMappingURL=festivos-co.js.map