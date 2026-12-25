import { useState } from 'react';
import { descargarPlantillaExcel, importarPersonasExcel } from '../../api/personas';
import Modal from '../../components/Modal';

export default function ImportarExcelModal({ onClose, onImportado }) {
  const [archivo, setArchivo] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');

  const importar = async (e) => {
    e.preventDefault();
    if (!archivo) return;
    setEnviando(true);
    setError('');
    setResultado(null);
    try {
      const res = await importarPersonasExcel(archivo);
      setResultado(res);
      if (res.creados > 0) onImportado();
    } catch (err) {
      setError(err?.response?.data?.error || 'No se pudo importar el archivo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal titulo="Importar personas desde Excel" onClose={onClose} ancho={560}>
      <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 14 }}>
        Descargá la plantilla, completala con los datos y subila acá. Cada fila se crea como
        una persona nueva; las filas con errores se listan abajo sin afectar al resto.
      </p>

      <button type="button" className="btn btn-secondary btn-sm" onClick={descargarPlantillaExcel} style={{ marginBottom: 18 }}>
        Descargar plantilla (.xlsx)
      </button>

      <form onSubmit={importar}>
        <div className="field">
          <label>Archivo Excel (.xlsx)</label>
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => setArchivo(e.target.files[0])}
            required
          />
        </div>

        {error && <p className="error-text">{error}</p>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginBottom: 16 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cerrar
          </button>
          <button type="submit" className="btn btn-primary" disabled={enviando || !archivo}>
            {enviando ? 'Importando…' : 'Importar'}
          </button>
        </div>
      </form>

      {resultado && (
        <div style={{ borderTop: '1px solid var(--rc-border)', paddingTop: 14 }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--rc-success)' }}>
            {resultado.creados} persona(s) creada(s) correctamente.
          </p>
          {resultado.errores.length > 0 && (
            <>
              <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--rc-red-dark)', marginTop: 10 }}>
                {resultado.errores.length} fila(s) con error:
              </p>
              <ul style={{ fontSize: 13, color: 'var(--rc-muted)', paddingLeft: 18 }}>
                {resultado.errores.map((e, i) => (
                  <li key={i}>
                    Fila {e.fila}: {e.motivo}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
