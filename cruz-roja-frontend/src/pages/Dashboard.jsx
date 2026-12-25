import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { obtenerResumenAlertas } from '../api/alertas';
import PageHeader from '../components/PageHeader';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import AvisoEspacio from '../components/AvisoEspacio';

function TarjetaAlerta({ titulo, icono, color, items, render, verMas }) {
  return (
    <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            background: color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            flexShrink: 0,
          }}
        >
          <Icon name={icono} size={17} />
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <h3 style={{ fontSize: 15 }}>{titulo}</h3>
          <span className="mono text-muted" style={{ fontSize: 13 }}>
            {items.length}
          </span>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-muted" style={{ fontSize: 13 }}>
          Sin pendientes por ahora.
        </p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.slice(0, 5).map((item, i) => (
            <li key={i} style={{ fontSize: 13.5, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span>{render(item)}</span>
            </li>
          ))}
        </ul>
      )}

      {verMas && items.length > 0 && (
        <Link to={verMas} style={{ fontSize: 13, fontWeight: 600, color: 'var(--rc-red)', textDecoration: 'none' }}>
          Ver expedientes →
        </Link>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    obtenerResumenAlertas()
      .then(setDatos)
      .catch(() => setError('No se pudieron cargar las alertas.'))
      .finally(() => setCargando(false));
  }, []);

  return (
    <div>
      <PageHeader titulo="Inicio" descripcion="Resumen de vencimientos y pendientes del expediente digital." />

      {datos?.acceso?.personas && <AvisoEspacio />}

      {cargando && <Spinner etiqueta="Cargando alertas…" />}
      {error && <EmptyState titulo="No se pudo cargar" descripcion={error} />}

      {datos && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
          {datos.acceso?.personas && <>
          <TarjetaAlerta
            titulo="Licencias por vencer"
            icono="alert"
            color="var(--rc-warning)"
            items={datos.licencias_por_vencer}
            verMas="/personas"
            render={(l) => (
              <>
                {l.persona} <span className="text-muted mono">· {l.tipo_licencia} · vence {l.fecha_vencimiento}</span>
              </>
            )}
          />
          <TarjetaAlerta
            titulo="Capacitaciones por vencer"
            icono="alert"
            color="var(--rc-warning)"
            items={datos.capacitaciones_por_vencer}
            verMas="/personas"
            render={(c) => (
              <>
                {c.persona} <span className="text-muted mono">· {c.capacitacion} · vence {c.fecha_vencimiento}</span>
              </>
            )}
          />
          <TarjetaAlerta
            titulo="Cumpleaños del mes"
            icono="dashboard"
            color="var(--rc-success)"
            items={datos.cumpleanos_mes}
            render={(p) => <>{p.persona}</>}
          />
          <TarjetaAlerta
            titulo="Aniversarios del mes"
            icono="dashboard"
            color="var(--rc-success)"
            items={datos.aniversarios_mes}
            render={(p) => <>{p.persona}</>}
          />
          </>}
          {datos.acceso?.inventario &&
          <TarjetaAlerta
            titulo="Inventario con stock bajo"
            icono="package"
            color="var(--rc-red)"
            items={datos.inventario_bajo_stock}
            verMas="/inventario"
            render={(i) => (
              <>
                {i.nombre} <span className="text-muted mono">· {i.stock_actual}/{i.stock_minimo}</span>
              </>
            )}
          />
          }
          {!datos.acceso?.personas && !datos.acceso?.inventario &&
            <EmptyState titulo="Sin alertas disponibles" descripcion="No hay modulos de alertas habilitados para tu cuenta." />}
        </div>
      )}
    </div>
  );
}
