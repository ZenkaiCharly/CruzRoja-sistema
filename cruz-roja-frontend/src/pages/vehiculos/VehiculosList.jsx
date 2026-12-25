import { useEffect, useState, useCallback } from 'react';
import { listarVehiculos, crearVehiculo, actualizarVehiculo, eliminarVehiculo } from '../../api/vehiculos';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import AutoForm from '../../components/AutoForm';

const CAMPOS = [
  { name: 'codigo', label: 'Código (ej: AMB-01)', type: 'text', required: true },
  {
    name: 'tipo',
    label: 'Tipo',
    type: 'select',
    opciones: [
      { value: 'Ambulancia', label: 'Ambulancia' },
      { value: 'Estación', label: 'Estación' },
      { value: 'Otro', label: 'Otro' },
    ],
  },
  { name: 'nombre', label: 'Nombre', type: 'text', required: true, span: 2 },
  { name: 'placa', label: 'Placa' , type: 'text' },
  { name: 'marca', label: 'Marca', type: 'text' },
  { name: 'modelo', label: 'Modelo', type: 'text' },
  { name: 'anio', label: 'Año', type: 'number', min: 1970 },
];

export default function VehiculosList() {
  const { mostrar } = useToast();
  const [vehiculos, setVehiculos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    listarVehiculos()
      .then(setVehiculos)
      .finally(() => setCargando(false));
  }, []);

  useEffect(cargar, [cargar]);

  const guardar = async (datos) => {
    setEnviando(true);
    try {
      if (editando) {
        await actualizarVehiculo(editando.id, datos);
        mostrar('Vehículo actualizado correctamente.');
      } else {
        await crearVehiculo(datos);
        mostrar('Vehículo creado correctamente.');
      }
      setModalAbierto(false);
      setEditando(null);
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  const columnas = [
    { clave: 'codigo', encabezado: 'Código' },
    { clave: 'nombre', encabezado: 'Nombre' },
    { clave: 'tipo', encabezado: 'Tipo' },
    { clave: 'placa', encabezado: 'Placa', render: (v) => v.placa || '—' },
    { clave: 'total_articulos', encabezado: 'Artículos asignados' },
    {
      clave: 'activo',
      encabezado: 'Estado',
      render: (v) => <span className={`badge ${v.activo ? 'badge-success' : 'badge-neutral'}`}>{v.activo ? 'Activo' : 'Inactivo'}</span>,
    },
  ];

  return (
    <div>
      <PageHeader titulo="Vehículos" descripcion="Ambulancias, estación y demás unidades para asignar inventario.">
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditando(null);
            setModalAbierto(true);
          }}
        >
          + Nuevo vehículo
        </button>
      </PageHeader>

      <div className="card">
        <DataTable
          columnas={columnas}
          filas={vehiculos}
          cargando={cargando}
          vacioTitulo="No hay vehículos registrados"
          vacioDescripcion="Agregá tu primera ambulancia o la estación para poder asignarles inventario."
          acciones={(v) => (
            <>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setEditando(v);
                  setModalAbierto(true);
                }}
              >
                Editar
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => setAEliminar(v)}>
                Desactivar
              </button>
            </>
          )}
        />
      </div>

      {modalAbierto && (
        <Modal titulo={editando ? 'Editar vehículo' : 'Nuevo vehículo'} onClose={() => setModalAbierto(false)}>
          <AutoForm campos={CAMPOS} valoresIniciales={editando || {}} onSubmit={guardar} onCancelar={() => setModalAbierto(false)} enviando={enviando} />
        </Modal>
      )}

      {aEliminar && (
        <ConfirmDialog
          titulo="Desactivar vehículo"
          mensaje={`¿Confirmás desactivar "${aEliminar.nombre}"? El inventario ya asignado no se pierde, solo dejará de aparecer como unidad activa.`}
          onConfirm={async () => {
            await eliminarVehiculo(aEliminar.id);
            mostrar('Vehículo desactivado.');
            cargar();
          }}
          onClose={() => setAEliminar(null)}
        />
      )}
    </div>
  );
}
