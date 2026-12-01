import { criarCrudService, request } from './api';
import type { NovoTcc, Tcc } from '../models/Tcc';

export const tccService = {
  ...criarCrudService<Tcc, NovoTcc>('tccs'),

  listarPorAluno: (alunoId: number) => request<Tcc[]>(`/tccs?alunoId=${alunoId}`),

  listarPorOrientador: (professorId: number) =>
    request<Tcc[]>(`/tccs?orientadorId=${professorId}`),
};
