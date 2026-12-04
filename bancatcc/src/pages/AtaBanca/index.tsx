import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import { StatusBadge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Spinner } from '../../components/Spinner';
import { Table } from '../../components/Table';
import type { Column } from '../../components/Table';
import type { Aluno } from '../../models/Aluno';
import type { Avaliacao } from '../../models/Avaliacao';
import type { BancaDetalhada } from '../../models/Banca';
import type { MembroBanca } from '../../models/MembroBanca';
import type { Professor } from '../../models/Professor';
import { MSG_ERRO_API } from '../../services/api';
import { alunoService } from '../../services/alunoService';
import { avaliacaoService } from '../../services/avaliacaoService';
import { bancaService } from '../../services/bancaService';
import { professorService } from '../../services/professorService';
import { formatarData, formatarNota, horaFim } from '../../utils/formatar';

interface DadosAta {
  banca: BancaDetalhada;
  professores: Professor[];
  alunos: Aluno[];
  avaliacoes: Avaliacao[];
}

export const AtaBanca = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dados, setDados] = useState<DadosAta | null>(null);
  const [erroCarga, setErroCarga] = useState('');

  useEffect(() => {
    async function carregar() {
      try {
        const banca = await bancaService.buscarDetalhada(Number(id));
        const [professores, alunos, avaliacoes] = await Promise.all([
          professorService.listarComUsuario(),
          alunoService.listarComUsuario(),
          avaliacaoService.listarPorMembros(banca.membrosBanca.map((m) => m.id)),
        ]);
        setDados({ banca, professores, alunos, avaliacoes });
      } catch (err) {
        console.error(err);
        setErroCarga(MSG_ERRO_API);
      }
    }

    carregar();
  }, [id]);

  if (erroCarga) return <Alert variant="danger">{erroCarga}</Alert>;
  if (!dados) return <Spinner />;

  const { banca, professores, alunos, avaliacoes } = dados;

  function pegarProf(idProfessor: number) {
    return professores.find((p) => p.id === idProfessor);
  }

  const nomeAluno = alunos.find((a) => a.id === banca.tcc.alunoId)?.usuario?.nome ?? '-';
  const orientador = pegarProf(banca.tcc.orientadorId)?.usuario?.nome ?? '-';
  const local = banca.sala ? `na ${banca.sala.nome}, bloco ${banca.sala.bloco}` : 'por videoconferência';

  function avaliacaoDe(m: MembroBanca) {
    return avaliacoes.find((a) => a.membroBancaId === m.id);
  }

  const colunas: Column<MembroBanca>[] = [
    {
      header: 'Membro',
      render: (m) => {
        const p = pegarProf(m.professorId);
        return `${p?.usuario?.nome ?? '-'}${p?.externo ? ` (${p.instituicaoOrigem})` : ''}`;
      },
    },
    { header: 'Papel', render: (m) => m.papel.toLowerCase() },
    {
      header: 'Nota',
      render: (m) => (m.papel === 'SUPLENTE' ? '-' : formatarNota(avaliacaoDe(m)?.nota)),
    },
    {
      header: 'Correções',
      render: (m) => {
        if (m.papel === 'SUPLENTE') return '-';
        return avaliacaoDe(m)?.exigeCorrecoes ? 'exigiu' : 'não exigiu';
      },
    },
  ];

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4 d-print-none">
        <h2 className="mb-0">Ata da banca</h2>
        <div className="d-flex gap-2">
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>Voltar</Button>
          <Button onClick={() => window.print()}>
            <i className="bi bi-printer me-1" />
            Imprimir
          </Button>
        </div>
      </div>

      {banca.status !== 'REALIZADA' && (
        <div className="d-print-none">
          <Alert variant="warning">A ata só fica completa quando todos os membros titulares registrarem a nota.</Alert>
        </div>
      )}

      <Card>
        <div className="text-center mb-4">
          <h4 className="fw-bold mb-1">ATA DE DEFESA DE TRABALHO DE CONCLUSÃO DE CURSO</h4>
          <small className="text-muted">BancaTCC</small>
        </div>

        <p style={{ textAlign: 'justify' }}>
          No dia {formatarData(banca.dataHoraInicio)}, das {banca.dataHoraInicio.slice(11, 16)} às{' '}
          {horaFim(banca.dataHoraInicio, banca.duracaoMinutos)}, {local}, reuniu-se a banca examinadora do trabalho{' '}
          <strong>"{banca.tcc.titulo}"</strong>, de autoria de <strong>{nomeAluno}</strong>, sob orientação de{' '}
          <strong>{orientador}</strong>, composta pelos membros abaixo.
        </p>

        <Table columns={colunas} data={banca.membrosBanca} />

        <h6 className="mt-4">Pareceres</h6>
        {avaliacoes.length === 0 ? (
          <p className="text-muted">Nenhum parecer registrado.</p>
        ) : (
          banca.membrosBanca.map((m) => {
            const av = avaliacaoDe(m);
            if (!av) return null;
            return (
              <p key={m.id} className="small">
                <strong>{pegarProf(m.professorId)?.usuario?.nome}:</strong> {av.parecer}
              </p>
            );
          })
        )}

        <div className="border rounded p-3 my-4">
          <strong>Nota final:</strong> {formatarNota(banca.notaFinal)} | <strong>Resultado:</strong>{' '}
          {banca.resultado ? <StatusBadge status={banca.resultado} /> : 'aguardando avaliações'}
          {banca.prazoCorrecoes && (
            <>
              {' '}| <strong>Prazo para correções:</strong> {formatarData(banca.prazoCorrecoes)}
            </>
          )}
        </div>

        <div className="row text-center mt-5">
          {banca.membrosBanca
            .filter((m) => m.papel !== 'SUPLENTE')
            .map((m) => (
              <div key={m.id} className="col-md-4 mb-4">
                <div className="border-top pt-2 mx-3">
                  <small>{pegarProf(m.professorId)?.usuario?.nome}</small>
                  <br />
                  <small className="text-muted">{m.papel.toLowerCase()}</small>
                </div>
              </div>
            ))}
        </div>
      </Card>
    </>
  );
};
