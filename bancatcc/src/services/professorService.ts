import { criarCrudService, request } from './api';
import type { NovoProfessor, Professor } from '../models/Professor';

export const professorService = {
  ...criarCrudService<Professor, NovoProfessor>('professores'),

  listarComUsuario: () => request<Professor[]>('/professores?_expand=usuario'),

  buscarPorUsuario: async (usuarioId: number): Promise<Professor | null> => {
    const res = await request<Professor[]>(`/professores?usuarioId=${usuarioId}&_expand=usuario`);
    return res.length > 0 ? res[0] : null;
  },
};
