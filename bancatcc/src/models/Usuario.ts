// Perfis possíveis de quem usa o sistema
export type PerfilUsuario = 'ALUNO' | 'PROFESSOR' | 'COORDENADOR';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  senha: string; // simplificação permitida no PDF: sem criptografia
  perfil: PerfilUsuario;
  ativo: boolean;
  criadoEm?: string;
}

export type NovoUsuario = Omit<Usuario, 'id'>;
