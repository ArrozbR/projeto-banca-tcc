import { criarCrudService, request } from './api';
import type { ArquivoTcc, NovoArquivoTcc } from '../models/ArquivoTcc';

export const arquivoService = {
  ...criarCrudService<ArquivoTcc, NovoArquivoTcc>('arquivos'),

  listarPorTcc: (tccId: number) =>
    request<ArquivoTcc[]>(`/arquivos?tccId=${tccId}&_sort=versao&_order=desc`),
};
