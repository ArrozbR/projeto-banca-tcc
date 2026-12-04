import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import type { Mensagem } from '../../components/Alert';
import { StatusBadge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Spinner } from '../../components/Spinner';
import { Table } from '../../components/Table';
import type { Column } from '../../components/Table';
import { useSessao } from '../../contexts/AuthContext';
import type { Aluno } from '../../models/Aluno';
import type { MembroComBanca, StatusConvite } from '../../models/MembroBanca';
import type { Sala } from '../../models/Sala';
import type { Tcc } from '../../models/Tcc';
import { MSG_ERRO_API } from '../../services/api';
import { alunoService } from '../../services/alunoService';
import { membroBancaService } from '../../services/membroBancaService';
import { salaService } from '../../services/salaService';
import { tccService } from '../../services/tccService';
import { agoraLocal, formatarDataHora } from '../../utils/formatar';

export const MinhasBancas = () => {
  const { professorId } = useSessao();
  const navigate = useNavigate();

  const [participacoes, setParticipacoes] = useState<MembroComBanca[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [reload, setReload] = useState(0);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [processandoId, setProcessandoId] = useState<number | null>(null);

  useEffect(() => {
    if (professorId === null) return;

    async function carregar() {
      try {
        const [lista, listaTccs, listaAlunos, listaSalas] = await Promise.all([
          membroBancaService.listarPorProfessor(professorId!),
          tccService.listar(),
          alunoService.listarComUsuario(),
          salaService.listar(),
        ]);
        lista.sort((a, b) => a.banca.dataHoraInicio.localeCompare(b.banca.dataHoraInicio));
        setParticipacoes(lista);
        setTccs(listaTccs);
        setAlunos(listaAlunos);
        setSalas(listaSalas);
        setErroCarga('');
      } catch (err) {
        console.error(err);
        setErroCarga(MSG_ERRO_API);
      } finally {
        setCarregando(false);
      }
    }

    carregar();
  }, [professorId, reload]);

  if (professorId === null) {
    return <Alert variant="danger">Seu usuário não tem cadastro de professor. Procure a coordenação.</Alert>;
  }

  async function responderConvite(membro: MembroComBanca, resposta: StatusConvite) {
    setProcessandoId(membro.id);
    try {
      await membroBancaService.atualizar(membro.id, {
        statusConvite: resposta,
        respondidoEm: agoraLocal(),
      });
      setMensagem({
        tipo: 'success',
        texto: resposta === 'ACEITO' ? 'Convite aceito.' : 'Convite recusado.',
      });
      setReload((r) => r + 1);
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setProcessandoId(null);
    }
  }

  function pegarTcc(m: MembroComBanca) {
    return tccs.find((t) => t.id === m.banca.tccId);
  }

  function pegarNomeAluno(m: MembroComBanca) {
    const tcc = pegarTcc(m);
    const aluno = alunos.find((a) => a.id === tcc?.alunoId);
    return aluno?.usuario?.nome ?? '-';
  }

  const colunas: Column<MembroComBanca>[] = [
    { header: 'Data / hora', render: (m) => formatarDataHora(m.banca.dataHoraInicio) },
    { header: 'Aluno', render: (m) => pegarNomeAluno(m) },
    {
      header: 'Título',
      render: (m) => (
        <span className="d-inline-block text-truncate" style={{ maxWidth: 260 }} title={pegarTcc(m)?.titulo}>
          {pegarTcc(m)?.titulo ?? '-'}
        </span>
      ),
    },
    { header: 'Local', render: (m) => salas.find((s) => s.id === m.banca.salaId)?.nome ?? 'Remota' },
    { header: 'Papel', render: (m) => <StatusBadge status={m.papel} /> },
    { header: 'Convite', render: (m) => <StatusBadge status={m.statusConvite} /> },
    { header: 'Banca', render: (m) => <StatusBadge status={m.banca.status} /> },
  ];

  function renderAcoes(m: MembroComBanca) {
    const banca = m.banca;
    const podeResponder = m.statusConvite === 'PENDENTE' && banca.status !== 'CANCELADA';
    const podeAvaliar =
      m.papel !== 'SUPLENTE' &&
      m.statusConvite === 'ACEITO' &&
      (banca.status === 'CONFIRMADA' || banca.status === 'REALIZADA');

    return (
      <>
        {podeResponder && (
          <>
            <Button size="sm" variant="success" className="me-2" carregando={processandoId === m.id} onClick={() => responderConvite(m, 'ACEITO')}>
              Aceitar
            </Button>
            <Button size="sm" variant="outline-danger" className="me-2" disabled={processandoId === m.id} onClick={() => responderConvite(m, 'RECUSADO')}>
              Recusar
            </Button>
          </>
        )}
        {podeAvaliar && (
          <Button size="sm" variant="primary" className="me-2" onClick={() => navigate(`/professor/bancas/${banca.id}/avaliacao`)}>
            {banca.status === 'REALIZADA' ? 'Ver avaliação' : 'Avaliar'}
          </Button>
        )}
        {banca.status === 'REALIZADA' && (
          <Button size="sm" variant="outline-secondary" onClick={() => navigate(`/bancas/${banca.id}/ata`)}>
            Ata
          </Button>
        )}
      </>
    );
  }

  return (
    <>
      <h2 className="mb-4">Minhas bancas</h2>
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>{mensagem.texto}</Alert>
      )}
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}
      <Card>
        {carregando ? (
          <Spinner />
        ) : (
          <Table columns={colunas} data={participacoes} renderActions={renderAcoes} emptyMessage="Você não participa de nenhuma banca." />
        )}
      </Card>
    </>
  );
};
