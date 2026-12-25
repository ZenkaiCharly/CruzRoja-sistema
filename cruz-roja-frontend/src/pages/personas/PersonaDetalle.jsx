import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { obtenerPersona, descargarExpedientePdf } from '../../api/personas';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/PageHeader';
import Spinner from '../../components/Spinner';
import SubrecursoPanel from './SubrecursoPanel';
import DocumentosPanel from './DocumentosPanel';
import {
  CONFIG_CONTACTOS,
  CONFIG_LICENCIAS,
  CONFIG_CAPACITACIONES,
  CONFIG_INCAPACIDADES,
  CONFIG_EVALUACIONES,
  CONFIG_RECONOCIMIENTOS,
  CONFIG_INCIDENTES,
} from './subrecursosConfig';

const PESTANAS = [
  { clave: 'contactos', etiqueta: 'Contactos de emergencia' },
  { clave: 'documentos', etiqueta: 'Documentos' },
  { clave: 'licencias', etiqueta: 'Licencias de conducir' },
  { clave: 'capacitaciones', etiqueta: 'Capacitaciones' },
  { clave: 'incapacidades', etiqueta: 'Incapacidades' },
  { clave: 'evaluaciones', etiqueta: 'Evaluaciones' },
  { clave: 'reconocimientos', etiqueta: 'Reconocimientos' },
  { clave: 'incidentes', etiqueta: 'Incidentes' },
];

function Dato({ etiqueta, valor }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: 'var(--rc-muted)', textTransform: 'uppercase', letterSpacing: '0.03em' }}>{etiqueta}</div>
      <div style={{ fontSize: 14.5, marginTop: 3 }}>{valor || '—'}</div>
    </div>
  );
}

export default function PersonaDetalle() {
  const { id } = useParams();
  const { mostrar } = useToast();
  const [persona, setPersona] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [descargando, setDescargando] = useState(false);
  const [pestanaActiva, setPestanaActiva] = useState('contactos');

  useEffect(() => {
    setCargando(true);
    obtenerPersona(id)
      .then(setPersona)
      .finally(() => setCargando(false));
  }, [id]);

  const descargarPdf = async () => {
    setDescargando(true);
    try {
      await descargarExpedientePdf(id, `expediente-${persona.codigo}.pdf`);
    } catch {
      mostrar('No se pudo generar el PDF.', 'error');
    } finally {
      setDescargando(false);
    }
  };

  if (cargando) return <Spinner etiqueta="Cargando expediente…" />;
  if (!persona) return <p>No se encontró la persona.</p>;

  return (
    <div>
      <Link to="/personas" style={{ fontSize: 13, color: 'var(--rc-muted)', textDecoration: 'none' }}>
        ← Volver a Personas
      </Link>

      <PageHeader
        titulo={`${persona.nombre} ${persona.apellido1} ${persona.apellido2 || ''}`}
        descripcion={`${persona.tipo_persona} · ${persona.puesto || persona.seccion_voluntariado || 'Sin puesto/sección'} · Código ${persona.codigo}`}
      >
        <span className={`badge ${persona.estado === 'Activo' ? 'badge-success' : 'badge-neutral'}`}>{persona.estado}</span>
        <button className="btn btn-secondary btn-sm" onClick={descargarPdf} disabled={descargando}>
          {descargando ? 'Generando…' : 'Descargar expediente (PDF)'}
        </button>
      </PageHeader>

      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 18 }}>
          <Dato etiqueta="Cédula" valor={persona.cedula} />
          <Dato etiqueta="Fecha de nacimiento" valor={persona.fecha_nacimiento} />
          <Dato etiqueta="Teléfono principal" valor={persona.telefono_principal} />
          <Dato etiqueta="Correo institucional" valor={persona.correo_institucional} />
          <Dato etiqueta="Escolaridad" valor={persona.escolaridad} />
          <Dato etiqueta="Fecha de ingreso" valor={persona.fecha_ingreso} />
          <Dato
            etiqueta="Permiso vehículo emergencia"
            valor={persona.permiso_vehiculo_emergencia ? 'Sí' : 'No'}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--rc-border)', marginBottom: 20, overflowX: 'auto' }}>
        {PESTANAS.map((p) => (
          <button
            key={p.clave}
            onClick={() => setPestanaActiva(p.clave)}
            className="btn-ghost"
            style={{
              border: 'none',
              background: 'none',
              padding: '10px 14px',
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              color: pestanaActiva === p.clave ? 'var(--rc-red)' : 'var(--rc-muted)',
              borderBottom: pestanaActiva === p.clave ? '2px solid var(--rc-red)' : '2px solid transparent',
            }}
          >
            {p.etiqueta}
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: 20 }}>
        {pestanaActiva === 'contactos' && <SubrecursoPanel personaId={id} config={CONFIG_CONTACTOS} />}
        {pestanaActiva === 'documentos' && <DocumentosPanel personaId={id} />}
        {pestanaActiva === 'licencias' && <SubrecursoPanel personaId={id} config={CONFIG_LICENCIAS} />}
        {pestanaActiva === 'capacitaciones' && <SubrecursoPanel personaId={id} config={CONFIG_CAPACITACIONES} />}
        {pestanaActiva === 'incapacidades' && <SubrecursoPanel personaId={id} config={CONFIG_INCAPACIDADES} />}
        {pestanaActiva === 'evaluaciones' && <SubrecursoPanel personaId={id} config={CONFIG_EVALUACIONES} />}
        {pestanaActiva === 'reconocimientos' && <SubrecursoPanel personaId={id} config={CONFIG_RECONOCIMIENTOS} />}
        {pestanaActiva === 'incidentes' && <SubrecursoPanel personaId={id} config={CONFIG_INCIDENTES} />}
      </div>
    </div>
  );
}
