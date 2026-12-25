import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { obtenerItemInventario, listarMovimientos, registrarMovimiento } from '../../api/inventario';
import PageHeader from '../../components/PageHeader';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import Spinner from '../../components/Spinner';
import AutoForm from '../../components/AutoForm';
import { useToast } from '../../context/ToastContext';

const CAMPOS_MOVIMIENTO = [
  { name: 'tipo_movimiento_id', label: 'Tipo de movimiento', type: 'catalogo', catalogo: 'tipos-movimiento-inventario', required: true },
  { name: 'cantidad', label: 'Cantidad', type: 'number', required: true, min: 0.01 },
  { name: 'motivo', label: 'Motivo', type: 'textarea', span: 2 },
];

export default function InventarioDetalle() {
  const { mostrar } = useToast();
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [movimientos, setMovimientos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    Promise.all([obtenerItemInventario(id), listarMovimientos(id)])
      .then(([i, m]) => {
        setItem(i);
        setMovimientos(m);
      })
      .finally(() => setCargando(false));
  }, [id]);

  useEffect(cargar, [cargar]);

  const guardar = async (datos) => {
    setEnviando(true);
    try {
      await registrarMovimiento(id, datos);
      setModalAbierto(false);
      mostrar('Movimiento registrado correctamente.');
      cargar();
    } finally {
      setEnviando(false);
    }
  };

  if (cargando && !item) return <Spinner etiqueta="Cargando artículo…" />;
  if (!item) return <p>No se encontró el artículo.</p>;

  const columnas = [
    { clave: 'fecha', encabezado: 'Fecha', render: (m) => new Date(m.fecha).toLocaleString() },
    {
      clave: 'tipo_movimiento',
      encabezado: 'Tipo',
      render: (m) => (
        <span className={`badge ${m.tipo_movimiento === 'Entrada' ? 'badge-success' : 'badge-danger'}`}>{m.tipo_movimiento}</span>
      ),
    },
    { clave: 'cantidad', encabezado: 'Cantidad' },
    { clave: 'motivo', encabezado: 'Motivo', render: (m) => m.motivo || '—' },
  ];

  return (
    <div>
      <Link to="/inventario" style={{ fontSize: 13, color: 'var(--rc-muted)', textDecoration: 'none' }}>
        ← Volver a Inventario
      </Link>

      <PageHeader titulo={item.nombre} descripcion={`${item.categoria} · Código ${item.codigo}`}>
        <span className={Number(item.stock_actual) <= Number(item.stock_minimo) ? 'badge badge-danger' : 'badge badge-success'}>
          Stock actual: {item.stock_actual} {item.unidad_medida}
        </span>
        <button className="btn btn-primary" onClick={() => setModalAbierto(true)}>
          + Registrar movimiento
        </button>
      </PageHeader>

      <div className="card">
        <DataTable columnas={columnas} filas={movimientos} cargando={cargando} vacioTitulo="Sin movimientos registrados" />
      </div>

      {modalAbierto && (
        <Modal titulo="Registrar movimiento" onClose={() => setModalAbierto(false)}>
          <AutoForm campos={CAMPOS_MOVIMIENTO} onSubmit={guardar} onCancelar={() => setModalAbierto(false)} enviando={enviando} />
        </Modal>
      )}
    </div>
  );
}
