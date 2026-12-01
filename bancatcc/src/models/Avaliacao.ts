import type { ResultadoBanca } from './Banca';

export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number; // de 0 a 10
  parecer: string;
  exigeCorrecoes: boolean; // checkbox "Exigir correções" da tela de avaliação
  registradaEm: string;
}

export type NovaAvaliacao = Omit<Avaliacao, 'id'>;

// RF14: média das notas (passe só as avaliações dos membros titulares)
export function calcularNotaFinal(avaliacoes: Avaliacao[]): number {
  if (avaliacoes.length === 0) return 0;
  const soma = avaliacoes.reduce((total, a) => total + a.nota, 0);
  return Math.round((soma / avaliacoes.length) * 10) / 10; // 1 casa decimal
}

// RF14: < 6 reprova; >= 6 com alguém pedindo correção = com ressalvas; senão aprova
export function definirResultado(avaliacoes: Avaliacao[]): ResultadoBanca {
  const media = calcularNotaFinal(avaliacoes);
  if (media < 6) return 'REPROVADO';
  const alguemExigiuCorrecoes = avaliacoes.some((a) => a.exigeCorrecoes);
  return alguemExigiuCorrecoes ? 'APROVADO_COM_RESSALVAS' : 'APROVADO';
}
