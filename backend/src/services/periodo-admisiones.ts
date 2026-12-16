import { mesAnioEnBogota } from './agenda-ventana.js';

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
export function enforceAdmisionesPeriod<T extends { mes_idx: number; anio: number; start_date?: string; end_date?: string }>(
  rol: string,
  params: T,
  ahora: Date = new Date(),
): T {
  if (rol !== 'ADMISIONES') return params;
  const { mes, anio } = mesAnioEnBogota(ahora);
  return {
    ...params,
    mes_idx: mes,
    anio,
    start_date: undefined,
    end_date: undefined,
  };
}
