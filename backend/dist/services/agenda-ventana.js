"use strict";
/**
 * Fechas de la agenda en hora de Colombia, sin base de datos ni red.
 *
 * Colombia no tiene horario de verano: UTC-5 todo el año. Se calcula siempre en
 * hora de la clínica y no en la del servidor: a las 9 p. m. del 31 de octubre ya
 * es 1 de noviembre en UTC, y con el reloj del servidor la ventana de citas
 * saltaría un día (y de mes) antes de tiempo.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MESES_ADELANTE_MAX = exports.MESES_ADELANTE_MIN = exports.MESES_ADELANTE_DEFECTO = void 0;
exports.hoyEnBogota = hoyEnBogota;
exports.mesAnioEnBogota = mesAnioEnBogota;
exports.parseMesesAdelante = parseMesesAdelante;
exports.ventanaCitas = ventanaCitas;
exports.enHorarioLaboral = enHorarioLaboral;
exports.diasAntes = diasAntes;
const OFFSET_BOGOTA_MS = -5 * 60 * 60 * 1000;
const pad = (n) => String(n).padStart(2, '0');
function aBogota(ahora) {
    return new Date(ahora.getTime() + OFFSET_BOGOTA_MS);
}
/** «Hoy» en la clínica, `YYYY-MM-DD`. */
function hoyEnBogota(ahora) {
    const l = aBogota(ahora);
    return `${l.getUTCFullYear()}-${pad(l.getUTCMonth() + 1)}-${pad(l.getUTCDate())}`;
}
/**
 * Mes (1-12) y año actuales en la clínica. Es la única fuente para decidir «el mes
 * en curso» en reportes: de 7:00 p. m. a 11:59 p. m. del último día del mes el reloj
 * UTC del servidor ya está en el mes siguiente (y a fin de año, en el año siguiente).
 */
function mesAnioEnBogota(ahora = new Date()) {
    const l = aBogota(ahora);
    return { mes: l.getUTCMonth() + 1, anio: l.getUTCFullYear() };
}
/** Meses por delante que se cargan de agenda si no se configura otra cosa. */
exports.MESES_ADELANTE_DEFECTO = 6;
exports.MESES_ADELANTE_MIN = 1;
exports.MESES_ADELANTE_MAX = 12;
/**
 * Valor de `AGENDA_MESES_ADELANTE`: entero de 1 a 12. Vacío, nulo, no numérico, decimal
 * o fuera de rango → el valor por defecto (6); nunca lanza: una variable mal escrita no
 * debe impedir que arranque la app.
 */
function parseMesesAdelante(valor) {
    const t = typeof valor === 'number' ? String(valor) : (valor ?? '').trim();
    if (!/^\d+$/.test(t))
        return exports.MESES_ADELANTE_DEFECTO;
    const n = Number(t);
    return n >= exports.MESES_ADELANTE_MIN && n <= exports.MESES_ADELANTE_MAX ? n : exports.MESES_ADELANTE_DEFECTO;
}
/**
 * Rango de fechas de citas a sincronizar: de HOY al último día del mes
 * `mesesAdelante` meses después (1 = el mes siguiente; por defecto 6; tope 12).
 *
 * Cuántos meses se cargan lo decide `AGENDA_MESES_ADELANTE` (los llamadores pasan
 * `env.AGENDA_MESES_ADELANTE`): más meses permiten ver más lejos la agenda, pero
 * cuestan más páginas a Medifolios en cada sincronización.
 */
function ventanaCitas(ahora, mesesAdelante = exports.MESES_ADELANTE_DEFECTO) {
    const l = aBogota(ahora);
    const meses = Math.min(exports.MESES_ADELANTE_MAX, Math.max(0, Math.floor(mesesAdelante)));
    // Día 0 del mes siguiente al último de la ventana = último día de la ventana.
    const ultimo = new Date(Date.UTC(l.getUTCFullYear(), l.getUTCMonth() + meses + 1, 0));
    return {
        desde: hoyEnBogota(ahora),
        hasta: `${ultimo.getUTCFullYear()}-${pad(ultimo.getUTCMonth() + 1)}-${pad(ultimo.getUTCDate())}`,
    };
}
/**
 * ¿Es horario de trabajo de la clínica? Lunes a sábado, de 6:00 a 19:59.
 *
 * Fuera de ese horario la agenda no cambia de forma que importe, y sincronizarla
 * cada 15 minutos toda la noche solo cargaría a Medifolios sin aportar nada.
 */
function enHorarioLaboral(ahora) {
    const l = aBogota(ahora);
    const dia = l.getUTCDay(); // 0 = domingo
    const hora = l.getUTCHours();
    return dia >= 1 && dia <= 6 && hora >= 6 && hora < 20;
}
/** `YYYY-MM-DD` menos `n` días (calendario, sin zona horaria de por medio). */
function diasAntes(iso, n) {
    const [y, m, d] = iso.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d - n));
    return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
//# sourceMappingURL=agenda-ventana.js.map