export type TipoArquivo = 'PRE_BANCA' | 'VERSAO_CORRIGIDA' | 'VERSAO_FINAL';
export type StatusArquivo = 'PENDENTE' | 'APROVADO_ORIENTADOR' | 'REJEITADO' | 'PUBLICADO';

// O JSON Server não guarda arquivos, então guardamos só os dados do PDF
export interface ArquivoTcc {
  id: number;
  tccId: number;
  enviadoPorId: number; // id do usuário que enviou
  tipo: TipoArquivo;
  versao: number;
  nomeOriginal: string;
  mimeType: string; // sempre "application/pdf"
  tamanhoBytes: number;
  enviadoEm: string;
  status: StatusArquivo;
  observacao?: string;
}

export type NovoArquivoTcc = Omit<ArquivoTcc, 'id'>;

// RF07: só aceita PDF de até 20 MB
export const TAMANHO_MAXIMO_PDF = 20 * 1024 * 1024;

// Devolve a mensagem de erro, ou null se o arquivo estiver ok
export function validarArquivoPdf(arquivo: File): string | null {
  if (arquivo.type !== 'application/pdf') {
    return 'O arquivo precisa ser um PDF.';
  }
  if (arquivo.size > TAMANHO_MAXIMO_PDF) {
    return 'O arquivo passa de 20 MB.';
  }
  return null;
}
