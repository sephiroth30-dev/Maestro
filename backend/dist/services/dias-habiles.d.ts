/** ¿Es día hábil? `mes` va de 1 a 12. Lunes a viernes que no sea festivo. */
export declare function esDiaHabil(anio: number, mes: number, dia: number): boolean;
/** Días hábiles de [inicio, fin] (ambos incluidos; fechas UTC). */
export declare function contarDiasHabiles(inicio: Date, fin: Date): number;
/**
 * Días hábiles que faltan del mes a partir de mañana (hoy no cuenta, sea hábil o festivo).
 * `hoy` es la fecha del calendario de la clínica, leída con los métodos UTC.
 */
export declare function diasHabilesRestantesDesde(mesIdx: number, anio: number, hoy: Date): number;
//# sourceMappingURL=dias-habiles.d.ts.map