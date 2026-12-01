import { request } from './api';
import type { NovoUsuario, Usuario } from '../models/Usuario';

export const usuarioService = {
  listar: () => request<Usuario[]>('/usuarios'),
  buscarPorId: (id: number) => request<Usuario>(`/usuarios/${id}`),
  criar: (dados: NovoUsuario) =>
    request<Usuario>('/usuarios', { method: 'POST', body: JSON.stringify(dados) }),
  atualizar: (id: number, dados: Partial<Usuario>) =>
    request<Usuario>(`/usuarios/${id}`, { method: 'PATCH', body: JSON.stringify(dados) }),
  excluir: (id: number) => request<void>(`/usuarios/${id}`, { method: 'DELETE' }),

  login: async (email: string, senha: string): Promise<Usuario | null> => {
    const query = new URLSearchParams({ email, senha });
    const lista = await request<Usuario[]>(`/usuarios?${query}`);
    const user = lista.find((u) => u.ativo);
    return user ? user : null;
  },
};
