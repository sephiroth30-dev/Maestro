import { festivosColombia, esFestivoCO } from '../../src/services/festivos-co';
import { esDiaHabil, contarDiasHabiles, diasHabilesRestantesDesde } from '../../src/services/dias-habiles';
import { diasHabilesDelMes } from '../../src/services/tv-serie';

const d = (iso: string): Date => new Date(`${iso}T00:00:00Z`);

describe('festivos de Colombia: listas oficiales', () => {
  it('2026', () => {
    expect(festivosColombia(2026)).toEqual([
      '2026-01-01', '2026-01-12', '2026-03-23', '2026-04-02', '2026-04-03', '2026-05-01',
      '2026-05-18', '2026-06-08', '2026-06-15', '2026-06-29', '2026-07-20', '2026-08-07',
      '2026-08-17', '2026-10-12', '2026-11-02', '2026-11-16', '2026-12-08', '2026-12-25',
    ]);
  });

  it('2027 (1 may, 7 ago y 25 dic caen sábado: siguen siendo festivos de la lista)', () => {
    expect(festivosColombia(2027)).toEqual([
      '2027-01-01', '2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-01',
      '2027-05-10', '2027-05-31', '2027-06-07', '2027-07-05', '2027-07-20', '2027-08-07',
      '2027-08-16', '2027-10-18', '2027-11-01', '2027-11-15', '2027-12-08', '2027-12-25',
    ]);
  });

  it('esFestivoCO coincide con la lista y rechaza lo que no lo es', () => {
    expect(esFestivoCO('2026-11-16')).toBe(true);
    expect(esFestivoCO('2026-11-11')).toBe(false);   // 11 nov cae miércoles: se traslada al 16
    expect(esFestivoCO('2026-11-01')).toBe(false);   // 1 nov cae domingo: se traslada al 2
    expect(esFestivoCO('2026-11-02')).toBe(true);
    expect(esFestivoCO('2026-11-03')).toBe(false);
    expect(esFestivoCO('basura')).toBe(false);
    expect(esFestivoCO('2026-1-2')).toBe(false);
  });
});

describe('festivos de Colombia: Semana Santa y casos borde', () => {
  it('Jueves y Viernes Santo según la Pascua (2026-04-05, 2027-03-28, 2028-04-16)', () => {
    expect(esFestivoCO('2026-04-02') && esFestivoCO('2026-04-03')).toBe(true);
    expect(esFestivoCO('2027-03-25') && esFestivoCO('2027-03-26')).toBe(true);
    expect(esFestivoCO('2028-04-13') && esFestivoCO('2028-04-14')).toBe(true);
    // Pascua 2028 = 16 abr: Ascensión +43 = 29 may, Corpus +64 = 19 jun, Sagrado Corazón +71 = 26 jun.
    expect(esFestivoCO('2028-05-29')).toBe(true);
    expect(esFestivoCO('2028-06-19')).toBe(true);
    expect(esFestivoCO('2028-06-26')).toBe(true);
    // El domingo de Pascua en sí no es festivo de la lista (ya es domingo).
    expect(esFestivoCO('2028-04-16')).toBe(false);
  });

  it('29 de febrero de 2028 (bisiesto): día normal, y no rompe las fechas siguientes', () => {
    expect(esFestivoCO('2028-02-29')).toBe(false);
    expect(esDiaHabil(2028, 2, 29)).toBe(true);   // martes
    expect(esFestivoCO('2028-03-20')).toBe(true); // 19 mar 2028 cae domingo: pasa al lunes 20
  });

  it('año 2030: Pascua el 21 abr; 29 jun (sábado) y Sagrado Corazón caen el mismo lunes 1 jul (sin duplicar)', () => {
    const f = festivosColombia(2030);
    expect(f).toContain('2030-04-18');
    expect(f).toContain('2030-04-19');
    expect(f).toContain('2030-06-03');
    expect(f).toContain('2030-06-24');
    expect(f.filter((x) => x === '2030-07-01')).toHaveLength(1);
    expect(f).toHaveLength(17);
    expect(f).toContain('2030-01-07');   // 6 ene cae domingo
  });

  it('cadenas lunes/domingo: si ya es lunes se queda; si es domingo pasa al día siguiente', () => {
    expect(esFestivoCO('2027-11-01')).toBe(true);    // lunes: se queda
    expect(esFestivoCO('2027-11-08')).toBe(false);   // no se corre otra semana
    expect(esFestivoCO('2022-08-15')).toBe(true);    // lunes: se queda
    expect(esFestivoCO('2027-08-15')).toBe(false);   // domingo
    expect(esFestivoCO('2027-08-16')).toBe(true);
  });

  it('los fijos no se trasladan aunque caigan en fin de semana', () => {
    expect(esFestivoCO('2027-05-01')).toBe(true);    // sábado
    expect(esFestivoCO('2027-12-25')).toBe(true);    // sábado
    expect(esFestivoCO('2027-12-27')).toBe(false);
  });

  it('para cualquier año: ordenada, sin repetidos, y cada traslado cae en lunes', () => {
    for (let a = 2000; a <= 2100; a++) {
      const f = festivosColombia(a);
      expect([...f].sort()).toEqual(f);
      expect(new Set(f).size).toBe(f.length);
      for (const x of f) expect(x.startsWith(`${a}-`)).toBe(true);
      // Los festivos «Emiliani» (mes, día) caen en el primer lunes desde esa fecha (inclusive).
      for (const [mes, dia] of [[1, 6], [3, 19], [6, 29], [8, 15], [10, 12], [11, 1], [11, 11]] as const) {
        const dow = new Date(Date.UTC(a, mes - 1, dia)).getUTCDay();
        const esperado = new Date(Date.UTC(a, mes - 1, dia + ((8 - dow) % 7))).toISOString().slice(0, 10);
        expect(f).toContain(esperado);
        expect(d(esperado).getUTCDay()).toBe(1);
      }
    }
  });

  it('devolver la lista no deja mutar la caché', () => {
    festivosColombia(2026).push('2026-02-02');
    expect(esFestivoCO('2026-02-02')).toBe(false);
    expect(festivosColombia(2026)).toHaveLength(18);
  });
});

