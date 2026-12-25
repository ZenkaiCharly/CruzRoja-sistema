import { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { listarInventario, crearItemInventario, actualizarItemInventario, eliminarItemInventario } from '../../api/inventario';
import { listarVehiculos } from '../../api/vehiculos';
import useCatalogo from '../../hooks/useCatalogo';
import { useToast } from '../../context/ToastContext';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import AutoForm from '../../components/AutoForm';

export default function InventarioList() {
  const navigate = useNavigate();
  const { mostrar } = useToast();
  const [items, setItems] = useState([]);
  const [vehiculos, setVehiculos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [filtros, setFiltros] = useState({ categoria: '', vehiculo: '', bajo_stock: false, q: '' });
  const [modalAbierto, setModalAbierto] = useState(false);
  const [itemEditando, setItemEditando] = useState(null);
  const [aEliminar, setAEliminar] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const { opciones: categorias } = useCatalogo('categorias-inventario');

  useEffect(() => {
    listarVehiculos().then(setVehiculos);
  }, []);

  const cargar = useCallback(() => {
    setCargando(true);
    const params = {};
    if (filtros.categoria) params.categoria = filtros.categoria;
    if (filtros.vehiculo) params.vehiculo = filtros.vehiculo;
    if (filtros.bajo_stock) params.bajo_stock = 'true';
    if (filtros.q) params.q = filtros.q;
    listarInventario(params)
      .then(setItems)
      .finally(() => setCargando(false));
  }, [filtros]);

  useEffect(() => {
    const t = setTimeout(cargar, 250);
    return () => clearTimeout(t);
  }, [cargar]);

  const camposItem = useMemo(
    () => [
      { name: 'categoria_id', label: 'Categoría', type: 'catalogo', catalogo: 'categorias-inventario', required: true },
      { name: 'proveedor_id', label: 'Proveedor', type: 'catalogo', catalogo: 'proveedores', placeholder: 'Sin proveedor' },
      {
        name: 'vehiculo_id',
        label: 'Vehículo / Estación asignado',
        type: 'select',
        placeholder: 'Sin asignar',
        opciones: vehiculos.map((v) => ({ value: v.id, label: `${v.codigo} — ${v.nombre}` })),
      },
      { name: 'codigo', label: 'Código (opcional)', type: 'text' },
      { name: 'nombre', label: 'Nombre del artículo', type: 'text', required: true, span: 2 },
      { name: 'descripcion', label: 'Descripción', type: 'textarea', span: 2 },
      { name: 'unidad_medida', label: 'Unidad de medida', type: 'text', placeholder: 'unidad, caja, litro…' },
      { name: 'ubicacion', label: 'Ubicación / detalle libre (opcional)', type: 'text' },
      { name: 'stock_minimo', label: 'Stock mínimo', type: 'number', min: 0 },
    ],
    [vehiculos]
  );

  const guardar = async (datos) => {
    setEnviando(true);
    try {
      const limpio = { ...datos };
      if (!limpio.proveedor_id) limpio.proveedor_id = null;
      if (!limpio.vehiculo_id) limpio.vehiculo_id = null;
      if (itemEditando) {
        await actualizarItemInventario(itemEditando.id, limpio);
        mostrar('Artículo actualizado correctamente.');
      } else {
        await crearItemInventario(limpio);
        mostrar('Artículo creado correctamente.');
      }
      setModalAbierto(false);
      setItemEditando(null);
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  const columnas = [
    { clave: 'codigo', encabezado: 'Código', render: (i) => i.codigo || 'Sin código' },
    { clave: 'nombre', encabezado: 'Artículo' },
    { clave: 'categoria', encabezado: 'Categoría' },
    {
      clave: 'stock_actual',
      encabezado: 'Stock',
      render: (i) => (
        <span className={Number(i.stock_actual) <= Number(i.stock_minimo) ? 'badge badge-danger' : 'badge badge-success'}>
          {i.stock_actual} {i.unidad_medida}
        </span>
      ),
    },
    { clave: 'stock_minimo', encabezado: 'Mínimo' },
    { clave: 'vehiculo', encabezado: 'Vehículo / Estación', render: (i) => (i.vehiculo ? `${i.vehiculo_codigo} — ${i.vehiculo}` : '—') },
    { clave: 'ubicacion', encabezado: 'Detalle', render: (i) => i.ubicacion || '—' },
    { clave: 'proveedor', encabezado: 'Proveedor', render: (i) => i.proveedor || '—' },
  ];

  return (
    <div>
      <PageHeader titulo="Inventario" descripcion="Equipo médico, uniformes y demás artículos, asignados a cada ambulancia o a la estación.">
        <button
          className="btn btn-primary"
          onClick={() => {
            setItemEditando(null);
            setModalAbierto(true);
          }}
        >
          + Nuevo artículo
        </button>
      </PageHeader>

      <div className="card" style={{ padding: 16, marginBottom: 18, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          placeholder="Buscar por nombre o código…"
          value={filtros.q}
          onChange={(e) => setFiltros((f) => ({ ...f, q: e.target.value }))}
          style={{ flex: 1, minWidth: 220, padding: '9px 12px', border: '1px solid var(--rc-border)', borderRadius: 6 }}
        />
        <select
          value={filtros.categoria}
          onChange={(e) => setFiltros((f) => ({ ...f, categoria: e.target.value }))}
          style={{ padding: '9px 12px', border: '1px solid var(--rc-border)', borderRadius: 6 }}
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
        <select
          value={filtros.vehiculo}
          onChange={(e) => setFiltros((f) => ({ ...f, vehiculo: e.target.value }))}
          style={{ padding: '9px 12px', border: '1px solid var(--rc-border)', borderRadius: 6 }}
        >
          <option value="">Todos los vehículos/estación</option>
          {vehiculos.map((v) => (
            <option key={v.id} value={v.id}>
              {v.codigo} — {v.nombre}
            </option>
          ))}
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
          <input type="checkbox" checked={filtros.bajo_stock} onChange={(e) => setFiltros((f) => ({ ...f, bajo_stock: e.target.checked }))} />
          Solo stock bajo
        </label>
      </div>

      <div className="card">
        <DataTable
          columnas={columnas}
          filas={items}
          cargando={cargando}
          vacioTitulo="No hay artículos registrados"
          acciones={(i) => (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/inventario/${i.id}`)}>
                Movimientos
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setItemEditando(i);
                  setModalAbierto(true);
                }}
              >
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
        <Modal titulo={itemEditando ? 'Editar artículo' : 'Nuevo artículo'} onClose={() => setModalAbierto(false)} ancho={640}>
          <AutoForm
            campos={camposItem}
            valoresIniciales={itemEditando || {}}
            onSubmit={guardar}
            onCancelar={() => setModalAbierto(false)}
            enviando={enviando}
          />
        </Modal>
      )}

      {aEliminar && (
        <ConfirmDialog
          titulo="Desactivar artículo"
          mensaje={`¿Confirmás desactivar "${aEliminar.nombre}"? Dejará de aparecer disponible para nuevos movimientos.`}
          onConfirm={async () => {
            await eliminarItemInventario(aEliminar.id);
            mostrar('Artículo desactivado.');
            cargar();
          }}
          onClose={() => setAEliminar(null)}
        />
      )}
    </div>
  );
}
