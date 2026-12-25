import { useEffect, useState } from 'react';
import { listarCatalogo } from '../api/catalogos';

// Carga un catálogo (tabla lookup) y lo deja listo para usar en un <select>.
export default function useCatalogo(clave) {
  const [opciones, setOpciones] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    if (!clave) {
      setCargando(false);
      return;
    }
    setCargando(true);
    listarCatalogo(clave)
      .then((datos) => activo && setOpciones(datos))
      .catch(() => activo && setOpciones([]))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [clave]);

  return { opciones, cargando };
}
