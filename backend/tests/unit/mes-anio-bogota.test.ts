import { mesAnioEnBogota } from '../../src/services/agenda-ventana';
import { enforceAdmisionesPeriod } from '../../src/services/periodo-admisiones';

describe('mesAnioEnBogota', () => {
  it('31-dic-2026 23:59 hora de Colombia sigue siendo diciembre de 2026', () => {
    expect(mesAnioEnBogota(new Date('2026-12-31T23:59:00-05:00'))).toEqual({ mes: 12, anio: 2026 });
  });

  it('1-ene-2027 00:00 hora de Colombia ya es enero de 2027', () => {
    expect(mesAnioEnBogota(new Date('2027-01-01T00:00:00-05:00'))).toEqual({ mes: 1, anio: 2027 });
  });

  it('el límite exacto en UTC: 04:59:59Z aún es diciembre, 05:00:00Z ya es enero', () => {
    expect(mesAnioEnBogota(new Date('2027-01-01T04:59:59Z'))).toEqual({ mes: 12, anio: 2026 });
    expect(mesAnioEnBogota(new Date('2027-01-01T05:00:00Z'))).toEqual({ mes: 1, anio: 2027 });
  });

  it('31-dic de 19:00 a 23:59 hora de Colombia (reloj UTC ya en enero) sigue siendo diciembre', () => {
    for (const hora of ['19:00:00', '21:30:00', '23:59:59']) {
      expect(mesAnioEnBogota(new Date(`2026-12-31T${hora}-05:00`))).toEqual({ mes: 12, anio: 2026 });
    }
  });

  it('fin de febrero bisiesto: 29-feb-2028 23:59 COT sigue siendo febrero; 00:00 del 1-mar ya es marzo', () => {
    expect(mesAnioEnBogota(new Date('2028-02-29T23:59:59-05:00'))).toEqual({ mes: 2, anio: 2028 });
    expect(mesAnioEnBogota(new Date('2028-03-01T00:00:00-05:00'))).toEqual({ mes: 3, anio: 2028 });
  });

  it('el cruce ocurre en cualquier mes: 30-jun 23:30 COT sigue siendo junio', () => {
    // 2026-07-01T04:30Z: el reloj UTC ya está en julio.
    expect(mesAnioEnBogota(new Date('2026-07-01T04:30:00Z'))).toEqual({ mes: 6, anio: 2026 });
    expect(mesAnioEnBogota(new Date('2026-06-30T23:30:00-05:00'))).toEqual({ mes: 6, anio: 2026 });
  });

  it('a mediodía de un día cualquiera coincide con el mes del calendario', () => {
    expect(mesAnioEnBogota(new Date('2026-12-16T12:00:00-05:00'))).toEqual({ mes: 12, anio: 2026 });
  });
});

describe('enforceAdmisionesPeriod', () => {
  const pedido = {
    mes_idx: 3,
    anio: 2020,
    start_date: '2020-01-01',
    end_date: '2030-12-31',
    entidad_id: 'x',
  };

  it('para ADMISIONES fuerza el mes en curso de Colombia y anula el rango de fechas', () => {
    const r = enforceAdmisionesPeriod('ADMISIONES', pedido, new Date('2026-12-16T12:00:00-05:00'));
    expect(r).toMatchObject({ mes_idx: 12, anio: 2026, start_date: undefined, end_date: undefined, entidad_id: 'x' });
  });

  it('la noche del 31-dic (19:00–23:59 COT) sigue en diciembre de 2026, no en enero de 2027', () => {
    for (const hora of ['19:00:00', '23:59:59']) {
      const r = enforceAdmisionesPeriod('ADMISIONES', pedido, new Date(`2026-12-31T${hora}-05:00`));
      expect(r.mes_idx).toBe(12);
      expect(r.anio).toBe(2026);
    }
  });

  it('a las 00:00 COT del 1-ene pasa a enero de 2027', () => {
    const r = enforceAdmisionesPeriod('ADMISIONES', pedido, new Date('2027-01-01T00:00:00-05:00'));
    expect(r.mes_idx).toBe(1);
    expect(r.anio).toBe(2027);
  });

  it('otros roles no se tocan', () => {
    expect(enforceAdmisionesPeriod('ADMIN', pedido, new Date('2026-12-31T23:59:00-05:00'))).toBe(pedido);
  });
});
