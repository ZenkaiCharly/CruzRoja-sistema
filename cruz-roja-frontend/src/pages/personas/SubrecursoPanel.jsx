import { useEffect, useState, useCallback } from 'react';
import { listarSubrecurso, crearSubrecurso, eliminarSubrecurso, subirDocumento } from '../../api/personas';
import useCatalogo from '../../hooks/useCatalogo';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import AutoForm from '../../components/AutoForm';
import { useToast } from '../../context/ToastContext';

/**
 * config: {
 *   recurso, tituloSingular, columnas, campos, puedeEliminar,
 *   tipoDocumentoNombre?  <- si viene, el form incluye un campo "archivo" (PDF)
 *                             que se sube solo y se adjunta como documento_id
 * }
 */
export default function SubrecursoPanel({ personaId, config }) {
  const { mostrar } = useToast();
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [aEliminar, setAEliminar] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const { opciones: tiposDocumento } = useCatalogo(config.tipoDocumentoNombre ? 'tipos-documento' : null);

  const cargar = useCallback(() => {
    setCargando(true);
    listarSubrecurso(personaId, config.recurso)
      .then(setItems)
      .finally(() => setCargando(false));
  }, [personaId, config.recurso]);

  useEffect(cargar, [cargar]);

  const guardar = async (valores) => {
    setEnviando(true);
    try {
      const datos = { ...valores };

      // Si este sub-recurso admite adjuntar PDF y el usuario eligió un archivo,
      // lo subimos primero como documento y enlazamos su id al registro.
      if (config.tipoDocumentoNombre && datos.archivo) {
        const tipoDoc = tiposDocumento.find((t) => t.nombre === config.tipoDocumentoNombre);
        const documento = await subirDocumento(personaId, {
          tipo_documento_id: tipoDoc?.id,
          archivo: datos.archivo,
        });
        datos.documento_id = documento.id;
      }
      delete datos.archivo;

      await crearSubrecurso(personaId, config.recurso, datos);
      setModalAbierto(false);
      mostrar(`${config.tituloSingular} agregado correctamente.`);
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button className="btn btn-primary btn-sm" onClick={() => setModalAbierto(true)}>
          + Agregar {config.tituloSingular.toLowerCase()}
        </button>
      </div>

      <DataTable
        columnas={config.columnas}
        filas={items}
        cargando={cargando}
        vacioTitulo={`Sin ${config.tituloSingular.toLowerCase()}s registrados`}
        acciones={
          config.puedeEliminar
            ? (fila) => (
                <button className="btn btn-danger btn-sm" onClick={() => setAEliminar(fila)}>
                  Eliminar
                </button>
              )
            : undefined
        }
      />

      {modalAbierto && (
        <Modal titulo={`Agregar ${config.tituloSingular.toLowerCase()}`} onClose={() => setModalAbierto(false)}>
          <AutoForm campos={config.campos} onSubmit={guardar} onCancelar={() => setModalAbierto(false)} enviando={enviando} />
        </Modal>
      )}

      {aEliminar && (
        <ConfirmDialog
          mensaje={`¿Confirmás eliminar este registro de ${config.tituloSingular.toLowerCase()}?`}
          onConfirm={async () => {
            await eliminarSubrecurso(personaId, config.recurso, aEliminar.id);
            mostrar(`${config.tituloSingular} eliminado correctamente.`);
            cargar();
          }}
          onClose={() => setAEliminar(null)}
        />
      )}
    </div>
  );
}
