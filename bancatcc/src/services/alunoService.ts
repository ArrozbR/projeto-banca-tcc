import { criarCrudService, request } from './api';
import type { Aluno, NovoAluno } from '../models/Aluno';

export const alunoService = {
  ...criarCrudService<Aluno, NovoAluno>('alunos'),

  listarComUsuario: () => request<Aluno[]>('/alunos?_expand=usuario'),

  buscarPorUsuario: async (usuarioId: number): Promise<Aluno | null> => {
    const res = await request<Aluno[]>(`/alunos?usuarioId=${usuarioId}&_expand=usuario`);
    return res.length > 0 ? res[0] : null;
  },
};
