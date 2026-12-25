import { useState } from 'react';
import useCatalogo from '../hooks/useCatalogo';

function CampoCatalogo({ campo, valor, onChange }) {
  const { opciones, cargando } = useCatalogo(campo.catalogo);
  const etiquetaCampo = campo.catalogoEtiqueta || 'nombre';

  return (
    <select
      value={valor ?? ''}
      onChange={(e) => onChange(campo.name, e.target.value ? Number(e.target.value) : null)}
      disabled={cargando}
      required={campo.required}
    >
      <option value="">{cargando ? 'Cargando…' : campo.placeholder || 'Seleccioná una opción'}</option>
      {opciones.map((op) => (
        <option key={op.id} value={op.id}>
          {op[etiquetaCampo]}
        </option>
      ))}
    </select>
  );
}

/**
 * Formulario genérico.
 * campos: [{ name, label, type, required, span, opciones?, catalogo?, catalogoEtiqueta?, placeholder? }]
 * tipos soportados: text, textarea, number, date, checkbox, select, catalogo
 */
export default function AutoForm({ campos, valoresIniciales = {}, onSubmit, enviando, textoBoton = 'Guardar', onCancelar }) {
  const [valores, setValores] = useState(valoresIniciales);
  const [error, setError] = useState('');

  const setCampo = (name, value) => setValores((v) => ({ ...v, [name]: value }));

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await onSubmit(valores);
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'No se pudo guardar.');
    }
  };

  return (
    <form onSubmit={manejarSubmit}>
      <div className="form-grid">
        {campos.map((campo) => {
          const contenedorEstilo = campo.span === 2 ? { gridColumn: '1 / -1' } : undefined;

          if (campo.type === 'checkbox') {
            return (
              <div className="field field-checkbox" key={campo.name} style={contenedorEstilo}>
                <input
                  type="checkbox"
                  id={campo.name}
                  checked={!!valores[campo.name]}
                  onChange={(e) => setCampo(campo.name, e.target.checked)}
                />
                <label htmlFor={campo.name} style={{ fontSize: 14, fontWeight: 500, color: 'var(--rc-ink)' }}>
                  {campo.label}
                </label>
              </div>
            );
          }

          return (
            <div className="field" key={campo.name} style={contenedorEstilo}>
              <label htmlFor={campo.name}>
                {campo.label}
                {campo.required ? ' *' : ''}
              </label>

              {campo.type === 'textarea' && (
                <textarea
                  id={campo.name}
                  rows={3}
                  value={valores[campo.name] ?? ''}
                  required={campo.required}
                  onChange={(e) => setCampo(campo.name, e.target.value)}
                />
              )}

              {campo.type === 'select' && (
                <select
                  id={campo.name}
                  value={valores[campo.name] ?? ''}
                  required={campo.required}
                  onChange={(e) => setCampo(campo.name, e.target.value)}
                >
                  <option value="">{campo.placeholder || 'Seleccioná una opción'}</option>
                  {campo.opciones.map((op) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </select>
              )}

              {campo.type === 'catalogo' && <CampoCatalogo campo={campo} valor={valores[campo.name]} onChange={setCampo} />}

              {['text', 'number', 'date', 'email', 'password'].includes(campo.type) && (
                <input
                  id={campo.name}
                  type={campo.type}
                  value={valores[campo.name] ?? ''}
                  required={campo.required}
                  min={campo.min}
                  placeholder={campo.placeholder}
                  onChange={(e) =>
                    setCampo(campo.name, campo.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)
                  }
                />
              )}

              {campo.type === 'file' && (
                <input
                  id={campo.name}
                  type="file"
                  accept={campo.accept || 'application/pdf,image/jpeg,image/png,image/webp'}
                  required={campo.required}
                  onChange={(e) => setCampo(campo.name, e.target.files[0] || null)}
                />
              )}
            </div>
          );
        })}
      </div>

      {error && <p className="error-text">{error}</p>}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
        {onCancelar && (
          <button type="button" className="btn btn-secondary" onClick={onCancelar}>
            Cancelar
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={enviando}>
          {enviando ? 'Guardando…' : textoBoton}
        </button>
      </div>
    </form>
  );
}
