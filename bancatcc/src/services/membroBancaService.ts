import { criarCrudService, request } from './api';
import type { MembroBanca, MembroComBanca, NovoMembroBanca } from '../models/MembroBanca';

export const membroBancaService = {
  ...criarCrudService<MembroBanca, NovoMembroBanca>('membrosBanca'),

  listarPorBanca: (bancaId: number) =>
    request<MembroBanca[]>(`/membrosBanca?bancaId=${bancaId}`),

  listarPorProfessor: (professorId: number) =>
    request<MembroComBanca[]>(`/membrosBanca?professorId=${professorId}&_expand=banca`),
};
