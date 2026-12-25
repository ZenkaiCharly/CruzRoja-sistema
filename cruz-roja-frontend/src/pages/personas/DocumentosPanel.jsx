import { useEffect, useState, useCallback } from 'react';
import { listarSubrecurso, subirDocumento, eliminarSubrecurso, abrirDocumentoPdf } from '../../api/personas';
import { mensajeError } from '../../api/client';
import useCatalogo from '../../hooks/useCatalogo';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useToast } from '../../context/ToastContext';

export default function DocumentosPanel({ personaId }) {
  const { mostrar } = useToast();
  const [documentos, setDocumentos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [aEliminar, setAEliminar] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const [tipoDocumentoId, setTipoDocumentoId] = useState('');
  const [nota, setNota] = useState('');
  const [archivo, setArchivo] = useState(null);

  const { opciones: tiposDocumento } = useCatalogo('tipos-documento');

  const cargar = useCallback(() => {
    setCargando(true);
    listarSubrecurso(personaId, 'documentos')
      .then(setDocumentos)
      .finally(() => setCargando(false));
  }, [personaId]);

  useEffect(cargar, [cargar]);

  const limpiarFormulario = () => {
    setTipoDocumentoId('');
    setNota('');
    setArchivo(null);
    setError('');
  };

  const subir = async (e) => {
    e.preventDefault();
    if (!archivo) {
      setError('Seleccioná un PDF o una imagen.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await subirDocumento(personaId, { tipo_documento_id: tipoDocumentoId, nota, archivo });
      setModalAbierto(false);
      limpiarFormulario();
      mostrar('Documento subido correctamente.');
      cargar();
    } catch (err) {
      setError(mensajeError(err, 'No se pudo subir el documento.'));
    } finally {
      setEnviando(false);
    }
  };

  const columnas = [
    { clave: 'tipo_documento', encabezado: 'Tipo' },
    {
      clave: 'nombre_archivo',
      encabezado: 'Archivo',
      render: (d) => (
        <button
          type="button"
          className="btn-link"
          onClick={() => abrirDocumentoPdf(personaId, d.id)}
        >
          {d.nombre_archivo}
        </button>
      ),
    },
    { clave: 'fecha_carga', encabezado: 'Subido', render: (d) => new Date(d.fecha_carga).toLocaleDateString() },
    { clave: 'nota', encabezado: 'Nota', render: (d) => d.nota || '—' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button className="btn btn-primary btn-sm" onClick={() => setModalAbierto(true)}>
          + Subir documento
        </button>
      </div>

      <DataTable
        columnas={columnas}
        filas={documentos}
        cargando={cargando}
        vacioTitulo="Sin documentos cargados"
        vacioDescripcion="Subí la cédula, el CV, la hoja de delincuencia u otros PDF del expediente."
        acciones={(d) => (
          <button className="btn btn-danger btn-sm" onClick={() => setAEliminar(d)}>
            Eliminar
          </button>
        )}
      />

      {modalAbierto && (
        <Modal
          titulo="Subir documento"
          onClose={() => {
            setModalAbierto(false);
            limpiarFormulario();
          }}
        >
          <form onSubmit={subir}>
            <div className="field">
              <label>Tipo de documento *</label>
              <select value={tipoDocumentoId} onChange={(e) => setTipoDocumentoId(e.target.value)} required>
                <option value="">Seleccioná una opción</option>
                {tiposDocumento.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>PDF o imagen *</label>
              <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setArchivo(e.target.files[0])} required />
            </div>
            <div className="field">
              <label>Nota (opcional)</label>
              <input value={nota} onChange={(e) => setNota(e.target.value)} />
            </div>

            {error && <p className="error-text">{error}</p>}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModalAbierto(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={enviando}>
                {enviando ? 'Subiendo…' : 'Subir documento'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {aEliminar && (
        <ConfirmDialog
          mensaje={`¿Confirmás eliminar el documento "${aEliminar.nombre_archivo}"?`}
          onConfirm={async () => {
            await eliminarSubrecurso(personaId, 'documentos', aEliminar.id);
            mostrar('Documento eliminado correctamente.');
            cargar();
          }}
          onClose={() => setAEliminar(null)}
        />
      )}
    </div>
  );
}
