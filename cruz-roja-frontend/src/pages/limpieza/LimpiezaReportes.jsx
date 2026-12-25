import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { listarPersonas } from '../../api/personas';
import {
  obtenerResumenLimpieza,
  listarAsignacionesLimpieza,
  crearAsignacionLimpieza,
  actualizarAsignacionLimpieza,
  eliminarAsignacionLimpieza,
  listarReportesLimpieza,
  crearReporteLimpieza,
  actualizarReporteLimpieza,
  eliminarReporteLimpieza,
} from '../../api/limpieza';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import AutoForm from '../../components/AutoForm';
import Spinner from '../../components/Spinner';

const COLORES = ['#c8102e', '#1e7b45', '#9a6b08', '#726f68'];
const ESTADOS_ASIGNACION = ['Pendiente', 'En proceso', 'Completado', 'No realizado'];
const ESTADOS_REPORTE = ['Abierto', 'En revision', 'Resuelto', 'Cerrado'];
const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Critica'];
const TIPOS_REPORTE = ['Reporte', 'Aviso', 'Incidente', 'Solicitud'];
const TURNOS = ['Manana', 'Tarde', 'Noche'];

function inicioSemanaActual() {
  const hoy = new Date();
  const dia = hoy.getDay() || 7;
  hoy.setDate(hoy.getDate() - dia + 1);
  return hoy.toISOString().slice(0, 10);
}

function TarjetaNumero({ titulo, valor, sub, alerta }) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="text-muted" style={{ fontSize: 13 }}>{titulo}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: alerta ? 'var(--rc-red)' : 'var(--rc-ink)' }}>{valor}</div>
      {sub && <div className="text-muted" style={{ fontSize: 12 }}>{sub}</div>}
    </div>
  );
}

