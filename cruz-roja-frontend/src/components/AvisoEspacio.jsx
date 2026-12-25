import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mensajeError } from '../api/client';
import { descargarRespaldo } from '../api/respaldo';

const mb = (bytes) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.ceil(bytes / 1e6)} MB`);

export default function AvisoEspacio() {
  const [espacio, setEspacio] = useState(null);
  const [estado, setEstado] = useState('');
  const [respaldando, setRespaldando] = useState(false);

  const respaldar = async () => {
    setRespaldando(true);
    setEstado('Elegí la carpeta donde guardar el respaldo…');
    try {
      setEstado(await descargarRespaldo(setEstado));
    } catch (err) {
      setEstado(err.name === 'AbortError' ? '' : mensajeError(err, 'No se pudo hacer el respaldo.'));
    } finally {
      setRespaldando(false);
    }
  };

  useEffect(() => {
    api.get('/almacenamiento').then((r) => setEspacio(r.data)).catch(() => {});
  }, []);

  if (!espacio) return null;

  const filas = [
    ['Documentos', espacio.archivos, 'Eliminá documentos que ya no se necesiten (descargalos antes).'],
    ['Base de datos', espacio.baseDatos, 'Avisá a la persona encargada del sistema.'],
  ];

  return (
    <div className="card" style={{ padding: 20, marginBottom: 16, display: 'grid', gap: 10 }}>
      {filas.map(([nombre, { usado, limite }, consejo]) => {
        const lleno = usado / limite >= 0.8;
        return (
          <div key={nombre}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5 }}>
              <span style={{ minWidth: 110 }}>{nombre}</span>
              <progress value={usado} max={limite} style={{ flex: 1 }} />
              <span className="text-muted mono">{mb(usado)} de {mb(limite)}</span>
            </label>
            {lleno && (
              <p className="error-text" role="alert">
                {nombre}: queda poco espacio. {consejo} <Link to="/personas">Ir a expedientes</Link>
              </p>
            )}
          </div>
        );
      })}
      {espacio.puedeRespaldar && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={respaldar} disabled={respaldando}>
            {respaldando ? 'Respaldando…' : 'Descargar respaldo'}
          </button>
          <span className="text-muted" role="status">{estado}</span>
        </div>
      )}
    </div>
  );
}
