import type { ReactNode } from 'react';

type BadgeVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
}

export function Badge({ children, variant = 'secondary' }: BadgeProps) {
  return <span className={`badge text-bg-${variant}`}>{children}</span>;
}

const coresStatus: Record<string, BadgeVariant> = {
  EM_ANDAMENTO: 'secondary',
  APTO_BANCA: 'warning',
  AGENDADO: 'primary',
  APROVADO: 'success',
  APROVADO_COM_RESSALVAS: 'info',
  REPROVADO: 'danger',
  CONCLUIDO: 'dark',
  PENDENTE: 'warning',
  APROVADO_ORIENTADOR: 'success',
  REJEITADO: 'danger',
  PUBLICADO: 'primary',
  SOLICITADA: 'warning',
  CONFIRMADA: 'primary',
  REALIZADA: 'success',
  CANCELADA: 'secondary',
  REAGENDADA: 'info',
  ACEITO: 'success',
  RECUSADO: 'danger',
  PRESIDENTE: 'primary',
  AVALIADOR: 'secondary',
  SUPLENTE: 'light',
};

interface StatusBadgeProps {
  status: string;
}

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const cor = coresStatus[status] || 'secondary';
  return <Badge variant={cor}>{status.replaceAll('_', ' ')}</Badge>;
};
