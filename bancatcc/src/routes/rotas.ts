import type { PerfilUsuario } from '../models/Usuario';

export const ROTA_INICIAL: Record<PerfilUsuario, string> = {
  ALUNO: '/aluno/inicio',
  PROFESSOR: '/professor/orientandos',
  COORDENADOR: '/coordenador/agenda',
};
