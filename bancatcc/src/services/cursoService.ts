import { criarCrudService } from './api';
import type { Curso, NovoCurso } from '../models/Curso';

export const cursoService = criarCrudService<Curso, NovoCurso>('cursos');
