import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import type { Mensagem } from '../../components/Alert';
import { Badge, StatusBadge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { Spinner } from '../../components/Spinner';
import { useSessao } from '../../contexts/AuthContext';
import type { ArquivoTcc } from '../../models/ArquivoTcc';
import type { Banca, ModalidadeBanca } from '../../models/Banca';
import type { PapelMembro } from '../../models/MembroBanca';
import type { PeriodoLetivo } from '../../models/PeriodoLetivo';
import type { Professor } from '../../models/Professor';
import type { Sala } from '../../models/Sala';
import type { Tcc } from '../../models/Tcc';
import { MSG_ERRO_API } from '../../services/api';
import { arquivoService } from '../../services/arquivoService';
import { bancaService } from '../../services/bancaService';
import { membroBancaService } from '../../services/membroBancaService';
import { periodoService } from '../../services/periodoService';
import { professorService } from '../../services/professorService';
import { salaService } from '../../services/salaService';
import { tccService } from '../../services/tccService';
import {
  agoraLocal,
  deInputDataHora,
  formatarData,
  formatarDataHora,
  horaFim,
} from '../../utils/formatar';

interface FormBanca {
  presidenteId: string;
  avaliador1Id: string;
  avaliador2Id: string;
  suplenteId: string;
  dataHora: string;
  duracao: string;
  modalidade: ModalidadeBanca;
  salaId: string;
  linkRemoto: string;
}

type ErrosBanca = Partial<Record<keyof FormBanca | 'membros', string>>;

const formInicial: FormBanca = {
  presidenteId: '',
  avaliador1Id: '',
  avaliador2Id: '',
  suplenteId: '',
  dataHora: '',
  duracao: '90',
  modalidade: 'PRESENCIAL',
  salaId: '',
  linkRemoto: '',
};

const listaModalidades: { valor: ModalidadeBanca; label: string }[] = [
  { valor: 'PRESENCIAL', label: 'Presencial' },
  { valor: 'REMOTA', label: 'Remota' },
  { valor: 'HIBRIDA', label: 'Híbrida' },
];

const opcoesDuracao = [
  { value: '60', label: '60 minutos' },
  { value: '90', label: '90 minutos' },
  { value: '120', label: '120 minutos' },
];

interface DadosTela {
  tcc: Tcc | null;
  professores: Professor[];
  salas: Sala[];
  periodo: PeriodoLetivo | null;
  arquivoAprovado: ArquivoTcc | null;
  bancaAtiva: Banca | null;
}

export const SolicitarBanca = () => {
  const { alunoId } = useSessao();
  const [dados, setDados] = useState<DadosTela | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [reload, setReload] = useState(0);

  const [form, setForm] = useState<FormBanca>(formInicial);
  const [erros, setErros] = useState<ErrosBanca>({});
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [salaOcupada, setSalaOcupada] = useState<boolean | null>(null);

  const precisaSala = form.modalidade !== 'REMOTA';
  const precisaLink = form.modalidade !== 'PRESENCIAL';

  useEffect(() => {
    if (alunoId === null) return;

    async function carregar() {
      try {
        const [tccs, professores, salas, periodos] = await Promise.all([
          tccService.listarPorAluno(alunoId!),
          professorService.listarComUsuario(),
          salaService.listar(),
          periodoService.listar(),
        ]);

        const tcc = tccs[0] ?? null;
        if (!tcc) {
          setDados({ tcc, professores, salas, periodo: null, arquivoAprovado: null, bancaAtiva: null });
          setErroCarga('');
          return;
        }

        const [arquivos, bancas] = await Promise.all([
          arquivoService.listarPorTcc(tcc.id),
          bancaService.listarPorTcc(tcc.id),
        ]);

        const periodo = periodos.find((p) => p.id === tcc.periodoId) ?? null;
        const arquivoAprovado =
          arquivos.find((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR') ?? null;
        const bancaAtiva = bancas.find((b) => b.status !== 'CANCELADA') ?? null;

        setDados({ tcc, professores, salas, periodo, arquivoAprovado, bancaAtiva });
        setErroCarga('');
        setForm((atual) => ({ ...atual, presidenteId: atual.presidenteId || String(tcc.orientadorId) }));
      } catch (err) {
        console.error(err);
        setErroCarga(MSG_ERRO_API);
      } finally {
        setCarregando(false);
      }
    }

    carregar();
  }, [alunoId, reload]);

  useEffect(() => {
    if (!precisaSala || !form.salaId || !form.dataHora) {
      setSalaOcupada(null);
      return;
    }

    let cancelado = false;
    bancaService
      .temConflitoDeSala(Number(form.salaId), {
        dataHoraInicio: deInputDataHora(form.dataHora),
        duracaoMinutos: Number(form.duracao),
      })
      .then((temConflito) => {
        if (!cancelado) setSalaOcupada(temConflito);
      })
      .catch(() => {
        if (!cancelado) setSalaOcupada(null);
      });

    return () => {
      cancelado = true;
    };
  }, [precisaSala, form.salaId, form.dataHora, form.duracao]);

  if (alunoId === null) {
    return <Alert variant="danger">Seu usuário não tem cadastro de aluno. Procure a coordenação.</Alert>;
  }

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (name === 'dataHora' || name === 'duracao' || name === 'salaId') {
      setErros({ ...erros, [name]: undefined, salaId: undefined });
    } else {
      setErros({ ...erros, [name]: undefined });
    }
  }

  function validar(): ErrosBanca {
    const e: ErrosBanca = {};
    if (!form.presidenteId) e.presidenteId = 'Escolha o presidente.';
    if (!form.avaliador1Id) e.avaliador1Id = 'Escolha o primeiro avaliador.';
    if (!form.avaliador2Id) e.avaliador2Id = 'Escolha o segundo avaliador.';
    if (!form.suplenteId) e.suplenteId = 'Escolha o suplente.';

    const lista = [form.presidenteId, form.avaliador1Id, form.avaliador2Id, form.suplenteId].filter(Boolean);
    if (new Set(lista).size !== lista.length) {
      e.membros = 'Cada professor só pode ocupar um papel na banca.';
    }

    const periodo = dados?.periodo;
    if (!form.dataHora) {
      e.dataHora = 'Escolha a data e o horário.';
    } else if (new Date(form.dataHora) <= new Date()) {
      e.dataHora = 'Escolha uma data futura.';
    } else if (periodo) {
      const dia = form.dataHora.slice(0, 10);
      if (dia < periodo.inicioAgendamento || dia > periodo.fimAgendamento) {
        e.dataHora = `Fora da janela de agendamento (${formatarData(periodo.inicioAgendamento)} a ${formatarData(periodo.fimAgendamento)}).`;
      }
    }

    if (precisaSala && !form.salaId) e.salaId = 'Escolha a sala.';
    if (precisaLink && !/^https?:\/\//.test(form.linkRemoto.trim())) {
      e.linkRemoto = 'Informe o link da reunião (começando com http).';
    }
    return e;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const tcc = dados?.tcc;
    const arquivoAprovado = dados?.arquivoAprovado;
    if (!tcc || !arquivoAprovado) return;

    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const horario = {
      dataHoraInicio: deInputDataHora(form.dataHora),
      duracaoMinutos: Number(form.duracao),
    };

    setEnviando(true);
    try {
      if (precisaSala) {
        const conflito = await bancaService.temConflitoDeSala(Number(form.salaId), horario);
        if (conflito) {
          setErros({ salaId: 'Essa sala já tem banca nesse horário. Escolha outra sala ou horário.' });
          return;
        }
      }

      const banca = await bancaService.criar({
        tccId: tcc.id,
        salaId: precisaSala ? Number(form.salaId) : undefined,
        arquivoAvaliadoId: arquivoAprovado.id,
        ...horario,
        modalidade: form.modalidade,
        linkRemoto: precisaLink ? form.linkRemoto.trim() : undefined,
        status: 'SOLICITADA',
        criadoEm: agoraLocal(),
      });

      const papeis: [string, PapelMembro][] = [
        [form.presidenteId, 'PRESIDENTE'],
        [form.avaliador1Id, 'AVALIADOR'],
        [form.avaliador2Id, 'AVALIADOR'],
        [form.suplenteId, 'SUPLENTE'],
      ];

      for (const [profId, papel] of papeis) {
        const ehOrientador = Number(profId) === tcc.orientadorId;
        await membroBancaService.criar({
          bancaId: banca.id,
          professorId: Number(profId),
          papel,
          statusConvite: ehOrientador ? 'ACEITO' : 'PENDENTE',
          respondidoEm: ehOrientador ? agoraLocal() : undefined,
        });
      }

      setMensagem({ tipo: 'success', texto: 'Banca solicitada! Agora aguarde a coordenação confirmar.' });
      setForm(formInicial);
      setReload((r) => r + 1);
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setEnviando(false);
    }
  }

  const avisos = (
    <>
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>{mensagem.texto}</Alert>
      )}
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}
    </>
  );

  if (carregando || !dados) {
    return (
      <>
        <h2 className="mb-4">Solicitar agendamento de banca</h2>
        {avisos}
        {carregando && <Spinner />}
      </>
    );
  }

  const { tcc, professores, salas, periodo, arquivoAprovado, bancaAtiva } = dados;

  if (!tcc) {
    return (
      <>
        <h2 className="mb-4">Solicitar agendamento de banca</h2>
        {avisos}
        <Alert variant="warning">
          Você ainda não cadastrou o seu TCC. <Link to="/aluno/tcc">Cadastre o TCC primeiro</Link>.
        </Alert>
      </>
    );
  }

  if (bancaAtiva) {
    const sala = salas.find((s) => s.id === bancaAtiva.salaId);
    return (
      <>
        <h2 className="mb-4">Minha banca</h2>
        {avisos}
        <Card title={tcc.titulo} acoes={<StatusBadge status={bancaAtiva.status} />}>
          <p className="mb-1">
            <i className="bi bi-calendar-event me-2" />
            {formatarDataHora(bancaAtiva.dataHoraInicio)} - {horaFim(bancaAtiva.dataHoraInicio, bancaAtiva.duracaoMinutos)}
          </p>
          <p className="mb-1">
            <i className="bi bi-geo-alt me-2" />
            {sala ? `${sala.nome} - Bloco ${sala.bloco}` : 'Sem sala'} | {bancaAtiva.modalidade}
          </p>
          {bancaAtiva.linkRemoto && (
            <p className="mb-1">
              <i className="bi bi-camera-video me-2" />
              <a href={bancaAtiva.linkRemoto} target="_blank" rel="noreferrer">{bancaAtiva.linkRemoto}</a>
            </p>
          )}
          <p className="text-muted small mt-3 mb-0">
            {bancaAtiva.status === 'SOLICITADA' && 'Aguardando a coordenação confirmar o agendamento.'}
            {bancaAtiva.status === 'REAGENDADA' && 'A coordenação reagendou a banca e ainda vai confirmar o novo horário.'}
            {bancaAtiva.status === 'CONFIRMADA' && 'Banca confirmada. Boa defesa!'}
            {bancaAtiva.status === 'REALIZADA' && `Banca realizada. Resultado: ${bancaAtiva.resultado ?? '-'}.`}
          </p>
        </Card>
      </>
    );
  }

  if (tcc.status !== 'APTO_BANCA' || !arquivoAprovado) {
    return (
      <>
        <h2 className="mb-4">Solicitar agendamento de banca</h2>
        {avisos}
        <Alert variant="warning">
          A solicitação só libera depois que o orientador aprovar o PDF pré-banca (status APTO_BANCA).
          Status atual do TCC: <StatusBadge status={tcc.status} />.{' '}
          <Link to="/aluno/envio-pdf">Ver envio do PDF</Link>
        </Alert>
      </>
    );
  }

  const opcoesProfessores = professores.map((p) => {
    let label = p.usuario?.nome ?? 'Professor';
    if (p.id === tcc.orientadorId) label += ' (orientador)';
    if (p.externo) label += ` (externo - ${p.instituicaoOrigem})`;
    return { value: p.id, label };
  });

  const opcoesSalas = salas.map((s) => ({
    value: s.id,
    label: `${s.nome} - Bloco ${s.bloco} (${s.capacidade} lugares${s.possuiProjetor ? ', projetor' : ''})`,
  }));

  const salaEscolhida = salas.find((s) => String(s.id) === form.salaId);

  function renderSelectMembro(rotulo: string, cor: 'primary' | 'secondary' | 'light', campo: keyof FormBanca) {
    return (
      <div className="row align-items-start">
        <div className="col-sm-3 pt-sm-4 mb-2">
          <Badge variant={cor}>{rotulo}</Badge>
        </div>
        <div className="col-sm-9">
          <Select
            label="Professor"
            name={campo}
            placeholder="Selecione um professor..."
            options={opcoesProfessores}
            value={form[campo]}
            onChange={handleChange}
            error={erros[campo]}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <h2 className="mb-1">Solicitar agendamento de banca</h2>
      <p className="text-muted mb-4">
        TCC: {tcc.titulo} | PDF avaliado: v{arquivoAprovado.versao}
      </p>
      {avisos}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row">
          <div className="col-lg-7">
            <Card title="1. Membros da banca">
              {renderSelectMembro('PRESIDENTE', 'primary', 'presidenteId')}
              {renderSelectMembro('AVALIADOR', 'secondary', 'avaliador1Id')}
              {renderSelectMembro('AVALIADOR', 'secondary', 'avaliador2Id')}
              {renderSelectMembro('SUPLENTE', 'light', 'suplenteId')}
              {erros.membros && <div className="text-danger small">{erros.membros}</div>}
            </Card>

            <Card title="2. Data e horário">
              <div className="row">
                <div className="col-md-7">
                  <Input
                    label="Data e hora de início"
                    name="dataHora"
                    type="datetime-local"
                    min={periodo ? `${periodo.inicioAgendamento}T00:00` : undefined}
                    max={periodo ? `${periodo.fimAgendamento}T23:59` : undefined}
                    value={form.dataHora}
                    onChange={handleChange}
                    error={erros.dataHora}
                  />
                </div>
                <div className="col-md-5">
                  <Select label="Duração" name="duracao" options={opcoesDuracao} value={form.duracao} onChange={handleChange} />
                </div>
              </div>
              {periodo && (
                <small className="text-muted">
                  Janela de agendamento do período {periodo.descricao}: {formatarData(periodo.inicioAgendamento)} a{' '}
                  {formatarData(periodo.fimAgendamento)}.
                </small>
              )}
            </Card>
          </div>

          <div className="col-lg-5">
            <Card title="3. Local e modalidade">
              <div className="btn-group w-100 mb-3" role="group" aria-label="Modalidade">
                {listaModalidades.map((m) => (
                  <Button
                    key={m.valor}
                    variant={form.modalidade === m.valor ? 'primary' : 'outline-primary'}
                    onClick={() => setForm({ ...form, modalidade: m.valor })}
                  >
                    {m.label}
                  </Button>
                ))}
              </div>

              {precisaSala && (
                <>
                  <Select label="Sala" name="salaId" placeholder="Selecione a sala..." options={opcoesSalas} value={form.salaId} onChange={handleChange} error={erros.salaId} />
                  {salaOcupada === false && !erros.salaId && (
                    <p className="text-success small">
                      <i className="bi bi-check-circle me-1" />
                      Sala livre nesse horário
                    </p>
                  )}
                  {salaOcupada === true && !erros.salaId && (
                    <p className="text-danger small">
                      <i className="bi bi-exclamation-triangle me-1" />
                      Sala ocupada nesse horário
                    </p>
                  )}
                </>
              )}
              {precisaLink && (
                <Input label="Link da reunião" name="linkRemoto" placeholder="https://meet.google.com/..." value={form.linkRemoto} onChange={handleChange} error={erros.linkRemoto} />
              )}

              <div className="bg-light rounded p-3 small mb-3">
                <div className="fw-semibold mb-1">Resumo</div>
                <div>
                  {form.dataHora
                    ? `${formatarDataHora(deInputDataHora(form.dataHora))} - ${horaFim(deInputDataHora(form.dataHora), Number(form.duracao))}`
                    : 'Data ainda não escolhida'}
                </div>
                <div>
                  {precisaSala ? (salaEscolhida ? `${salaEscolhida.nome} - Bloco ${salaEscolhida.bloco}` : 'Sala não escolhida') : 'Sem sala'} |{' '}
                  {listaModalidades.find((m) => m.valor === form.modalidade)?.label}
                </div>
                <div>3 membros + 1 suplente</div>
              </div>

              <Button type="submit" className="w-100" carregando={enviando}>
                Enviar solicitação
              </Button>
              <p className="text-muted small text-center mt-2 mb-0">
                A coordenação confirma o agendamento depois.
              </p>
            </Card>
          </div>
        </div>
      </form>
    </>
  );
};
