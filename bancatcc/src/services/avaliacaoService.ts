import { criarCrudService, request } from './api';
import type { Avaliacao, NovaAvaliacao } from '../models/Avaliacao';

export const avaliacaoService = {
  ...criarCrudService<Avaliacao, NovaAvaliacao>('avaliacoes'),

  buscarPorMembro: async (membroBancaId: number): Promise<Avaliacao | null> => {
    const lista = await request<Avaliacao[]>(`/avaliacoes?membroBancaId=${membroBancaId}`);
    return lista[0] ?? null;
  },

  listarPorMembros: async (membroIds: number[]): Promise<Avaliacao[]> => {
    if (membroIds.length === 0) return [];
    const qs = membroIds.map((id) => `membroBancaId=${id}`).join('&');
    return request<Avaliacao[]>(`/avaliacoes?${qs}`);
  },
};
