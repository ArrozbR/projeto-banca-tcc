export interface Curso {
  id: number;
  nome: string;
  codigo: string;
  coordenadorId: number; // usuário com perfil COORDENADOR
}

export type NovoCurso = Omit<Curso, 'id'>;
