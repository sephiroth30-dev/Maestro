import {
  analizarCamposCitas, parametrosDiagnostico, type AnalisisCampos, type ParametrosDiagnostico,
} from '../../src/services/citas-campos';

const ruta = (a: AnalisisCampos, r: string) => a.rutas.find((x) => x.ruta === r);

/**
 * Regla de privacidad en una sola función: ninguna ruta sensible o fuera de la lista
 * blanca puede traer valores, ni el resultado completo contener un texto sensible.
 */
function sinFugas(a: AnalisisCampos, textosProhibidos: string[]): boolean {
  const json = JSON.stringify(a);
  if (textosProhibidos.some((t) => json.includes(t))) return false;
  return a.rutas.every((r) => !(r.sensible && (r.valores || r.distintos !== undefined)));
}

const filaTipo = (extra: Record<string, unknown> = {}) => ({
  codAsignacion: 1,
  estadoCita: { codEstado: 'I', nomEstado: 'Incumplida' },
  paciente: { nombre: 'MARIA PEREZ GOMEZ', documento: '1020304050' },
  observacion: 'Paciente llamó y dijo que no podía',
  ...extra,
});

describe('aplanado de campos', () => {
  it('recorre anidados y arreglos, y cuenta presencia y valor por ruta', () => {
    const a = analizarCamposCitas([
      { id: 1, estadoCita: { codEstado: 'I' }, servicios: [{ cod: 5 }, { cod: 6 }], etiquetas: ['a', 'b'], vacio: '' },
      { id: 2, estadoCita: { codEstado: 'C' }, servicios: [], etiquetas: [], vacio: null },
    ]);
    expect(a.totalFilas).toBe(2);
    expect(ruta(a, 'estadoCita.codEstado')).toMatchObject({ filas: 2, conValor: 2, tipos: ['string'] });
    // Una ruta cuenta una vez por fila aunque el arreglo traiga varios elementos.
    expect(ruta(a, 'servicios[].cod')).toMatchObject({ filas: 1, conValor: 1, tipos: ['number'] });
    expect(ruta(a, 'servicios[]')).toMatchObject({ filas: 1, conValor: 0, tipos: ['array'] });
    expect(ruta(a, 'etiquetas[]')).toMatchObject({ filas: 2, conValor: 1, tipos: ['array', 'string'] });
    expect(ruta(a, 'vacio')).toMatchObject({ filas: 2, conValor: 0, tipos: ['null', 'string'] });
  });

  it('una clave que parece un dato (número, texto con espacios) no se copia a la ruta', () => {
    const a = analizarCamposCitas([{ porDocumento: { '1020304050': 1, 'MARIA PEREZ': 2 } }]);
    expect(JSON.stringify(a)).not.toContain('1020304050');
    expect(JSON.stringify(a)).not.toContain('MARIA');
    expect(ruta(a, 'porDocumento.*')).toBeDefined();
  });
});

describe('privacidad de los valores', () => {
  it('un campo de la lista blanca muestra sus valores con conteo', () => {
    const a = analizarCamposCitas([filaTipo(), filaTipo(), filaTipo({ estadoCita: { codEstado: 'C', nomEstado: 'Cumplida' } })]);
    expect(ruta(a, 'estadoCita.codEstado')).toMatchObject({
      sensible: false, distintos: 2, valores: [{ valor: 'I', filas: 2 }, { valor: 'C', filas: 1 }],
    });
  });

  it('paciente.nombre jamás muestra valores y se marca sensible', () => {
    const a = analizarCamposCitas([filaTipo(), filaTipo({ paciente: { nombre: 'JUAN RUIZ', documento: '99' } })]);
    const n = ruta(a, 'paciente.nombre')!;
    expect(n.sensible).toBe(true);
    expect(n.valores).toBeUndefined();
    expect(n.distintos).toBeUndefined();
    expect(n.filas).toBe(2);
    expect(sinFugas(a, ['MARIA', 'JUAN', '1020304050'])).toBe(true);
  });

  it('un campo fuera de la lista blanca (observación) solo da conteo y tipo', () => {
    const a = analizarCamposCitas([filaTipo()]);
    const o = ruta(a, 'observacion')!;
    expect(o).toMatchObject({ filas: 1, conValor: 1, tipos: ['string'], sensible: false });
    expect(o.valores).toBeUndefined();
  });

  it('un campo de la lista blanca bajo una ruta de persona NO muestra valores (la privacidad gana)', () => {
    const a = analizarCamposCitas([{ paciente: { tipoDocumento: 'CC', estado: 'ACTIVO' } }]);
    expect(ruta(a, 'paciente.tipoDocumento')).toMatchObject({ sensible: true });
    expect(ruta(a, 'paciente.tipoDocumento')!.valores).toBeUndefined();
    expect(ruta(a, 'paciente.estado')!.valores).toBeUndefined();
  });

  it('más de 12 valores distintos: solo el conteo de distintos', () => {
    const filas = Array.from({ length: 15 }, (_, i) => ({ motivo: `motivo ${i}` }));
    const m = ruta(analizarCamposCitas(filas), 'motivo')!;
    expect(m.distintos).toBe(15);
    expect(m.valores).toBeUndefined();
  });

  it('exactamente 12 distintos sí se muestran', () => {
    const filas = Array.from({ length: 12 }, (_, i) => ({ motivo: `m${i}` }));
    expect(ruta(analizarCamposCitas(filas), 'motivo')!.valores).toHaveLength(12);
  });

  it('valores de más de 40 caracteres no se muestran (pueden ser observaciones)', () => {
    const largo = 'x'.repeat(41);
    const a = analizarCamposCitas([{ motivo: largo }, { motivo: 'corto' }, { motivo: 'x'.repeat(40) }]);
    const m = ruta(a, 'motivo')!;
    expect(JSON.stringify(a)).not.toContain(largo);
    expect(m.valores?.map((v) => v.valor).sort()).toEqual(['corto', 'x'.repeat(40)].sort());
    expect(m.conValor).toBe(3);
  });

  it('solo texto o número: un objeto o booleano en un campo de lista blanca no se muestra', () => {
    const a = analizarCamposCitas([{ estado: true }, { estado: { a: 1 } }]);
    expect(ruta(a, 'estado')!.valores).toBeUndefined();
  });

  it('mutación: sin la lista blanca (muestra todo) la regla de privacidad FALLA', () => {
    const filas = [filaTipo(), filaTipo()];
    const textos = ['MARIA', '1020304050', 'Paciente llamó'];
    expect(sinFugas(analizarCamposCitas(filas), textos)).toBe(true);

    // «Quitar» las barreras: lista blanca que acepta todo y ninguna ruta sensible.
    const mutado = analizarCamposCitas(filas, { listaBlanca: /.*/, sensibles: /(?!)/ });
    expect(ruta(mutado, 'paciente.nombre')!.valores).toBeDefined();
    expect(sinFugas(mutado, textos)).toBe(false);

    // Restaurado: las opciones por omisión vuelven a proteger.
    expect(sinFugas(analizarCamposCitas(filas), textos)).toBe(true);
  });
});

