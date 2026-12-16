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
/** Festivos de Colombia de un año, como `YYYY-MM-DD` y ordenados. */
export declare function festivosColombia(anio: number): string[];
/** ¿La fecha `YYYY-MM-DD` es festivo en Colombia? Una fecha ilegible no es festivo. */
export declare function esFestivoCO(fechaIso: string): boolean;
//# sourceMappingURL=festivos-co.d.ts.map