export type TipoArquivo = 'PRE_BANCA' | 'VERSAO_CORRIGIDA' | 'VERSAO_FINAL';
export type StatusArquivo = 'PENDENTE' | 'APROVADO_ORIENTADOR' | 'REJEITADO' | 'PUBLICADO';

export interface ArquivoTcc {
  id: number;
  tccId: number;
  enviadoPorId: number;
  tipo: TipoArquivo;
  versao: number;
  nomeOriginal: string;
  mimeType: string;
  tamanhoBytes: number;
  enviadoEm: string;
  status: StatusArquivo;
  observacao?: string;
}

export type NovoArquivoTcc = Omit<ArquivoTcc, 'id'>;

export const TAMANHO_MAXIMO_PDF = 20 * 1024 * 1024;

export function validarArquivoPdf(arquivo: File): string | null {
  if (arquivo.type !== 'application/pdf') {
    return 'O arquivo precisa ser um PDF.';
  }
  if (arquivo.size > TAMANHO_MAXIMO_PDF) {
    return 'O arquivo passa de 20 MB.';
  }
  return null;
}
