import { useCallback, useEffect, useState } from 'react';
import {
  listarInventarioLimpieza,
  crearInventarioLimpieza,
  actualizarInventarioLimpieza,
  eliminarInventarioLimpieza,
} from '../../api/limpieza';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import AutoForm from '../../components/AutoForm';

const CAMPOS = [
  { name: 'nombre', label: 'Nombre del artículo', type: 'text', required: true, span: 2 },
  { name: 'cantidad', label: 'Cantidad actual', type: 'number', min: 0, required: true },
  { name: 'unidad_medida', label: 'Unidad de medida', type: 'text', placeholder: 'unidad, litro, bolsa, caja' },
  { name: 'lugar', label: 'Lugar donde se guarda', type: 'text', required: true },
  { name: 'stock_minimo', label: 'Cantidad mínima', type: 'number', min: 0 },
  { name: 'descripcion', label: 'Descripción / uso', type: 'textarea', span: 2 },
];

export default function LimpiezaInventario() {
  const { mostrar } = useToast();
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtros, setFiltros] = useState({ q: '', lugar: '', bajo_stock: false });
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    const params = {};
    if (filtros.q) params.q = filtros.q;
    if (filtros.lugar) params.lugar = filtros.lugar;
    if (filtros.bajo_stock) params.bajo_stock = 'true';
    listarInventarioLimpieza(params)
      .then(setItems)
      .finally(() => setCargando(false));
  }, [filtros]);

  useEffect(() => {
    const t = setTimeout(cargar, 250);
    return () => clearTimeout(t);
  }, [cargar]);

  const guardar = async (datos) => {
    setEnviando(true);
    try {
      const limpio = {
        ...datos,
        cantidad: datos.cantidad === '' ? 0 : Number(datos.cantidad ?? 0),
        stock_minimo: datos.stock_minimo === '' ? 0 : Number(datos.stock_minimo ?? 0),
      };

      if (editando) {
        await actualizarInventarioLimpieza(editando.id, limpio);
        mostrar('Artículo de limpieza actualizado.');
      } else {
        await crearInventarioLimpieza(limpio);
        mostrar('Artículo de limpieza agregado.');
      }
      setModalAbierto(false);
      setEditando(null);
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  const totalBajoStock = items.filter((i) => Number(i.cantidad) <= Number(i.stock_minimo)).length;
  const lugares = [...new Set(items.map((i) => i.lugar).filter(Boolean))];

  const columnas = [
    { clave: 'nombre', encabezado: 'Artículo' },
    {
      clave: 'cantidad',
      encabezado: 'Cantidad',
      render: (i) => (
        <span className={Number(i.cantidad) <= Number(i.stock_minimo) ? 'badge badge-danger' : 'badge badge-success'}>
          {Number(i.cantidad).toLocaleString()} {i.unidad_medida}
        </span>
      ),
    },
    { clave: 'stock_minimo', encabezado: 'Mínimo', render: (i) => `${Number(i.stock_minimo).toLocaleString()} ${i.unidad_medida}` },
    { clave: 'lugar', encabezado: 'Lugar' },
    { clave: 'descripcion', encabezado: 'Descripción', render: (i) => i.descripcion || '—' },
  ];

  return (
    <div>
      <PageHeader titulo="Inventario de limpieza" descripcion="Insumos de limpieza por cantidad, lugar de resguardo y punto de reposición.">
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditando(null);
            setModalAbierto(true);
          }}
        >
          + Nuevo insumo
        </button>
      </PageHeader>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div className="card" style={{ padding: 16 }}>
          <div className="text-muted" style={{ fontSize: 13 }}>Insumos activos</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700 }}>{items.length}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="text-muted" style={{ fontSize: 13 }}>Bajo mínimo</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: totalBajoStock ? 'var(--rc-red)' : 'var(--rc-success)' }}>
            {totalBajoStock}
          </div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="text-muted" style={{ fontSize: 13 }}>Lugares con inventario</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700 }}>{lugares.length}</div>
        </div>
      </div>

      <div className="card" style={{ padding: 16, marginBottom: 18, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          placeholder="Buscar insumo o descripción…"
          value={filtros.q}
          onChange={(e) => setFiltros((f) => ({ ...f, q: e.target.value }))}
          style={{ flex: 1, minWidth: 220, padding: '9px 12px', border: '1px solid var(--rc-border)', borderRadius: 6 }}
        />
        <input
          placeholder="Filtrar por lugar…"
          value={filtros.lugar}
          onChange={(e) => setFiltros((f) => ({ ...f, lugar: e.target.value }))}
          style={{ minWidth: 180, padding: '9px 12px', border: '1px solid var(--rc-border)', borderRadius: 6 }}
        />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
          <input type="checkbox" checked={filtros.bajo_stock} onChange={(e) => setFiltros((f) => ({ ...f, bajo_stock: e.target.checked }))} />
          Solo bajo mínimo
        </label>
      </div>

      <div className="card">
        <DataTable
          columnas={columnas}
          filas={items}
          cargando={cargando}
          vacioTitulo="No hay insumos de limpieza"
          vacioDescripcion="Registrá cloro, desinfectante, bolsas, guantes y demás insumos por lugar."
          acciones={(i) => (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => { setEditando(i); setModalAbierto(true); }}>
                Editar
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => setAEliminar(i)}>
                Desactivar
              </button>
            </>
          )}
        />
      </div>

      {modalAbierto && (
        <Modal titulo={editando ? 'Editar insumo' : 'Nuevo insumo'} onClose={() => setModalAbierto(false)} ancho={640}>
          <AutoForm campos={CAMPOS} valoresIniciales={editando || { unidad_medida: 'unidad', cantidad: 0, stock_minimo: 0 }} onSubmit={guardar} onCancelar={() => setModalAbierto(false)} enviando={enviando} />
        </Modal>
      )}

      {aEliminar && (
        <ConfirmDialog
          titulo="Desactivar insumo"
          mensaje={`¿Confirmás desactivar "${aEliminar.nombre}"? Queda fuera del inventario activo de limpieza.`}
          onConfirm={async () => {
            await eliminarInventarioLimpieza(aEliminar.id);
            mostrar('Insumo de limpieza desactivado.');
            cargar();
          }}
          onClose={() => setAEliminar(null)}
        />
      )}
    </div>
  );
}
