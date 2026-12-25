import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { obtenerResumenReportes } from '../../api/reportes';
import PageHeader from '../../components/PageHeader';
import Spinner from '../../components/Spinner';

const COLORES = ['#c8102e', '#970c22', '#e8899b', '#1e7b45', '#9a6b08', '#726f68'];

function TarjetaNumero({ titulo, valor, sub }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <div className="text-muted" style={{ fontSize: 13 }}>{titulo}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700, marginTop: 4 }}>{valor}</div>
      {sub && <div className="text-muted" style={{ fontSize: 12.5, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function GraficoBarras({ titulo, datos }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <h3 style={{ fontSize: 15, marginBottom: 14 }}>{titulo}</h3>
      {datos.length === 0 ? (
        <p className="text-muted" style={{ fontSize: 13 }}>Sin datos todavía.</p>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={datos} layout="vertical" margin={{ left: 10, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--rc-border)" horizontal={false} />
            <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
            <YAxis type="category" dataKey="etiqueta" width={140} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="total" radius={[0, 4, 4, 0]}>
              {datos.map((_, i) => (
                <Cell key={i} fill={COLORES[i % COLORES.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export default function Reportes() {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    obtenerResumenReportes()
      .then(setDatos)
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return <Spinner etiqueta="Cargando reportes…" />;
  if (!datos) return <p>No se pudieron cargar los reportes.</p>;

  const totalPersonas = datos.personas_por_tipo.reduce((acc, t) => acc + Number(t.total), 0);
  const activos = datos.personas_por_estado.find((e) => e.etiqueta === 'Activo')?.total || 0;

  return (
    <div>
      <PageHeader titulo="Reportes" descripcion="Estadísticas generales del personal, voluntariado e inventario." />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 20 }}>
        <TarjetaNumero titulo="Total de personas" valor={totalPersonas} />
        <TarjetaNumero titulo="Activos" valor={activos} />
        <TarjetaNumero titulo="Artículos de inventario" valor={datos.inventario.total_articulos} sub={`${datos.inventario.articulos_bajo_stock} con stock bajo`} />
        <TarjetaNumero titulo="Vehículos / unidades" valor={datos.vehiculos.total_vehiculos} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <GraficoBarras titulo="Personas por tipo" datos={datos.personas_por_tipo} />
        <GraficoBarras titulo="Personas por estado" datos={datos.personas_por_estado} />
        <GraficoBarras titulo="Voluntarios por sección" datos={datos.voluntarios_por_seccion} />
        <GraficoBarras titulo="Permanentes por puesto" datos={datos.permanentes_por_puesto} />
        <GraficoBarras titulo="Personas por escolaridad" datos={datos.personas_por_escolaridad} />
      </div>
    </div>
  );
}