describe('días hábiles sin festivos', () => {
  it('un festivo entre semana no es hábil; un sábado, domingo o día normal, según su caso', () => {
    expect(esDiaHabil(2026, 11, 16)).toBe(false);   // lunes festivo
    expect(esDiaHabil(2026, 11, 17)).toBe(true);
    expect(esDiaHabil(2026, 11, 14)).toBe(false);   // sábado
  });

  it('diasHabilesDelMes: dic-2026 (23 de lunes a viernes − festivos 8 y 25) = 21', () => {
    expect(diasHabilesDelMes(2026, 12)).toBe(21);
  });
  it('diasHabilesDelMes: nov-2026 (21 − festivos 2 y 16) = 19', () => {
    expect(diasHabilesDelMes(2026, 11)).toBe(19);
  });
  it('diasHabilesDelMes: ene-2027 (21 − festivos 1 y 11) = 19', () => {
    expect(diasHabilesDelMes(2027, 1)).toBe(19);
  });
  it('diasHabilesDelMes: mar-2027 (23 − festivos 22, 25 y 26) = 20', () => {
    expect(diasHabilesDelMes(2027, 3)).toBe(20);
  });
  it('diasHabilesDelMes: un mes sin festivos (feb-2028, bisiesto) sigue en 21', () => {
    expect(diasHabilesDelMes(2028, 2)).toBe(21);
  });

  it('contarDiasHabiles: rango con festivos en medio', () => {
    expect(contarDiasHabiles(d('2026-11-02'), d('2026-11-06'))).toBe(4);    // lunes festivo
    expect(contarDiasHabiles(d('2026-11-09'), d('2026-11-13'))).toBe(5);    // semana limpia
    expect(contarDiasHabiles(d('2027-03-22'), d('2027-03-28'))).toBe(2);    // lun, jue y vie festivos
    expect(contarDiasHabiles(d('2026-12-24'), d('2027-01-12'))).toBe(11);   // cruza de año: 25 dic, 1 y 11 ene
    expect(contarDiasHabiles(d('2026-12-08'), d('2026-12-08'))).toBe(0);    // un solo día, festivo
    expect(contarDiasHabiles(d('2026-12-10'), d('2026-12-10'))).toBe(1);
  });

  it('contarDiasHabiles ignora la hora de las fechas de entrada', () => {
    expect(contarDiasHabiles(new Date('2026-11-02T13:45:00Z'), new Date('2026-11-06T00:00:00Z'))).toBe(4);
  });

  describe('diasHabilesRestantesDesde (hoy no cuenta)', () => {
    it('a mitad de mes, sin contar el lunes festivo que falta', () => {
      // Hoy mar 10 nov 2026: quedan 11–13, 16–20, 23–27 y 30 = 14, menos el festivo del 16.
      expect(diasHabilesRestantesDesde(11, 2026, d('2026-11-10'))).toBe(13);
      // Hoy vie 13 nov: quedan 16–20, 23–27 y 30 = 11, menos el 16.
      expect(diasHabilesRestantesDesde(11, 2026, d('2026-11-13'))).toBe(10);
    });

    it('hoy mismo festivo: no cuenta como restante (ni como hábil)', () => {
      // Lun 2 nov (festivo): quedan 3–6, 9–13, 16–20, 23–27 y 30 = 20, menos el 16.
      expect(diasHabilesRestantesDesde(11, 2026, d('2026-11-02'))).toBe(19);
      // Mar 8 dic (festivo): quedan 9–11, 14–18, 21–25, 28–31 = 17, menos el 25.
      expect(diasHabilesRestantesDesde(12, 2026, d('2026-12-08'))).toBe(16);
    });

    it('un festivo entre hoy y fin de mes se descuenta', () => {
      // Mié 23 dic: quedan 24, 25 (festivo), 28, 29, 30 y 31.
      expect(diasHabilesRestantesDesde(12, 2026, d('2026-12-23'))).toBe(5);
      // Vie 25 dic (festivo): quedan 28–31.
      expect(diasHabilesRestantesDesde(12, 2026, d('2026-12-25'))).toBe(4);
    });

    it('mes con 0 restantes: el último día del mes, o los que quedan son festivo/fin de semana', () => {
      expect(diasHabilesRestantesDesde(12, 2026, d('2026-12-31'))).toBe(0);
      // Jue 31 dic 2026 es último día; para un caso con festivo al final: nov-2026 tras el vie 27 solo queda el lun 30.
      expect(diasHabilesRestantesDesde(11, 2026, d('2026-11-30'))).toBe(0);
      // Mar-2027: desde el mar 23 quedan 24 y 29–31; los festivos 25 y 26 no cuentan.
      expect(diasHabilesRestantesDesde(3, 2027, d('2027-03-23'))).toBe(4);
      // Fin de semana al cierre: jul-2027 termina el sábado... desde el vie 30 solo queda el sáb 31 → 0.
      expect(diasHabilesRestantesDesde(7, 2027, d('2027-07-30'))).toBe(0);
    });

    it('otro mes distinto al actual: todo el mes, sin festivos', () => {
      expect(diasHabilesRestantesDesde(12, 2026, d('2026-11-10'))).toBe(21);
      expect(diasHabilesRestantesDesde(1, 2027, d('2026-12-30'))).toBe(19);
    });
  });
});
