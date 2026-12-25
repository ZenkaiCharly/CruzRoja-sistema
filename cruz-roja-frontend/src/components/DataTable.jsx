import Spinner from './Spinner';
import EmptyState from './EmptyState';

/**
 * Tabla genérica.
 * columnas: [{ clave, encabezado, render? }]
 * filas: arreglo de objetos
 * acciones: (fila) => ReactNode  (botones de editar/eliminar, etc.)
 */
export default function DataTable({ columnas, filas, cargando, acciones, vacioTitulo = 'Sin registros', vacioDescripcion }) {
  if (cargando) return <Spinner />;

  if (!filas || filas.length === 0) {
    return <EmptyState titulo={vacioTitulo} descripcion={vacioDescripcion} />;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columnas.map((c) => (
              <th key={c.clave}>{c.encabezado}</th>
            ))}
            {acciones && <th style={{ textAlign: 'right' }}>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={fila.id}>
              {columnas.map((c) => (
                <td key={c.clave}>{c.render ? c.render(fila) : (fila[c.clave] ?? '—')}</td>
              ))}
              {acciones && (
                <td>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>{acciones(fila)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
