import { criarCrudService, request } from './api';
import { horariosSeSobrepoem } from '../models/Banca';
import type { Banca, BancaDetalhada, NovaBanca } from '../models/Banca';
import type { Sala } from '../models/Sala';

type BancaSemSala = Omit<BancaDetalhada, 'sala'>;

export const bancaService = {
  ...criarCrudService<Banca, NovaBanca>('bancas'),

  listarDetalhadas: async (): Promise<BancaDetalhada[]> => {
    const bancas = await request<BancaSemSala[]>('/bancas?_expand=tcc&_embed=membrosBanca&_sort=dataHoraInicio');
    const salas = await request<Sala[]>('/salas');
    return bancas.map((b) => ({
      ...b,
      sala: salas.find((s) => s.id === b.salaId),
    }));
  },

  buscarDetalhada: async (id: number): Promise<BancaDetalhada> => {
    const banca = await request<BancaSemSala>(`/bancas/${id}?_expand=tcc&_embed=membrosBanca`);
    const salas = await request<Sala[]>('/salas');
    return {
      ...banca,
      sala: salas.find((s) => s.id === banca.salaId),
    };
  },

  listarPorTcc: (tccId: number) => request<Banca[]>(`/bancas?tccId=${tccId}`),

  temConflitoDeSala: async (
    salaId: number,
    horario: Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos'>,
    ignorarBancaId?: number,
  ): Promise<boolean> => {
    const bancasSala = await request<Banca[]>(`/bancas?salaId=${salaId}`);
    for (const b of bancasSala) {
      if (b.id === ignorarBancaId) continue;
      if (b.status === 'CANCELADA') continue;
      if (horariosSeSobrepoem(b, horario)) {
        return true;
      }
    }
    return false;
  },
};
