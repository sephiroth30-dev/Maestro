import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Aviso «Sin presupuesto cargado»: se enseña en lugar de un «0 %» o un «$0 meta» cuando el
 * periodo no tiene presupuesto. Sin él, un mes recién estrenado (enero, antes de cargar la
 * meta del año) se leería como un mes en cero. Solo el ADMIN ve el enlace a Presupuestos.
 */
export default function SinPresupuesto({
  esAdmin,
  periodo = 'mes',
}: {
  esAdmin: boolean;
  periodo?: 'mes' | 'periodo';
}): React.ReactElement {
  return (
    <span data-testid="sin-presupuesto">
      <strong>Sin presupuesto cargado</strong> para este {periodo}.
      {esAdmin && (
        <>
          {' '}
          <Link to="/admin/configuracion?tab=presupuestos">Cargarlo en Configuración → Presupuestos</Link>
        </>
      )}
    </span>
  );
}
