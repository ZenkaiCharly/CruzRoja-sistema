export default function PageHeader({ titulo, descripcion, children }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        flexWrap: 'wrap',
        gap: 12,
        marginBottom: 22,
      }}
    >
      <div>
        <h1 style={{ fontSize: 24 }}>{titulo}</h1>
        {descripcion && (
          <p className="text-muted" style={{ marginTop: 6, fontSize: 14 }}>
            {descripcion}
          </p>
        )}
      </div>
      {children && <div style={{ display: 'flex', gap: 10 }}>{children}</div>}
    </div>
  );
}
