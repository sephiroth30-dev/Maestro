/**
 * Días hábiles de la clínica: lunes a viernes SIN festivos de Colombia (la clínica no atiende en festivos).
 * Lógica pura, sin base de datos ni red, para poder probarla aparte.
 */
import { esFestivoCO } from './festivos-co.js';

const pad = (n: number): string => String(n).padStart(2, '0');

/** ¿Es día hábil? `mes` va de 1 a 12. Lunes a viernes que no sea festivo. */
export function esDiaHabil(anio: number, mes: number, dia: number): boolean {
  const dow = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
  if (dow < 1 || dow > 5) return false;
  return !esFestivoCO(`${anio}-${pad(mes)}-${pad(dia)}`);
}

/** Días hábiles de [inicio, fin] (ambos incluidos; fechas UTC). */
export function contarDiasHabiles(inicio: Date, fin: Date): number {
  let n = 0;
  const cur = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth(), inicio.getUTCDate()));
  while (cur.getTime() <= fin.getTime()) {
    if (esDiaHabil(cur.getUTCFullYear(), cur.getUTCMonth() + 1, cur.getUTCDate())) n++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return n;
}

/**
 * Días hábiles que faltan del mes a partir de mañana (hoy no cuenta, sea hábil o festivo).
 * `hoy` es la fecha del calendario de la clínica, leída con los métodos UTC.
 */
export function diasHabilesRestantesDesde(mesIdx: number, anio: number, hoy: Date): number {
  const hoyDia = hoy.getUTCDate();
  const hoyMes = hoy.getUTCMonth() + 1;
  const hoyAnio = hoy.getUTCFullYear();
  const ultimo = new Date(Date.UTC(anio, mesIdx, 0)).getUTCDate();
  const desde = (hoyAnio === anio && hoyMes === mesIdx) ? hoyDia + 1 : 1;
  let n = 0;
  for (let d = desde; d <= ultimo; d++) {
    if (esDiaHabil(anio, mesIdx, d)) n++;
  }
  return n;
}
