export default function EmptyState({ titulo = 'Sin registros', descripcion, accion }) {
  return (
    <div className="empty-state">
      <strong style={{ color: 'var(--rc-ink)', fontSize: 15 }}>{titulo}</strong>
      {descripcion && <p style={{ maxWidth: 360 }}>{descripcion}</p>}
      {accion}
    </div>
  );
}
