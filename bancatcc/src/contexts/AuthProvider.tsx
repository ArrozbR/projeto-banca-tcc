import { useState } from 'react';
import type { ReactNode } from 'react';
import { AuthContext } from './AuthContext';
import type { Sessao } from './AuthContext';
import { usuarioService } from '../services/usuarioService';
import { alunoService } from '../services/alunoService';
import { professorService } from '../services/professorService';

const STORAGE_KEY = 'bancatcc:sessao';

function pegarSessaoSalva(): Sessao | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Sessao;
  } catch (err) {
    console.error(err);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(pegarSessaoSalva);

  async function entrar(email: string, senha: string): Promise<Sessao | null> {
    const user = await usuarioService.login(email, senha);
    if (!user) return null;

    let alunoId: number | null = null;
    let professorId: number | null = null;

    if (user.perfil === 'ALUNO') {
      const aluno = await alunoService.buscarPorUsuario(user.id);
      alunoId = aluno ? aluno.id : null;
    } else if (user.perfil === 'PROFESSOR') {
      const prof = await professorService.buscarPorUsuario(user.id);
      professorId = prof ? prof.id : null;
    }

    const novaSessao: Sessao = {
      usuario: { ...user, senha: '' },
      alunoId,
      professorId,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(novaSessao));
    setSessao(novaSessao);
    return novaSessao;
  }

  function sair() {
    localStorage.removeItem(STORAGE_KEY);
    setSessao(null);
  }

  return (
    <AuthContext.Provider value={{ sessao, entrar, sair }}>
      {children}
    </AuthContext.Provider>
  );
}
