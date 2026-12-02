import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  children: ReactNode;
  acoes?: ReactNode;
  className?: string;
}

export function Card({ title, children, acoes, className = '' }: CardProps) {
  return (
    <div className={`card shadow-sm border-0 mb-4 ${className}`}>
      <div className="card-body">
        {(title || acoes) && (
          <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
            {title && <h5 className="card-title mb-0">{title}</h5>}
            {acoes}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
