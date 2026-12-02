import type { ReactNode } from 'react';

type AlertVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

export interface Mensagem {
  tipo: 'success' | 'danger' | 'warning';
  texto: string;
}

interface AlertProps {
  variant?: AlertVariant;
  children: ReactNode;
  onClose?: () => void;
}

export function Alert({ variant = 'info', children, onClose }: AlertProps) {
  return (
    <div className={`alert alert-${variant} ${onClose ? 'alert-dismissible' : ''}`} role="alert">
      {children}
      {onClose && (
        <button type="button" className="btn-close" aria-label="Fechar" onClick={onClose} />
      )}
    </div>
  );
}
