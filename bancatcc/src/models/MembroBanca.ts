import type { Banca } from './Banca';

export type PapelMembro = 'PRESIDENTE' | 'AVALIADOR' | 'SUPLENTE';
export type StatusConvite = 'PENDENTE' | 'ACEITO' | 'RECUSADO';

export interface MembroBanca {
  id: number;
  bancaId: number;
  professorId: number;
  papel: PapelMembro;
  statusConvite: StatusConvite;
  respondidoEm?: string;
}

export type NovoMembroBanca = Omit<MembroBanca, 'id'>;

export interface MembroComBanca extends MembroBanca {
  banca: Banca;
}

export function ehTitular(membro: MembroBanca): boolean {
  return membro.papel !== 'SUPLENTE';
}
