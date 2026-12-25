import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { listarPersonas, crearPersona, actualizarPersona, eliminarPersona } from '../../api/personas';
import useCatalogo from '../../hooks/useCatalogo';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import PersonaForm from './PersonaForm';
import ImportarExcelModal from './ImportarExcelModal';

function ChipsAlerta({ persona }) {
  const total = (persona.licencias_por_vencer || 0) + (persona.capacitaciones_por_vencer || 0);
  if (total === 0) return null;
  return (
    <span className="badge badge-warning" title="Licencias o capacitaciones por vencer en los próximos 30 días">
      ⚠ {total} por vencer
    </span>
  );
}

export default function PersonasList() {
  const navigate = useNavigate();
  const { mostrar } = useToast();
  const [personas, setPersonas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtros, setFiltros] = useState({ tipo: '', estado: '', q: '' });
  const [modalAbierto, setModalAbierto] = useState(false);
  const [importarAbierto, setImportarAbierto] = useState(false);
  const [personaEditando, setPersonaEditando] = useState(null);
  const [personaAEliminar, setPersonaAEliminar] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const { opciones: tipos } = useCatalogo('tipos-persona');
  const { opciones: estados } = useCatalogo('estados-persona');

  const cargar = useCallback(() => {
    setCargando(true);
    const params = {};
    if (filtros.tipo) params.tipo = filtros.tipo;
    if (filtros.estado) params.estado = filtros.estado;
    if (filtros.q) params.q = filtros.q;
    listarPersonas(params)
      .then(setPersonas)
      .finally(() => setCargando(false));
  }, [filtros]);

  useEffect(() => {
    const t = setTimeout(cargar, 250); // debounce por la búsqueda de texto
    return () => clearTimeout(t);
  }, [cargar]);

  const guardar = async (datos) => {
    setEnviando(true);
    try {
      if (personaEditando) {
        await actualizarPersona(personaEditando.id, datos);
        mostrar('Persona actualizada correctamente.');
      } else {
        await crearPersona(datos);
        mostrar('Persona creada correctamente.');
      }
      setModalAbierto(false);
      setPersonaEditando(null);
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  const columnas = [
    { clave: 'codigo', encabezado: 'Código' },
    {
      clave: 'nombre',
      encabezado: 'Nombre completo',
      render: (p) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>{`${p.nombre} ${p.apellido1} ${p.apellido2 || ''}`.trim()}</span>
          <ChipsAlerta persona={p} />
        </div>
      ),
    },
    { clave: 'cedula', encabezado: 'Cédula' },
    { clave: 'tipo_persona', encabezado: 'Tipo' },
    { clave: 'puesto', encabezado: 'Puesto / Sección', render: (p) => p.puesto || p.seccion_voluntariado || '—' },
    {
      clave: 'estado',
      encabezado: 'Estado',
      render: (p) => (
        <span className={`badge ${p.estado === 'Activo' ? 'badge-success' : 'badge-neutral'}`}>{p.estado}</span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader titulo="Personas" descripcion="Personal permanente y voluntariado registrado en Cruz Roja.">
        <button className="btn btn-secondary" onClick={() => setImportarAbierto(true)}>
          Importar Excel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            setPersonaEditando(null);
            setModalAbierto(true);
          }}
        >
          + Nueva persona
        </button>
      </PageHeader>

      <div className="card" style={{ padding: 16, marginBottom: 18, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <input
          placeholder="Buscar por nombre, cédula o código…"
          value={filtros.q}
          onChange={(e) => setFiltros((f) => ({ ...f, q: e.target.value }))}
          style={{ flex: 1, minWidth: 220, padding: '9px 12px', border: '1px solid var(--rc-border)', borderRadius: 6 }}
        />
        <select
          value={filtros.tipo}
          onChange={(e) => setFiltros((f) => ({ ...f, tipo: e.target.value }))}
          style={{ padding: '9px 12px', border: '1px solid var(--rc-border)', borderRadius: 6 }}
        >
          <option value="">Todos los tipos</option>
          {tipos.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>
        <select
          value={filtros.estado}
          onChange={(e) => setFiltros((f) => ({ ...f, estado: e.target.value }))}
          style={{ padding: '9px 12px', border: '1px solid var(--rc-border)', borderRadius: 6 }}
        >
          <option value="">Todos los estados</option>
          {estados.map((es) => (
            <option key={es.id} value={es.id}>
              {es.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="card">
        <DataTable
          columnas={columnas}
          filas={personas}
          cargando={cargando}
          vacioTitulo="No hay personas registradas"
          vacioDescripcion="Probá ajustar los filtros o creá el primer expediente."
          acciones={(p) => (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/personas/${p.id}`)}>
                Ver expediente
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setPersonaEditando(p);
                  setModalAbierto(true);
                }}
              >
                Editar
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => setPersonaAEliminar(p)}>
                Desactivar
              </button>
            </>
          )}
        />
      </div>

      {modalAbierto && (
        <Modal titulo={personaEditando ? 'Editar persona' : 'Nueva persona'} onClose={() => setModalAbierto(false)} ancho={720}>
          <PersonaForm persona={personaEditando} onSubmit={guardar} onCancelar={() => setModalAbierto(false)} enviando={enviando} />
        </Modal>
      )}

      {importarAbierto && (
        <ImportarExcelModal
          onClose={() => setImportarAbierto(false)}
          onImportado={() => {
            cargar();
            mostrar('Importación completada.');
          }}
        />
      )}

      {personaAEliminar && (
        <ConfirmDialog
          titulo="Desactivar persona"
          mensaje={`¿Confirmás marcar a "${personaAEliminar.nombre} ${personaAEliminar.apellido1}" como Inactiva? El historial de su expediente se conserva.`}
          onConfirm={async () => {
            await eliminarPersona(personaAEliminar.id);
            mostrar('Persona desactivada correctamente.');
            cargar();
          }}
          onClose={() => setPersonaAEliminar(null)}
        />
      )}
    </div>
  );
}
