export default function Spinner({ etiqueta = 'Cargando…' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 24, color: 'var(--rc-muted)' }}>
      <div className="spinner" />
      <span>{etiqueta}</span>
    </div>
  );
}
