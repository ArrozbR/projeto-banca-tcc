import { createContext, useContext } from 'react';
import type { Usuario } from '../models/Usuario';

export interface Sessao {
  usuario: Usuario;
  alunoId: number | null;
  professorId: number | null;
}

export interface AuthContextValue {
  sessao: Sessao | null;
  entrar: (email: string, senha: string) => Promise<Sessao | null>;
  sair: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth precisa ser usado dentro do AuthProvider');
  }
  return ctx;
}

export function useSessao(): Sessao {
  const { sessao } = useAuth();
  if (!sessao) {
    throw new Error('Usuario nao logado');
  }
  return sessao;
}
