import type { ResultadoBanca } from './Banca';

export interface Avaliacao {
  id: number;
  membroBancaId: number;
  nota: number;
  parecer: string;
  exigeCorrecoes: boolean;
  registradaEm: string;
}

export type NovaAvaliacao = Omit<Avaliacao, 'id'>;

export function calcularNotaFinal(avaliacoes: Avaliacao[]): number {
  if (avaliacoes.length === 0) return 0;
  const soma = avaliacoes.reduce((total, a) => total + a.nota, 0);
  return Math.round((soma / avaliacoes.length) * 10) / 10;
}

export function definirResultado(avaliacoes: Avaliacao[]): ResultadoBanca {
  const media = calcularNotaFinal(avaliacoes);
  if (media < 6) return 'REPROVADO';
  const alguemExigiuCorrecoes = avaliacoes.some((a) => a.exigeCorrecoes);
  return alguemExigiuCorrecoes ? 'APROVADO_COM_RESSALVAS' : 'APROVADO';
}
