import { criarCrudService, request } from './api';
import type {
  DisponibilidadeProfessor,
  NovaDisponibilidade,
} from '../models/DisponibilidadeProfessor';

export const disponibilidadeService = {
  ...criarCrudService<DisponibilidadeProfessor, NovaDisponibilidade>('disponibilidades'),

  listarPorProfessor: (professorId: number) =>
    request<DisponibilidadeProfessor[]>(`/disponibilidades?professorId=${professorId}`),
};
