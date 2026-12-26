import { useEffect, useState, useCallback } from 'react';
import {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  cambiarContrasena,
  asignarRoles,
  eliminarUsuario,
} from '../../api/usuarios';
import { listarRoles } from '../../api/roles';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';

function FormularioUsuario({ usuario, roles, onGuardar, onCancelar }) {
  const [datos, setDatos] = useState({
    nombre_usuario: usuario?.nombre_usuario || '',
    correo: usuario?.correo || '',
    contrasena: '',
    rol_ids: usuario?.roles?.map((nombreRol) => roles.find((r) => r.nombre === nombreRol)?.id).filter(Boolean) || [],
  });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const alternarRol = (rolId) =>
    setDatos((d) => ({
      ...d,
      rol_ids: d.rol_ids.includes(rolId) ? d.rol_ids.filter((r) => r !== rolId) : [...d.rol_ids, rolId],
    }));

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError('');
    try {
      await onGuardar(datos);
    } catch (err) {
      setError(err?.response?.data?.error || 'No se pudo guardar el usuario.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar}>
      <div className="field">
        <label>Nombre de usuario *</label>
        <input
          value={datos.nombre_usuario}
          onChange={(e) => setDatos((d) => ({ ...d, nombre_usuario: e.target.value }))}
          disabled={!!usuario}
          required
        />
      </div>
      <div className="field">
        <label>Correo *</label>
        <input type="email" value={datos.correo} onChange={(e) => setDatos((d) => ({ ...d, correo: e.target.value }))} required />
      </div>
      {!usuario && (
        <div className="field">
          <label>Contraseña *</label>
          <input
            type="password"
            value={datos.contrasena}
            onChange={(e) => setDatos((d) => ({ ...d, contrasena: e.target.value }))}
            required
            minLength={12}
            autoComplete="new-password"
          />
        </div>
      )}
      <div className="field">
        <label>Roles</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
          {roles.map((r) => (
            <label key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input type="checkbox" checked={datos.rol_ids.includes(r.id)} onChange={() => alternarRol(r.id)} />
              {r.nombre}
            </label>
          ))}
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

export default function UsuariosList() {
  const { mostrar } = useToast();
  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [aRestablecer, setARestablecer] = useState(null);
  const [nuevaClave, setNuevaClave] = useState('');
  const [errorClave, setErrorClave] = useState('');
  const [guardandoClave, setGuardandoClave] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    Promise.all([listarUsuarios(), listarRoles()])
      .then(([u, r]) => {
        setUsuarios(u);
        setRoles(r);
      })
      .finally(() => setCargando(false));
  }, []);

  useEffect(cargar, [cargar]);

  const guardar = async (datos) => {
    if (usuarioEditando) {
      await actualizarUsuario(usuarioEditando.id, { correo: datos.correo });
      await asignarRoles(usuarioEditando.id, datos.rol_ids);
      mostrar('Usuario actualizado correctamente.');
    } else {
      await crearUsuario(datos);
      mostrar('Usuario creado correctamente.');
    }
    setModalAbierto(false);
    setUsuarioEditando(null);
    cargar();
  };

  const columnas = [
    { clave: 'nombre_usuario', encabezado: 'Usuario' },
    { clave: 'correo', encabezado: 'Correo' },
    { clave: 'roles', encabezado: 'Roles', render: (u) => (u.roles?.length ? u.roles.join(', ') : '—') },
    {
      clave: 'activo',
      encabezado: 'Estado',
      render: (u) => <span className={`badge ${u.activo ? 'badge-success' : 'badge-neutral'}`}>{u.activo ? 'Activo' : 'Inactivo'}</span>,
    },
    {
      clave: 'ultimo_acceso',
      encabezado: 'Último acceso',
      render: (u) => (u.ultimo_acceso ? new Date(u.ultimo_acceso).toLocaleString() : 'Nunca'),
    },
  ];

  return (
    <div>
      <PageHeader titulo="Usuarios" descripcion="Cuentas de acceso al sistema y sus roles asignados.">
        <button
          className="btn btn-primary"
          onClick={() => {
            setUsuarioEditando(null);
            setModalAbierto(true);
          }}
        >
          + Nuevo usuario
        </button>
      </PageHeader>

      <div className="card">
        <DataTable
          columnas={columnas}
          filas={usuarios}
          cargando={cargando}
          vacioTitulo="No hay usuarios registrados"
          acciones={(u) => (
            <>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setUsuarioEditando(u);
                  setModalAbierto(true);
                }}
              >
                Editar
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setNuevaClave('');
                  setErrorClave('');
                  setARestablecer(u);
                }}
              >
                Restablecer clave
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => setAEliminar(u)}>
                Desactivar
              </button>
            </>
          )}
        />
      </div>

      {modalAbierto && (
        <Modal titulo={usuarioEditando ? 'Editar usuario' : 'Nuevo usuario'} onClose={() => setModalAbierto(false)}>
          <FormularioUsuario
            usuario={usuarioEditando}
            roles={roles}
            onGuardar={guardar}
            onCancelar={() => setModalAbierto(false)}
          />
        </Modal>
      )}

      {aEliminar && (
        <ConfirmDialog
          titulo="Desactivar usuario"
          mensaje={`¿Confirmás desactivar el acceso de "${aEliminar.nombre_usuario}"?`}
          onConfirm={async () => {
            await eliminarUsuario(aEliminar.id);
            mostrar('Usuario desactivado correctamente.');
            cargar();
          }}
          onClose={() => setAEliminar(null)}
        />
      )}

      {aRestablecer && (
        <Modal titulo={`Restablecer clave: ${aRestablecer.nombre_usuario}`} onClose={() => { setARestablecer(null); setNuevaClave(''); }}>
          <form onSubmit={async (e) => {
            e.preventDefault();
            setGuardandoClave(true);
            setErrorClave('');
            try {
              await cambiarContrasena(aRestablecer.id, nuevaClave);
              setARestablecer(null);
              setNuevaClave('');
              mostrar('Contrasena actualizada. Las sesiones anteriores quedan invalidadas.');
            } catch (err) {
              setErrorClave(err?.response?.data?.error || 'No se pudo actualizar la clave.');
            } finally {
              setGuardandoClave(false);
            }
          }}>
            <div className="field">
              <label htmlFor="nueva-clave">Nueva contrasena</label>
              <input id="nueva-clave" type="password" autoComplete="new-password" minLength={12} required
                value={nuevaClave} onChange={(e) => setNuevaClave(e.target.value)} />
            </div>
            {errorClave && <p className="error-text">{errorClave}</p>}
            <button type="submit" className="btn btn-primary" disabled={guardandoClave}>
              {guardandoClave ? 'Guardando...' : 'Guardar'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
