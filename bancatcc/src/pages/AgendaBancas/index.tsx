import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import type { Mensagem } from '../../components/Alert';
import { StatusBadge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { Select } from '../../components/Select';
import { Spinner } from '../../components/Spinner';
import { Table } from '../../components/Table';
import type { Column } from '../../components/Table';
import type { Aluno } from '../../models/Aluno';
import { horariosSeSobrepoem } from '../../models/Banca';
import type { BancaDetalhada, StatusBanca } from '../../models/Banca';
import { ehTitular } from '../../models/MembroBanca';
import type { Sala } from '../../models/Sala';
import { MSG_ERRO_API } from '../../services/api';
import { alunoService } from '../../services/alunoService';
import { bancaService } from '../../services/bancaService';
import { salaService } from '../../services/salaService';
import { tccService } from '../../services/tccService';
import { deInputDataHora, formatarDataHora, horaFim, paraInputDataHora } from '../../utils/formatar';

const opcoesStatus: { value: StatusBanca; label: string }[] = [
  { value: 'SOLICITADA', label: 'Solicitada' },
  { value: 'CONFIRMADA', label: 'Confirmada' },
  { value: 'REAGENDADA', label: 'Reagendada' },
  { value: 'REALIZADA', label: 'Realizada' },
  { value: 'CANCELADA', label: 'Cancelada' },
];

const opcoesDuracao = [
  { value: '60', label: '60 minutos' },
  { value: '90', label: '90 minutos' },
  { value: '120', label: '120 minutos' },
];

interface FormReagendar {
  dataHora: string;
  duracao: string;
  salaId: string;
}

export function AgendaBancas() {
  const navigate = useNavigate();
  const [bancas, setBancas] = useState<BancaDetalhada[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [reload, setReload] = useState(0);

  const [filtroStatus, setFiltroStatus] = useState('');
  const [busca, setBusca] = useState('');
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [processandoId, setProcessandoId] = useState<number | null>(null);

  const [paraCancelar, setParaCancelar] = useState<BancaDetalhada | null>(null);
  const [paraReagendar, setParaReagendar] = useState<BancaDetalhada | null>(null);
  const [formReagendar, setFormReagendar] = useState<FormReagendar>({ dataHora: '', duracao: '90', salaId: '' });
  const [erroReagendar, setErroReagendar] = useState('');

  useEffect(() => {
    async function carregar() {
      try {
        const [listaBancas, listaAlunos, listaSalas] = await Promise.all([
          bancaService.listarDetalhadas(),
          alunoService.listarComUsuario(),
          salaService.listar(),
        ]);
        setBancas(listaBancas);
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
  }, [reload]);

  function nomeAluno(b: BancaDetalhada) {
    const a = alunos.find((item) => item.id === b.tcc.alunoId);
    return a?.usuario?.nome ?? '-';
  }

  function temConflito(b: BancaDetalhada) {
    if (b.salaId === undefined || b.status === 'CANCELADA') return false;
    return bancas.some(
      (outra) =>
        outra.id !== b.id &&
        outra.salaId === b.salaId &&
        outra.status !== 'CANCELADA' &&
        horariosSeSobrepoem(outra, b),
    );
  }

  const termo = busca.trim().toLowerCase();
  const bancasFiltradas = bancas.filter((b) => {
    if (filtroStatus && b.status !== filtroStatus) return false;
    if (termo) {
      const bateNome = nomeAluno(b).toLowerCase().includes(termo);
      const bateTitulo = b.tcc.titulo.toLowerCase().includes(termo);
      if (!bateNome && !bateTitulo) return false;
    }
    return true;
  });

  const qtdAguardando = bancas.filter((b) => b.status === 'SOLICITADA' || b.status === 'REAGENDADA').length;
  const qtdConfirmadas = bancas.filter((b) => b.status === 'CONFIRMADA').length;
  const qtdRealizadas = bancas.filter((b) => b.status === 'REALIZADA').length;
  const qtdConflitos = bancas.filter(temConflito).length;

  async function handleConfirmar(b: BancaDetalhada) {
    setProcessandoId(b.id);
    try {
      if (b.salaId !== undefined) {
        const conflito = await bancaService.temConflitoDeSala(b.salaId, b, b.id);
        if (conflito) {
          setMensagem({
            tipo: 'danger',
            texto: `Não dá para confirmar: a ${b.sala?.nome ?? 'sala'} já tem outra banca nesse horário.`,
          });
          return;
        }
      }

      await bancaService.atualizar(b.id, { status: 'CONFIRMADA' });
      await tccService.atualizar(b.tccId, { status: 'AGENDADO' });
      setMensagem({ tipo: 'success', texto: `Banca de ${nomeAluno(b)} confirmada.` });
      setReload((r) => r + 1);
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setProcessandoId(null);
    }
  }

  function abrirReagendar(b: BancaDetalhada) {
    setParaReagendar(b);
    setErroReagendar('');
    setFormReagendar({
      dataHora: paraInputDataHora(b.dataHoraInicio),
      duracao: String(b.duracaoMinutos),
      salaId: b.salaId !== undefined ? String(b.salaId) : '',
    });
  }

  function handleChangeReagendar(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setFormReagendar({ ...formReagendar, [e.target.name]: e.target.value });
  }

  async function confirmarReagendamento() {
    if (!paraReagendar) return;
    const precisaSala = paraReagendar.modalidade !== 'REMOTA';

    if (!formReagendar.dataHora) {
      setErroReagendar('Escolha a nova data e hora.');
      return;
    }
    if (precisaSala && !formReagendar.salaId) {
      setErroReagendar('Escolha a sala.');
      return;
    }

    const horario = {
      dataHoraInicio: deInputDataHora(formReagendar.dataHora),
      duracaoMinutos: Number(formReagendar.duracao),
    };

    setProcessandoId(paraReagendar.id);
    try {
      if (precisaSala) {
        const conflito = await bancaService.temConflitoDeSala(
          Number(formReagendar.salaId),
          horario,
          paraReagendar.id,
        );
        if (conflito) {
          setErroReagendar('Essa sala já tem banca nesse horário.');
          return;
        }
      }

      await bancaService.atualizar(paraReagendar.id, {
        ...horario,
        salaId: precisaSala ? Number(formReagendar.salaId) : undefined,
        status: 'REAGENDADA',
      });
      setMensagem({ tipo: 'success', texto: 'Banca reagendada. Lembre de confirmar o novo horário.' });
      setParaReagendar(null);
      setReload((r) => r + 1);
    } catch (err) {
      console.error(err);
      setErroReagendar(MSG_ERRO_API);
    } finally {
      setProcessandoId(null);
    }
  }

  async function confirmarCancelamento() {
    if (!paraCancelar) return;
    setProcessandoId(paraCancelar.id);
    try {
      await bancaService.atualizar(paraCancelar.id, { status: 'CANCELADA' });
      await tccService.atualizar(paraCancelar.tccId, { status: 'APTO_BANCA' });
      setMensagem({ tipo: 'success', texto: 'Banca cancelada.' });
      setParaCancelar(null);
      setReload((r) => r + 1);
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setProcessandoId(null);
    }
  }

  const colunas: Column<BancaDetalhada>[] = [
    {
      header: 'Data / hora',
      render: (b) => (
        <span className="text-nowrap">
          {formatarDataHora(b.dataHoraInicio)}-{horaFim(b.dataHoraInicio, b.duracaoMinutos)}
        </span>
      ),
    },
    { header: 'Aluno', render: (b) => nomeAluno(b) },
    {
      header: 'Título',
      render: (b) => (
        <span className="d-inline-block text-truncate" style={{ maxWidth: 240 }} title={b.tcc.titulo}>
          {b.tcc.titulo}
        </span>
      ),
    },
    {
      header: 'Local',
      render: (b) => (
        <>
          <div>{b.sala ? `${b.sala.nome} (${b.sala.bloco})` : 'Remota'}</div>
          <small className="text-muted">{b.modalidade.toLowerCase()}</small>
        </>
      ),
    },
    {
      header: 'Membros',
      render: (b) => {
        const titulares = b.membrosBanca.filter(ehTitular);
        const aceitos = titulares.filter((m) => m.statusConvite === 'ACEITO').length;
        return `${aceitos}/${titulares.length} aceitos`;
      },
    },
    {
      header: 'Status',
      render: (b) => (
        <>
          <StatusBadge status={b.status} />
          {temConflito(b) && (
            <div className="text-danger small">
              <i className="bi bi-exclamation-triangle me-1" />
              Sala ocupada
            </div>
          )}
        </>
      ),
    },
  ];

  function renderAcoes(b: BancaDetalhada) {
    const aguardando = b.status === 'SOLICITADA' || b.status === 'REAGENDADA';
    const ativa = aguardando || b.status === 'CONFIRMADA';
    return (
      <>
        {aguardando && (
          <Button size="sm" variant="success" className="me-2" carregando={processandoId === b.id} onClick={() => handleConfirmar(b)}>
            Confirmar
          </Button>
        )}
        {ativa && (
          <>
            <Button size="sm" variant="outline-secondary" className="me-2" onClick={() => abrirReagendar(b)}>
              Reagendar
            </Button>
            <Button size="sm" variant="outline-danger" onClick={() => setParaCancelar(b)}>
              Cancelar
            </Button>
          </>
        )}
        {b.status === 'REALIZADA' && (
          <Button size="sm" variant="outline-primary" onClick={() => navigate(`/bancas/${b.id}/ata`)}>
            Ata
          </Button>
        )}
      </>
    );
  }

  return (
    <>
      <h2 className="mb-4">Agenda de bancas</h2>

      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>{mensagem.texto}</Alert>
      )}
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}

      <div className="row">
        <div className="col-6 col-lg-3">
          <Card>
            <small className="text-muted">Aguardando confirmação</small>
            <div className="fs-2 fw-bold text-warning">{qtdAguardando}</div>
          </Card>
        </div>
        <div className="col-6 col-lg-3">
          <Card>
            <small className="text-muted">Confirmadas</small>
            <div className="fs-2 fw-bold text-primary">{qtdConfirmadas}</div>
          </Card>
        </div>
        <div className="col-6 col-lg-3">
          <Card>
            <small className="text-muted">Realizadas</small>
            <div className="fs-2 fw-bold text-success">{qtdRealizadas}</div>
          </Card>
        </div>
        <div className="col-6 col-lg-3">
          <Card>
            <small className="text-muted">Conflitos de sala</small>
            <div className="fs-2 fw-bold text-danger">{qtdConflitos}</div>
          </Card>
        </div>
      </div>

      <Card>
        <div className="row">
          <div className="col-md-8">
            <Input
              label="Buscar"
              name="busca"
              placeholder="Nome do aluno ou título do TCC"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <Select
              label="Status"
              name="filtroStatus"
              placeholder="Todos os status"
              options={opcoesStatus}
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
            />
          </div>
        </div>
        {carregando ? (
          <Spinner />
        ) : (
          <Table
            columns={colunas}
            data={bancasFiltradas}
            renderActions={renderAcoes}
            rowClassName={(b) => (temConflito(b) ? 'table-danger' : '')}
            emptyMessage="Nenhuma banca encontrada."
          />
        )}
      </Card>

      <Modal
        show={paraReagendar !== null}
        title="Reagendar banca"
        onClose={() => setParaReagendar(null)}
        footer={
          <>
            <Button variant="outline-secondary" onClick={() => setParaReagendar(null)}>Voltar</Button>
            <Button carregando={processandoId === paraReagendar?.id} onClick={confirmarReagendamento}>
              Salvar novo horário
            </Button>
          </>
        }
      >
        {erroReagendar && <Alert variant="danger">{erroReagendar}</Alert>}
        <Input label="Nova data e hora" name="dataHora" type="datetime-local" value={formReagendar.dataHora} onChange={handleChangeReagendar} />
        <Select label="Duração" name="duracao" options={opcoesDuracao} value={formReagendar.duracao} onChange={handleChangeReagendar} />
        {paraReagendar?.modalidade !== 'REMOTA' && (
          <Select
            label="Sala"
            name="salaId"
            placeholder="Selecione a sala..."
            options={salas.map((s) => ({ value: s.id, label: `${s.nome} - Bloco ${s.bloco}` }))}
            value={formReagendar.salaId}
            onChange={handleChangeReagendar}
          />
        )}
      </Modal>

      <Modal
        show={paraCancelar !== null}
        title="Cancelar banca"
        onClose={() => setParaCancelar(null)}
        footer={
          <>
            <Button variant="outline-secondary" onClick={() => setParaCancelar(null)}>Voltar</Button>
            <Button variant="danger" carregando={processandoId === paraCancelar?.id} onClick={confirmarCancelamento}>
              Cancelar banca
            </Button>
          </>
        }
      >
        Cancelar a banca de <strong>{paraCancelar ? nomeAluno(paraCancelar) : ''}</strong>? O aluno poderá solicitar
        uma nova data.
      </Modal>
    </>
  );
}
