export type ModalidadeBanca = 'PRESENCIAL' | 'REMOTA' | 'HIBRIDA';
export type StatusBanca = 'SOLICITADA' | 'CONFIRMADA' | 'REALIZADA' | 'CANCELADA' | 'REAGENDADA';
export type ResultadoBanca = 'APROVADO' | 'APROVADO_COM_RESSALVAS' | 'REPROVADO';

export interface Banca {
  id: number;
  tccId: number;
  salaId: number | null; // nulo quando a banca é remota
  arquivoAvaliadoId: number; // PDF que vai para a banca
  dataHoraInicio: string; // ex.: "2026-11-25T10:00:00"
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

// RF11: diz se duas bancas ocupam a mesma sala em horários que se cruzam
export function horariosSeSobrepoem(
  a: Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos'>,
  b: Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos'>,
): boolean {
  const inicioA = new Date(a.dataHoraInicio).getTime();
  const fimA = inicioA + a.duracaoMinutos * 60_000;
  const inicioB = new Date(b.dataHoraInicio).getTime();
  const fimB = inicioB + b.duracaoMinutos * 60_000;
  // uma começa antes da outra terminar, e vice-versa
  return inicioA < fimB && inicioB < fimA;
}
