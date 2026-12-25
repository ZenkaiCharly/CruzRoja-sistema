import { useEffect, useState, useCallback } from 'react';
import { CATALOGOS, listarCatalogo, crearItemCatalogo, actualizarItemCatalogo, eliminarItemCatalogo } from '../../api/catalogos';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import AutoForm from '../../components/AutoForm';
import { useToast } from '../../context/ToastContext';

// Traduce el nombre de columna a un tipo de campo razonable para el formulario.
function tipoDeColumna(nombreColumna) {
  if (nombreColumna === 'descripcion' || nombreColumna === 'direccion') return 'textarea';
  if (nombreColumna === 'requiere_recertificacion' || nombreColumna === 'activo') return 'checkbox';
  if (nombreColumna === 'vigencia_meses') return 'number';
  if (nombreColumna === 'correo') return 'email';
  return 'text';
}

function etiquetaDeColumna(nombreColumna) {
  const mapa = {
    nombre: 'Nombre',
    codigo: 'Código',
    descripcion: 'Descripción',
    requiere_recertificacion: 'Requiere recertificación',
    vigencia_meses: 'Vigencia (meses)',
    telefono: 'Teléfono',
    correo: 'Correo',
    direccion: 'Dirección',
    activo: 'Activo',
  };
  return mapa[nombreColumna] || nombreColumna;
}

export default function CatalogosManager() {
  const { mostrar } = useToast();
  const [claveActiva, setClaveActiva] = useState(CATALOGOS[0].clave);
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const catalogo = CATALOGOS.find((c) => c.clave === claveActiva);

  const cargar = useCallback(() => {
    setCargando(true);
    listarCatalogo(claveActiva)
      .then(setItems)
      .finally(() => setCargando(false));
  }, [claveActiva]);

  useEffect(cargar, [cargar]);

  const campos = catalogo.columnas.map((c) => ({
    name: c,
    label: etiquetaDeColumna(c),
    type: tipoDeColumna(c),
  }));

  const columnasTabla = catalogo.columnas.map((c) => ({
    clave: c,
    encabezado: etiquetaDeColumna(c),
    render: tipoDeColumna(c) === 'checkbox' ? (fila) => (fila[c] ? 'Sí' : 'No') : undefined,
  }));

  const guardar = async (datos) => {
    setEnviando(true);
    try {
      if (editando) {
        await actualizarItemCatalogo(claveActiva, editando.id, datos);
        mostrar('Registro actualizado correctamente.');
      } else {
        await crearItemCatalogo(claveActiva, datos);
        mostrar('Registro creado correctamente.');
      }
      setModalAbierto(false);
      setEditando(null);
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div>
      <PageHeader titulo="Catálogos" descripcion="Listas de valores usadas en todo el sistema (puestos, tipos de licencia, capacitaciones, etc.).">
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditando(null);
            setModalAbierto(true);
          }}
        >
          + Nuevo registro
        </button>
      </PageHeader>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
        {CATALOGOS.map((c) => (
          <button
            key={c.clave}
            onClick={() => setClaveActiva(c.clave)}
            className="btn btn-sm"
            style={{
              background: claveActiva === c.clave ? 'var(--rc-red)' : 'var(--rc-paper)',
              color: claveActiva === c.clave ? '#fff' : 'var(--rc-ink)',
              border: '1px solid var(--rc-border)',
            }}
          >
            {c.etiqueta}
          </button>
        ))}
      </div>

      <div className="card">
        <DataTable
          columnas={columnasTabla}
          filas={items}
          cargando={cargando}
          vacioTitulo="Sin registros en este catálogo"
          acciones={(fila) => (
            <>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setEditando(fila);
                  setModalAbierto(true);
                }}
              >
                Editar
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => setAEliminar(fila)}>
                Eliminar
              </button>
            </>
          )}
        />
      </div>

      {modalAbierto && (
        <Modal titulo={editando ? `Editar ${catalogo.etiqueta.toLowerCase()}` : `Nuevo registro — ${catalogo.etiqueta}`} onClose={() => setModalAbierto(false)}>
          <AutoForm campos={campos} valoresIniciales={editando || {}} onSubmit={guardar} onCancelar={() => setModalAbierto(false)} enviando={enviando} />
        </Modal>
      )}

      {aEliminar && (
        <ConfirmDialog
          titulo="Eliminar registro"
          mensaje="¿Confirmás eliminar este registro del catálogo? Si está en uso por otros registros, la base de datos rechazará la eliminación."
          onConfirm={async () => {
            await eliminarItemCatalogo(claveActiva, aEliminar.id);
            mostrar('Registro eliminado correctamente.');
            cargar();
          }}
          onClose={() => setAEliminar(null)}
        />
      )}
    </div>
  );
}