describe('coincidencias de reprogramación', () => {
  it('«reprogramada» en una observación cuenta 1 por ruta y no devuelve el texto', () => {
    const a = analizarCamposCitas([
      filaTipo({ observacion: 'Cita REPROGRAMADA por el paciente Maria Perez' }),
      filaTipo(),
    ]);
    expect(a.coincidenciasReprogramacion).toEqual([{ ruta: 'observacion', filas: 1 }]);
    expect(ruta(a, 'observacion')!.valores).toBeUndefined();
    expect(JSON.stringify(a)).not.toMatch(/reprogramada|Maria Perez/i);
  });

  it('detecta las variantes y agrupa por ruta (una fila cuenta una vez por ruta)', () => {
    const a = analizarCamposCitas([
      { nota: 'se reagendó', otra: { texto: 'cambio de fecha' } },
      { nota: 'Aplazada', otra: { texto: 'se cambió de cita' } },
      { nota: 're-agend. y reagend.', otra: { texto: 'nada' } },
      { nota: 'ok' },
    ]);
    expect(a.coincidenciasReprogramacion).toEqual([
      { ruta: 'nota', filas: 3 },
      { ruta: 'otra.texto', filas: 2 },
    ]);
  });

  it('sin textos que coincidan no hay coincidencias', () => {
    expect(analizarCamposCitas([filaTipo()]).coincidenciasReprogramacion).toEqual([]);
  });
});

describe('casos límite', () => {
  it('fila vacía: cuenta la fila y no inventa rutas', () => {
    const a = analizarCamposCitas([{}]);
    expect(a.totalFilas).toBe(1);
    expect(a.rutas).toEqual([]);
    expect(a.coincidenciasReprogramacion).toEqual([]);
  });

  it('sin filas', () => {
    expect(analizarCamposCitas([])).toEqual({ totalFilas: 0, rutas: [], coincidenciasReprogramacion: [] });
  });

  it('una fila que no es objeto no rompe', () => {
    const a = analizarCamposCitas([null, 'texto suelto', 7]);
    expect(a.totalFilas).toBe(3);
    expect(ruta(a, '(fila)')).toMatchObject({ filas: 2, tipos: ['number', 'string'] });
  });
});

describe('parámetros del diagnóstico', () => {
  // 2026-12-02 15:00 UTC = 10:00 en Bogotá.
  const ahora = new Date('2026-12-02T15:00:00Z');
  const ok = (q: Record<string, unknown>) => parametrosDiagnostico(q, ahora) as ParametrosDiagnostico;

  it('por omisión: incumplidas, 14 días hasta ayer, 100 filas', () => {
    expect(ok({})).toEqual({ estado: 'I', dias: 14, limite: 100, desde: '2026-11-18', hasta: '2026-12-01' });
  });

  it('pendientes: de hoy hacia adelante', () => {
    expect(ok({ estado: 'p', dias: '7' })).toMatchObject({ estado: 'P', desde: '2026-12-02', hasta: '2026-12-09' });
  });

  it('recorta dias a 31 y limite a 200', () => {
    expect(ok({ estado: 'C', dias: '500', limite: '9999' })).toMatchObject({ estado: 'C', dias: 31, limite: 200 });
  });

  it('rechaza un estado raro o valores que no son números', () => {
    expect(parametrosDiagnostico({ estado: 'X' }, ahora)).toHaveProperty('error');
    expect(parametrosDiagnostico({ dias: 'abc' }, ahora)).toHaveProperty('error');
    expect(parametrosDiagnostico({ limite: '1.5' }, ahora)).toHaveProperty('error');
  });
});
