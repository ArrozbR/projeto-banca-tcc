import type { Usuario } from './Usuario';

export type Titulacao = 'ESPECIALISTA' | 'MESTRE' | 'DOUTOR';

export interface Professor {
  id: number;
  usuarioId: number;
  siape: string;
  titulacao: Titulacao;
  areaAtuacao: string;
  externo: boolean; // membro de fora da instituição
  instituicaoOrigem?: string;
  usuario?: Usuario; // vem preenchido quando a busca usa ?_expand=usuario
}

export type NovoProfessor = Omit<Professor, 'id' | 'usuario'>;
