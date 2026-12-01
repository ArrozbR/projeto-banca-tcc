import type { MembroBanca } from './MembroBanca';
import type { Sala } from './Sala';
import type { Tcc } from './Tcc';

export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export interface Banca {
  id: number;
  tccId: number;
  salaId?: number;
  arquivoAvaliadoId: number;
  dataHoraInicio: string;
  duracaoMinutos: number;
  modalidade: ModalidadeBanca;
  linkRemoto?: string;
  status: StatusBanca;
  notaFinal?: number;
  resultado?: ResultadoBanca;
  prazoCorrecoes?: string;
  criadoEm: string;
}

export type NovaBanca = Omit<Banca, 'id' | 'notaFinal' | 'resultado'>;

export interface BancaDetalhada extends Banca {
  tcc: Tcc;
  sala?: Sala;
  membrosBanca: MembroBanca[];
}

export function horariosSeSobrepoem(
  a: Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos'>,
  b: Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos'>,
): boolean {
    const iniA = new Date(a.dataHoraInicio).getTime();
    const fimA = iniA + a.duracaoMinutos * 60000;
    const iniB = new Date(b.dataHoraInicio).getTime();
    const fimB = iniB + b.duracaoMinutos * 60000;

    return iniA < fimB && iniB < fimA;
}
