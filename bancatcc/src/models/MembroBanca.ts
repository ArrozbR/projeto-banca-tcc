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

// Titulares são todos menos o suplente (só eles entram na média)
export function ehTitular(membro: MembroBanca): boolean {
  return membro.papel !== 'SUPLENTE';
}
