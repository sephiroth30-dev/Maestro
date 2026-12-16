/**
 * Fechas de la agenda en hora de Colombia, sin base de datos ni red.
 *
 * Colombia no tiene horario de verano: UTC-5 todo el año. Se calcula siempre en
 * hora de la clínica y no en la del servidor: a las 9 p. m. del 31 de octubre ya
 * es 1 de noviembre en UTC, y con el reloj del servidor la ventana de citas
 * saltaría un día (y de mes) antes de tiempo.
 */
/** «Hoy» en la clínica, `YYYY-MM-DD`. */
export declare function hoyEnBogota(ahora: Date): string;
/**
 * Mes (1-12) y año actuales en la clínica. Es la única fuente para decidir «el mes
 * en curso» en reportes: de 7:00 p. m. a 11:59 p. m. del último día del mes el reloj
 * UTC del servidor ya está en el mes siguiente (y a fin de año, en el año siguiente).
 */
export declare function mesAnioEnBogota(ahora?: Date): {
    mes: number;
    anio: number;
};
/** Meses por delante que se cargan de agenda si no se configura otra cosa. */
export declare const MESES_ADELANTE_DEFECTO = 6;
export declare const MESES_ADELANTE_MIN = 1;
export declare const MESES_ADELANTE_MAX = 12;
/**
 * Valor de `AGENDA_MESES_ADELANTE`: entero de 1 a 12. Vacío, nulo, no numérico, decimal
 * o fuera de rango → el valor por defecto (6); nunca lanza: una variable mal escrita no
 * debe impedir que arranque la app.
 */
export declare function parseMesesAdelante(valor: string | number | null | undefined): number;
/**
 * Rango de fechas de citas a sincronizar: de HOY al último día del mes
 * `mesesAdelante` meses después (1 = el mes siguiente; por defecto 6; tope 12).
 *
 * Cuántos meses se cargan lo decide `AGENDA_MESES_ADELANTE` (los llamadores pasan
 * `env.AGENDA_MESES_ADELANTE`): más meses permiten ver más lejos la agenda, pero
 * cuestan más páginas a Medifolios en cada sincronización.
 */
export declare function ventanaCitas(ahora: Date, mesesAdelante?: number): {
    desde: string;
    hasta: string;
};
/**
 * ¿Es horario de trabajo de la clínica? Lunes a sábado, de 6:00 a 19:59.
 *
 * Fuera de ese horario la agenda no cambia de forma que importe, y sincronizarla
 * cada 15 minutos toda la noche solo cargaría a Medifolios sin aportar nada.
 */
export declare function enHorarioLaboral(ahora: Date): boolean;
/** `YYYY-MM-DD` menos `n` días (calendario, sin zona horaria de por medio). */
export declare function diasAntes(iso: string, n: number): string;
//# sourceMappingURL=agenda-ventana.d.ts.map