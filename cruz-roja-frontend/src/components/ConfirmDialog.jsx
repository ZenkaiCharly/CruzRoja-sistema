import { useState } from 'react';
import Modal from './Modal';

export default function ConfirmDialog({ titulo = 'Confirmar acción', mensaje, onConfirm, onClose, peligroso = true }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const confirmar = async () => {
    setEnviando(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'No se pudo completar la acción.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal titulo={titulo} onClose={onClose} ancho={420}>
      <p style={{ color: 'var(--rc-muted)', marginBottom: 20 }}>{mensaje}</p>

      {error && <p className="error-text">{error}</p>}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button className="btn btn-secondary" onClick={onClose} disabled={enviando}>
          Cancelar
        </button>
        <button className={peligroso ? 'btn btn-danger' : 'btn btn-primary'} onClick={confirmar} disabled={enviando}>
          {enviando ? 'Procesando…' : 'Confirmar'}
        </button>
      </div>
    </Modal>
  );
}
