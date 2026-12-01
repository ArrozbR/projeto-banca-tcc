import { criarCrudService, request } from './api';
import type { NovaNotificacao, Notificacao } from '../models/Notificacao';

export const notificacaoService = {
  ...criarCrudService<Notificacao, NovaNotificacao>('notificacoes'),

  listarPorUsuario: (usuarioId: number) =>
    request<Notificacao[]>(`/notificacoes?usuarioId=${usuarioId}&_sort=enviadaEm&_order=desc`),
};
