import { useEffect, useState } from 'react';
import { listarBitacora } from '../../api/reportes';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';

const COLORES_ACCION = {
  CREAR: 'badge-success',
  EDITAR: 'badge-warning',
  DESACTIVAR: 'badge-danger',
  IMPORTAR: 'badge-success',
  MOVIMIENTO_INVENTARIO: 'badge-neutral',
};

export default function AuditoriaList() {
  const [entradas, setEntradas] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    listarBitacora({ limite: 200 })
      .then(setEntradas)
      .finally(() => setCargando(false));
  }, []);

  const columnas = [
    {
      clave: 'creado_en',
      encabezado: 'Fecha',
      render: (e) => new Date(e.creado_en).toLocaleString('es-CR'),
    },
    { clave: 'nombre_usuario', encabezado: 'Usuario', render: (e) => e.nombre_usuario || 'Sistema' },
    {
      clave: 'accion',
      encabezado: 'Acción',
      render: (e) => <span className={`badge ${COLORES_ACCION[e.accion] || 'badge-neutral'}`}>{e.accion}</span>,
    },
    { clave: 'tabla_afectada', encabezado: 'Tabla', render: (e) => e.tabla_afectada || '—' },
    { clave: 'detalle', encabezado: 'Detalle', render: (e) => e.detalle || '—' },
  ];

  return (
    <div>
      <PageHeader titulo="Auditoría" descripcion="Historial de acciones realizadas en el sistema (últimos 200 registros)." />
      <div className="card">
        <DataTable columnas={columnas} filas={entradas} cargando={cargando} vacioTitulo="Todavía no hay actividad registrada" />
      </div>
    </div>
  );
}
