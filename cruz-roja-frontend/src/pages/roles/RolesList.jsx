import { useEffect, useState, useCallback } from 'react';
import { listarRoles, crearRol, actualizarRol, eliminarRol, obtenerPermisosRol, guardarPermisosRol } from '../../api/roles';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import Spinner from '../../components/Spinner';
import { useToast } from '../../context/ToastContext';

const ACCIONES = [
  { clave: 'puede_ver', etiqueta: 'Ver' },
  { clave: 'puede_crear', etiqueta: 'Crear' },
  { clave: 'puede_editar', etiqueta: 'Editar' },
  { clave: 'puede_eliminar', etiqueta: 'Eliminar' },
];

function ModalPermisos({ rol, onClose }) {
  const [permisos, setPermisos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    obtenerPermisosRol(rol.id)
      .then(setPermisos)
      .finally(() => setCargando(false));
  }, [rol.id]);

  const alternar = (ventanaId, accion) =>
    setPermisos((prev) => prev.map((p) => (p.ventana_id === ventanaId ? { ...p, [accion]: !p[accion] } : p)));

  const guardar = async () => {
    setGuardando(true);
    try {
      await guardarPermisosRol(rol.id, permisos);
      onClose();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal titulo={`Permisos de "${rol.nombre}"`} onClose={onClose} ancho={640}>
      {cargando ? (
        <Spinner />
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ventana</th>
                  {ACCIONES.map((a) => (
                    <th key={a.clave} style={{ textAlign: 'center' }}>
                      {a.etiqueta}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {permisos.map((p) => (
                  <tr key={p.ventana_id}>
                    <td>{p.ventana}</td>
                    {ACCIONES.map((a) => (
                      <td key={a.clave} style={{ textAlign: 'center' }}>
                        <input type="checkbox" checked={!!p[a.clave]} onChange={() => alternar(p.ventana_id, a.clave)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button className="btn btn-primary" onClick={guardar} disabled={guardando}>
              {guardando ? 'Guardando…' : 'Guardar permisos'}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

function FormularioRol({ rol, onGuardar, onCancelar }) {
  const [nombre, setNombre] = useState(rol?.nombre || '');
  const [descripcion, setDescripcion] = useState(rol?.descripcion || '');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError('');
    try {
      await onGuardar({ nombre, descripcion });
    } catch (err) {
      setError(err?.response?.data?.error || 'No se pudo guardar el rol.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar}>
      <div className="field">
        <label>Nombre del rol *</label>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} required />
      </div>
      <div className="field">
        <label>Descripción</label>
        <textarea rows={3} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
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

export default function RolesList() {
  const { mostrar } = useToast();
  const [roles, setRoles] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [rolEditando, setRolEditando] = useState(null);
  const [rolPermisos, setRolPermisos] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);

  const cargar = useCallback(() => {
    setCargando(true);
    listarRoles()
      .then(setRoles)
      .finally(() => setCargando(false));
  }, []);

  useEffect(cargar, [cargar]);

  const guardar = async (datos) => {
    if (rolEditando) {
      await actualizarRol(rolEditando.id, datos);
      mostrar('Rol actualizado correctamente.');
    } else {
      await crearRol(datos);
      mostrar('Rol creado correctamente.');
    }
    setModalAbierto(false);
    setRolEditando(null);
    cargar();
  };

  const columnas = [
    { clave: 'nombre', encabezado: 'Rol' },
    { clave: 'descripcion', encabezado: 'Descripción', render: (r) => r.descripcion || '—' },
    {
      clave: 'activo',
      encabezado: 'Estado',
      render: (r) => <span className={`badge ${r.activo ? 'badge-success' : 'badge-neutral'}`}>{r.activo ? 'Activo' : 'Inactivo'}</span>,
    },
  ];

  return (
    <div>
      <PageHeader titulo="Roles" descripcion="Roles del sistema y sus permisos por pantalla.">
        <button
          className="btn btn-primary"
          onClick={() => {
            setRolEditando(null);
            setModalAbierto(true);
          }}
        >
          + Nuevo rol
        </button>
      </PageHeader>

      <div className="card">
        <DataTable
          columnas={columnas}
          filas={roles}
          cargando={cargando}
          vacioTitulo="No hay roles registrados"
          acciones={(r) => (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => setRolPermisos(r)}>
                Permisos
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setRolEditando(r);
                  setModalAbierto(true);
                }}
              >
                Editar
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => setAEliminar(r)}>
                Eliminar
              </button>
            </>
          )}
        />
      </div>

      {modalAbierto && (
        <Modal titulo={rolEditando ? 'Editar rol' : 'Nuevo rol'} onClose={() => setModalAbierto(false)}>
          <FormularioRol rol={rolEditando} onGuardar={guardar} onCancelar={() => setModalAbierto(false)} />
        </Modal>
      )}

      {rolPermisos && <ModalPermisos rol={rolPermisos} onClose={() => setRolPermisos(null)} />}

      {aEliminar && (
        <ConfirmDialog
          titulo="Eliminar rol"
          mensaje={`¿Confirmás eliminar el rol "${aEliminar.nombre}"? Los usuarios que lo tengan asignado perderán esos permisos.`}
          onConfirm={async () => {
            await eliminarRol(aEliminar.id);
            mostrar('Rol eliminado correctamente.');
            cargar();
          }}
          onClose={() => setAEliminar(null)}
        />
      )}
    </div>
  );
}
