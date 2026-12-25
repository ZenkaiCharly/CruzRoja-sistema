import { useEffect, useState, useCallback } from 'react';
import { listarVentanas, crearVentana, actualizarVentana, eliminarVentana } from '../../api/ventanas';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import AutoForm from '../../components/AutoForm';
import { useToast } from '../../context/ToastContext';

const CAMPOS = [
  { name: 'nombre', label: 'Nombre visible en el menú', type: 'text', required: true, span: 2 },
  { name: 'ruta', label: 'Ruta (ej: /personas)', type: 'text', required: true },
  { name: 'icono', label: 'Icono', type: 'select', opciones: [
    { value: 'users', label: 'Personas' },
    { value: 'package', label: 'Inventario' },
    { value: 'list', label: 'Catálogos' },
    { value: 'user-cog', label: 'Usuarios' },
    { value: 'shield', label: 'Roles' },
    { value: 'layout', label: 'Ventanas' },
    { value: 'dashboard', label: 'Panel' },
  ] },
  { name: 'orden', label: 'Orden en el menú', type: 'number', min: 0 },
];

export default function VentanasList() {
  const { mostrar } = useToast();
  const [ventanas, setVentanas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    listarVentanas()
      .then(setVentanas)
      .finally(() => setCargando(false));
  }, []);

  useEffect(cargar, [cargar]);

  const guardar = async (datos) => {
    setEnviando(true);
    try {
      if (editando) {
        await actualizarVentana(editando.id, datos);
        mostrar('Ventana actualizada correctamente.');
      } else {
        await crearVentana(datos);
        mostrar('Ventana creada correctamente.');
      }
      setModalAbierto(false);
      setEditando(null);
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  const columnas = [
    { clave: 'nombre', encabezado: 'Nombre' },
    { clave: 'ruta', encabezado: 'Ruta', render: (v) => <span className="mono">{v.ruta}</span> },
    { clave: 'orden', encabezado: 'Orden' },
    {
      clave: 'activo',
      encabezado: 'Estado',
      render: (v) => <span className={`badge ${v.activo ? 'badge-success' : 'badge-neutral'}`}>{v.activo ? 'Activa' : 'Inactiva'}</span>,
    },
  ];

  return (
    <div>
      <PageHeader titulo="Ventanas" descripcion="Pantallas del sistema disponibles para asignar permisos por rol.">
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditando(null);
            setModalAbierto(true);
          }}
        >
          + Nueva ventana
        </button>
      </PageHeader>

      <div className="card">
        <DataTable
          columnas={columnas}
          filas={ventanas}
          cargando={cargando}
          vacioTitulo="No hay ventanas registradas"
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
                Eliminar
              </button>
            </>
          )}
        />
      </div>

      {modalAbierto && (
        <Modal titulo={editando ? 'Editar ventana' : 'Nueva ventana'} onClose={() => setModalAbierto(false)}>
          <AutoForm campos={CAMPOS} valoresIniciales={editando || {}} onSubmit={guardar} onCancelar={() => setModalAbierto(false)} enviando={enviando} />
        </Modal>
      )}

      {aEliminar && (
        <ConfirmDialog
          titulo="Eliminar ventana"
          mensaje={`¿Confirmás eliminar "${aEliminar.nombre}"? También se eliminan los permisos que los roles tengan sobre ella.`}
          onConfirm={async () => {
            await eliminarVentana(aEliminar.id);
            mostrar('Ventana eliminada correctamente.');
            cargar();
          }}
          onClose={() => setAEliminar(null)}
        />
      )}
    </div>
  );
}