function Grafico({ titulo, datos }) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <h3 style={{ fontSize: 15, marginBottom: 12 }}>{titulo}</h3>
      {!datos?.length ? (
        <p className="text-muted" style={{ fontSize: 13 }}>Sin datos.</p>
      ) : (
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={datos} layout="vertical" margin={{ left: 4, right: 18 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--rc-border)" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="etiqueta" width={110} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="total" radius={[0, 4, 4, 0]}>
              {datos.map((_, i) => <Cell key={i} fill={COLORES[i % COLORES.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default function LimpiezaReportes() {
  const { mostrar } = useToast();
  const [semana, setSemana] = useState(inicioSemanaActual());
  const [personas, setPersonas] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [asignaciones, setAsignaciones] = useState([]);
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [tab, setTab] = useState('asignaciones');
  const [modalAsignacion, setModalAsignacion] = useState(false);
  const [modalReporte, setModalReporte] = useState(false);
  const [editandoAsignacion, setEditandoAsignacion] = useState(null);
  const [editandoReporte, setEditandoReporte] = useState(null);
  const [aEliminarAsignacion, setAEliminarAsignacion] = useState(null);
  const [aEliminarReporte, setAEliminarReporte] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    listarPersonas().then(setPersonas);
  }, []);

  const opcionesPersonas = useMemo(
    () => personas.map((p) => ({ value: p.id, label: `${p.nombre} ${p.apellido1} ${p.apellido2 || ''}`.trim() })),
    [personas]
  );

  const cargar = useCallback(() => {
    setCargando(true);
    Promise.all([
      obtenerResumenLimpieza({ semana }),
      listarAsignacionesLimpieza({ semana }),
      listarReportesLimpieza({}),
    ])
      .then(([res, asig, reps]) => {
        setResumen(res);
        setAsignaciones(asig);
        setReportes(reps);
      })
      .finally(() => setCargando(false));
  }, [semana]);

  useEffect(cargar, [cargar]);

  const camposAsignacion = [
    { name: 'persona_id', label: 'Persona asignada', type: 'select', placeholder: 'Sin persona asignada', opciones: opcionesPersonas },
    { name: 'semana_inicio', label: 'Semana que inicia', type: 'date', required: true },
    { name: 'lugar', label: 'Lugar / zona', type: 'text', required: true },
    { name: 'turno', label: 'Turno', type: 'select', opciones: TURNOS.map((t) => ({ value: t, label: t })) },
    { name: 'tarea', label: 'Tarea', type: 'text', required: true, span: 2 },
    { name: 'estado', label: 'Estado', type: 'select', opciones: ESTADOS_ASIGNACION.map((e) => ({ value: e, label: e })) },
    { name: 'observaciones', label: 'Observaciones', type: 'textarea', span: 2 },
  ];

  const camposReporte = [
    { name: 'persona_reporta_id', label: 'Reportado por', type: 'select', placeholder: 'Sin persona asociada', opciones: opcionesPersonas },
    { name: 'lugar', label: 'Lugar / zona', type: 'text', required: true },
    { name: 'tipo', label: 'Tipo', type: 'select', opciones: TIPOS_REPORTE.map((t) => ({ value: t, label: t })) },
    { name: 'prioridad', label: 'Prioridad', type: 'select', opciones: PRIORIDADES.map((p) => ({ value: p, label: p })) },
    { name: 'estado', label: 'Estado', type: 'select', opciones: ESTADOS_REPORTE.map((e) => ({ value: e, label: e })) },
    { name: 'descripcion', label: 'Descripción', type: 'textarea', required: true, span: 2 },
    { name: 'resolucion', label: 'Resolución / seguimiento', type: 'textarea', span: 2 },
  ];

  const guardarAsignacion = async (datos) => {
    setEnviando(true);
    try {
      const limpio = { ...datos, persona_id: datos.persona_id || null };
      if (editandoAsignacion) {
        await actualizarAsignacionLimpieza(editandoAsignacion.id, limpio);
        mostrar('Asignación actualizada.');
      } else {
        await crearAsignacionLimpieza(limpio);
        mostrar('Asignación creada.');
      }
      setModalAsignacion(false);
      setEditandoAsignacion(null);
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  const guardarReporte = async (datos) => {
    setEnviando(true);
    try {
      const limpio = { ...datos, persona_reporta_id: datos.persona_reporta_id || null };
      if (editandoReporte) {
        await actualizarReporteLimpieza(editandoReporte.id, limpio);
        mostrar('Reporte actualizado.');
      } else {
        await crearReporteLimpieza(limpio);
        mostrar('Reporte registrado.');
      }
      setModalReporte(false);
      setEditandoReporte(null);
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  if (cargando && !resumen) return <Spinner etiqueta="Cargando limpieza…" />;

  const pendientes = asignaciones.filter((a) => a.estado !== 'Completado').length;
  const abiertos = reportes.filter((r) => !['Resuelto', 'Cerrado'].includes(r.estado)).length;
  const criticos = reportes.filter((r) => r.prioridad === 'Critica' && !['Resuelto', 'Cerrado'].includes(r.estado)).length;

  const columnasAsignaciones = [
    { clave: 'persona', encabezado: 'Persona', render: (a) => a.persona || 'Sin asignar' },
    { clave: 'lugar', encabezado: 'Lugar' },
    { clave: 'tarea', encabezado: 'Tarea' },
    { clave: 'turno', encabezado: 'Turno' },
    { clave: 'estado', encabezado: 'Estado', render: (a) => <span className={a.estado === 'Completado' ? 'badge badge-success' : 'badge badge-warning'}>{a.estado}</span> },
  ];

  const columnasReportes = [
    { clave: 'fecha_reporte', encabezado: 'Fecha', render: (r) => new Date(r.fecha_reporte).toLocaleDateString() },
    { clave: 'lugar', encabezado: 'Lugar' },
    { clave: 'tipo', encabezado: 'Tipo' },
    { clave: 'prioridad', encabezado: 'Prioridad', render: (r) => <span className={['Critica', 'Alta'].includes(r.prioridad) ? 'badge badge-danger' : 'badge badge-neutral'}>{r.prioridad}</span> },
    { clave: 'estado', encabezado: 'Estado' },
    { clave: 'descripcion', encabezado: 'Descripción' },
  ];

  return (
    <div>
      <PageHeader titulo="Reportes de limpieza" descripcion="Asignaciones semanales, avisos de limpieza e indicadores operativos." />

      <div className="card" style={{ padding: 16, marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
          Semana
          <input type="date" value={semana} onChange={(e) => setSemana(e.target.value)} style={{ padding: '9px 12px', border: '1px solid var(--rc-border)', borderRadius: 6 }} />
        </label>
        <button className="btn btn-secondary btn-sm" onClick={() => setSemana(inicioSemanaActual())}>Semana actual</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
        <TarjetaNumero titulo="Personas esta semana" valor={asignaciones.length} sub="asignaciones registradas" />
        <TarjetaNumero titulo="Tareas pendientes" valor={pendientes} alerta={pendientes > 0} />
        <TarjetaNumero titulo="Reportes abiertos" valor={abiertos} alerta={abiertos > 0} />
        <TarjetaNumero titulo="Críticos abiertos" valor={criticos} alerta={criticos > 0} />
        <TarjetaNumero titulo="Insumos bajo mínimo" valor={resumen?.inventario?.bajo_stock || 0} alerta={Number(resumen?.inventario?.bajo_stock || 0) > 0} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, marginBottom: 16 }}>
        <Grafico titulo="Asignaciones por estado" datos={resumen?.asignaciones_por_estado || []} />
        <Grafico titulo="Reportes abiertos por prioridad" datos={resumen?.reportes_abiertos_por_prioridad || []} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <button className={`btn ${tab === 'asignaciones' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('asignaciones')}>Asignaciones</button>
        <button className={`btn ${tab === 'reportes' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('reportes')}>Reportes y avisos</button>
      </div>

      {tab === 'asignaciones' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
            <button className="btn btn-primary btn-sm" onClick={() => { setEditandoAsignacion(null); setModalAsignacion(true); }}>+ Nueva asignación</button>
          </div>
          <div className="card">
            <DataTable
              columnas={columnasAsignaciones}
              filas={asignaciones}
              cargando={cargando}
              vacioTitulo="Sin asignaciones esta semana"
              acciones={(a) => (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setEditandoAsignacion(a); setModalAsignacion(true); }}>Editar</button>
                  <button className="btn btn-danger btn-sm" onClick={() => setAEliminarAsignacion(a)}>Eliminar</button>
                </>
              )}
            />
          </div>
        </>
      )}

      {tab === 'reportes' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
            <button className="btn btn-primary btn-sm" onClick={() => { setEditandoReporte(null); setModalReporte(true); }}>+ Nuevo reporte</button>
          </div>
          <div className="card">
            <DataTable
              columnas={columnasReportes}
              filas={reportes}
              cargando={cargando}
              vacioTitulo="Sin reportes de limpieza"
              acciones={(r) => (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setEditandoReporte(r); setModalReporte(true); }}>Editar</button>
                  <button className="btn btn-danger btn-sm" onClick={() => setAEliminarReporte(r)}>Eliminar</button>
                </>
              )}
            />
          </div>
        </>
      )}

      {modalAsignacion && (
        <Modal titulo={editandoAsignacion ? 'Editar asignación' : 'Nueva asignación'} onClose={() => setModalAsignacion(false)} ancho={680}>
          <AutoForm
            campos={camposAsignacion}
            valoresIniciales={editandoAsignacion || { semana_inicio: semana, turno: 'Manana', estado: 'Pendiente' }}
            onSubmit={guardarAsignacion}
            onCancelar={() => setModalAsignacion(false)}
            enviando={enviando}
          />
        </Modal>
      )}

      {modalReporte && (
        <Modal titulo={editandoReporte ? 'Editar reporte' : 'Nuevo reporte'} onClose={() => setModalReporte(false)} ancho={680}>
          <AutoForm
            campos={camposReporte}
            valoresIniciales={editandoReporte || { tipo: 'Reporte', prioridad: 'Media', estado: 'Abierto' }}
            onSubmit={guardarReporte}
            onCancelar={() => setModalReporte(false)}
            enviando={enviando}
          />
        </Modal>
      )}

      {aEliminarAsignacion && (
        <ConfirmDialog
          titulo="Eliminar asignación"
          mensaje={`¿Confirmás eliminar la asignación de "${aEliminarAsignacion.persona || 'Sin asignar'}"?`}
          onConfirm={async () => {
            await eliminarAsignacionLimpieza(aEliminarAsignacion.id);
            mostrar('Asignación eliminada.');
            cargar();
          }}
          onClose={() => setAEliminarAsignacion(null)}
        />
      )}

      {aEliminarReporte && (
        <ConfirmDialog
          titulo="Eliminar reporte"
          mensaje={`¿Confirmás eliminar el reporte de "${aEliminarReporte.lugar}"?`}
          onConfirm={async () => {
            await eliminarReporteLimpieza(aEliminarReporte.id);
            mostrar('Reporte eliminado.');
            cargar();
          }}
          onClose={() => setAEliminarReporte(null)}
        />
      )}
    </div>
  );
}
