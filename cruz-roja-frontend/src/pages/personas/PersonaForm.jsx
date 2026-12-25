import { useEffect, useState } from 'react';
import useCatalogo from '../../hooks/useCatalogo';

const VACIO = {
  tipo_persona_id: '',
  codigo: '',
  cedula: '',
  nombre: '',
  apellido1: '',
  apellido2: '',
  fecha_nacimiento: '',
  direccion_exacta: '',
  telefono_principal: '',
  telefono_alternativo: '',
  correo_personal: '',
  correo_institucional: '',
  escolaridad_id: '',
  ocupacion: '',
  permiso_vehiculo_emergencia: false,
  puesto_id: '',
  mes_vacaciones: '',
  seccion_voluntariado_id: '',
  fecha_ingreso: '',
  fecha_salida: '',
  estado_id: '',
};

export default function PersonaForm({ persona, onSubmit, onCancelar, enviando }) {
  const [valores, setValores] = useState(persona ? { ...VACIO, ...persona } : VACIO);
  const [error, setError] = useState('');

  const { opciones: tiposPersona } = useCatalogo('tipos-persona');
  const { opciones: escolaridades } = useCatalogo('niveles-escolaridad');
  const { opciones: puestos } = useCatalogo('puestos');
  const { opciones: secciones } = useCatalogo('secciones-voluntariado');
  const { opciones: estados } = useCatalogo('estados-persona');

  useEffect(() => {
    if (persona) setValores({ ...VACIO, ...persona });
  }, [persona]);

  const tipoSeleccionado = tiposPersona.find((t) => t.id === Number(valores.tipo_persona_id));
  const esPermanente = tipoSeleccionado?.nombre === 'Permanente';
  const esVoluntario = tipoSeleccionado?.nombre === 'Voluntario';

  const set = (campo, valor) => setValores((v) => ({ ...v, [campo]: valor }));

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const datos = { ...valores };
    // Limpia lo que no aplica según el tipo de persona.
    if (!esPermanente) {
      datos.puesto_id = null;
      datos.mes_vacaciones = null;
    }
    if (!esVoluntario) {
      datos.seccion_voluntariado_id = null;
    }
    ['puesto_id', 'seccion_voluntariado_id', 'escolaridad_id', 'tipo_persona_id', 'estado_id', 'mes_vacaciones'].forEach((c) => {
      if (datos[c] === '') datos[c] = null;
      else if (datos[c] !== null) datos[c] = Number(datos[c]);
    });
    if (!datos.fecha_salida) datos.fecha_salida = null;

    try {
      await onSubmit(datos);
    } catch (err) {
      setError(err?.response?.data?.error || 'No se pudo guardar la persona.');
    }
  };

  return (
    <form onSubmit={manejarSubmit}>
      <div className="form-grid">
        <div className="field">
          <label>Tipo de persona *</label>
          <select value={valores.tipo_persona_id} onChange={(e) => set('tipo_persona_id', e.target.value)} required>
            <option value="">Seleccioná una opción</option>
            {tiposPersona.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Estado *</label>
          <select value={valores.estado_id} onChange={(e) => set('estado_id', e.target.value)} required>
            <option value="">Seleccioná una opción</option>
            {estados.map((es) => (
              <option key={es.id} value={es.id}>
                {es.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Código interno *</label>
          <input value={valores.codigo} onChange={(e) => set('codigo', e.target.value)} required />
        </div>
        <div className="field">
          <label>Cédula *</label>
          <input value={valores.cedula} onChange={(e) => set('cedula', e.target.value)} required />
        </div>

        <div className="field">
          <label>Nombre *</label>
          <input value={valores.nombre} onChange={(e) => set('nombre', e.target.value)} required />
        </div>
        <div className="field">
          <label>Primer apellido *</label>
          <input value={valores.apellido1} onChange={(e) => set('apellido1', e.target.value)} required />
        </div>

        <div className="field">
          <label>Segundo apellido</label>
          <input value={valores.apellido2 ?? ''} onChange={(e) => set('apellido2', e.target.value)} />
        </div>
        <div className="field">
          <label>Fecha de nacimiento *</label>
          <input type="date" value={valores.fecha_nacimiento ?? ''} onChange={(e) => set('fecha_nacimiento', e.target.value)} required />
        </div>

        <div className="field" style={{ gridColumn: '1 / -1' }}>
          <label>Dirección exacta</label>
          <input value={valores.direccion_exacta ?? ''} onChange={(e) => set('direccion_exacta', e.target.value)} />
        </div>

        <div className="field">
          <label>Teléfono principal</label>
          <input value={valores.telefono_principal ?? ''} onChange={(e) => set('telefono_principal', e.target.value)} />
        </div>
        <div className="field">
          <label>Teléfono alternativo</label>
          <input value={valores.telefono_alternativo ?? ''} onChange={(e) => set('telefono_alternativo', e.target.value)} />
        </div>

        <div className="field">
          <label>Correo personal</label>
          <input type="email" value={valores.correo_personal ?? ''} onChange={(e) => set('correo_personal', e.target.value)} />
        </div>
        <div className="field">
          <label>Correo institucional</label>
          <input type="email" value={valores.correo_institucional ?? ''} onChange={(e) => set('correo_institucional', e.target.value)} />
        </div>

        <div className="field">
          <label>Escolaridad</label>
          <select value={valores.escolaridad_id ?? ''} onChange={(e) => set('escolaridad_id', e.target.value)}>
            <option value="">Seleccioná una opción</option>
            {escolaridades.map((es) => (
              <option key={es.id} value={es.id}>
                {es.nombre}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Ocupación</label>
          <input value={valores.ocupacion ?? ''} onChange={(e) => set('ocupacion', e.target.value)} />
        </div>

        <div className="field">
          <label>Fecha de ingreso *</label>
          <input type="date" value={valores.fecha_ingreso ?? ''} onChange={(e) => set('fecha_ingreso', e.target.value)} required />
        </div>
        <div className="field">
          <label>Fecha de salida</label>
          <input type="date" value={valores.fecha_salida ?? ''} onChange={(e) => set('fecha_salida', e.target.value)} />
        </div>

        {esPermanente && (
          <>
            <div className="field">
              <label>Puesto *</label>
              <select value={valores.puesto_id ?? ''} onChange={(e) => set('puesto_id', e.target.value)} required>
                <option value="">Seleccioná una opción</option>
                {puestos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Mes de vacaciones</label>
              <input
                type="number"
                min={1}
                max={12}
                value={valores.mes_vacaciones ?? ''}
                onChange={(e) => set('mes_vacaciones', e.target.value)}
              />
            </div>
          </>
        )}

        {esVoluntario && (
          <div className="field" style={{ gridColumn: '1 / -1' }}>
            <label>Sección de voluntariado *</label>
            <select value={valores.seccion_voluntariado_id ?? ''} onChange={(e) => set('seccion_voluntariado_id', e.target.value)} required>
              <option value="">Seleccioná una opción</option>
              {secciones.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="field field-checkbox" style={{ gridColumn: '1 / -1' }}>
          <input
            type="checkbox"
            id="permiso_vehiculo"
            checked={!!valores.permiso_vehiculo_emergencia}
            onChange={(e) => set('permiso_vehiculo_emergencia', e.target.checked)}
          />
          <label htmlFor="permiso_vehiculo" style={{ fontSize: 14, fontWeight: 500, color: 'var(--rc-ink)' }}>
            Tiene permiso para manejar vehículos de emergencia
          </label>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button type="button" className="btn btn-secondary" onClick={onCancelar}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
