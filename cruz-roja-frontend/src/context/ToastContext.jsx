import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

let contador = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const quitar = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const mostrar = useCallback(
    (mensaje, tipo = 'exito') => {
      const id = ++contador;
      setToasts((prev) => [...prev, { id, mensaje, tipo }]);
      setTimeout(() => quitar(id), 3500);
    },
    [quitar]
  );

  return (
    <ToastContext.Provider value={{ mostrar }}>
      {children}
      <div
        style={{
          position: 'fixed',
          bottom: 20,
          right: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          zIndex: 200,
        }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            style={{
              minWidth: 260,
              maxWidth: 360,
              padding: '12px 16px',
              borderRadius: 8,
              color: '#fff',
              fontSize: 14,
              fontWeight: 500,
              boxShadow: 'var(--shadow-md)',
              background: t.tipo === 'error' ? 'var(--rc-red-dark)' : 'var(--rc-success)',
              animation: 'toast-in 0.2s ease',
            }}
          >
            {t.mensaje}
          </div>
        ))}
      </div>
      <style>{`
        @keyframes toast-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
