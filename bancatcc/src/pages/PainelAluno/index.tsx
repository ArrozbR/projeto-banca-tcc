import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import { StatusBadge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { Spinner } from '../../components/Spinner';
import { useSessao } from '../../contexts/AuthContext';
import type { ArquivoTcc } from '../../models/ArquivoTcc';
import type { Banca } from '../../models/Banca';
import type { PeriodoLetivo } from '../../models/PeriodoLetivo';
import type { Professor } from '../../models/Professor';
import type { Sala } from '../../models/Sala';
import type { Tcc } from '../../models/Tcc';
import { MSG_ERRO_API } from '../../services/api';
import { arquivoService } from '../../services/arquivoService';
import { bancaService } from '../../services/bancaService';
import { periodoService } from '../../services/periodoService';
import { professorService } from '../../services/professorService';
import { salaService } from '../../services/salaService';
import { tccService } from '../../services/tccService';
import { formatarData, formatarDataHora, formatarNota } from '../../utils/formatar';

interface DadosPainel {
  tcc: Tcc | null;
  periodo: PeriodoLetivo | null;
  professores: Professor[];
  salas: Sala[];
  arquivos: ArquivoTcc[];
  bancaAtiva: Banca | null;
}

export const PainelAluno = () => {
  const { usuario, alunoId } = useSessao();
  const [dados, setDados] = useState<DadosPainel | null>(null);
  const [erroCarga, setErroCarga] = useState('');

  useEffect(() => {
    if (alunoId === null) return;

    async function carregar() {
      try {
        const [tccs, periodos, professores, salas] = await Promise.all([
          tccService.listarPorAluno(alunoId!),
          periodoService.listar(),
          professorService.listarComUsuario(),
          salaService.listar(),
        ]);

        const tcc = tccs[0] ?? null;
        let arquivos: ArquivoTcc[] = [];
        let bancas: Banca[] = [];

        if (tcc) {
          arquivos = await arquivoService.listarPorTcc(tcc.id);
          bancas = await bancaService.listarPorTcc(tcc.id);
        }

        const periodo =
          periodos.find((p) => p.id === tcc?.periodoId) ?? periodos[periodos.length - 1] ?? null;
        const bancaAtiva = bancas.find((b) => b.status !== 'CANCELADA') ?? null;

        setDados({ tcc, periodo, professores, salas, arquivos, bancaAtiva });
      } catch (err) {
        console.error(err);
        setErroCarga(MSG_ERRO_API);
      }
    }

    carregar();
  }, [alunoId]);

  const primeiroNome = usuario.nome.split(' ')[0];

  if (erroCarga) return <Alert variant="danger">{erroCarga}</Alert>;
  if (!dados) return <Spinner />;

  const { tcc, periodo, professores, salas, arquivos, bancaAtiva } = dados;

  function nomeProf(id: number | null) {
    const p = professores.find((prof) => prof.id === id);
    return p?.usuario?.nome;
  }

  const pdfAprovado = arquivos.find((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR');
  const ultimoPreBanca = arquivos.find((a) => a.tipo === 'PRE_BANCA');

  const etapas = [
    { titulo: 'TCC cadastrado', feita: tcc !== null },
    { titulo: 'PDF pré-banca aprovado', feita: pdfAprovado !== undefined },
    { titulo: 'Banca solicitada', feita: bancaAtiva !== null },
    { titulo: 'Defesa', feita: bancaAtiva?.status === 'REALIZADA' },
    { titulo: 'Versão final', feita: tcc?.status === 'CONCLUIDO' },
  ];
  const etapaAtual = etapas.findIndex((e) => !e.feita);

  let textoPdf = 'Nenhum PDF enviado';
  if (pdfAprovado) {
    textoPdf = `PDF aprovado (v${pdfAprovado.versao})`;
  } else if (ultimoPreBanca) {
    textoPdf = `PDF v${ultimoPreBanca.versao}: ${ultimoPreBanca.status.replaceAll('_', ' ').toLowerCase()}`;
  }

  return (
    <>
      <h2 className="mb-0">Olá, {primeiroNome}</h2>
      <p className="text-muted mb-4">Acompanhe o andamento do seu TCC.</p>

      {!tcc ? (
        <Card>
          <p className="mb-2">Você ainda não cadastrou o seu TCC.</p>
          <Link to="/aluno/tcc" className="btn btn-primary">Cadastrar TCC</Link>
        </Card>
      ) : (
        <Card>
          <div className="d-flex justify-content-between align-items-start gap-2">
            <div>
              <small className="text-muted">Meu TCC</small>
              <h5 className="mb-1">{tcc.titulo}</h5>
              <small className="text-muted">
                Orientador: {nomeProf(tcc.orientadorId) ?? '-'}
                {tcc.coorientadorId !== null && ` | Coorientador: ${nomeProf(tcc.coorientadorId) ?? '-'}`}
              </small>
            </div>
            <StatusBadge status={tcc.status} />
          </div>
          <hr />
          <div className="d-flex justify-content-between text-center flex-wrap gap-2">
            {etapas.map((etapa, i) => {
              let corCirculo = 'bg-light border text-muted';
              if (etapa.feita) corCirculo = 'bg-success text-white';
              else if (i === etapaAtual) corCirculo = 'bg-primary text-white';

              return (
                <div key={etapa.titulo} className="flex-fill">
                  <div
                    className={`rounded-circle mx-auto mb-1 d-flex align-items-center justify-content-center fw-bold ${corCirculo}`}
                    style={{ width: 36, height: 36 }}
                  >
                    {etapa.feita ? <i className="bi bi-check-lg" /> : i + 1}
                  </div>
                  <small className={i === etapaAtual ? 'fw-semibold' : 'text-muted'}>{etapa.titulo}</small>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {periodo && (
        <div className="row">
          <div className="col-md-4">
            <Card>
              <small className="text-muted">Prazo pré-banca</small>
              <div className="fs-3 fw-bold">{formatarData(periodo.prazoEnvioPreBanca)}</div>
              <small className={pdfAprovado ? 'text-success' : 'text-muted'}>{textoPdf}</small>
            </Card>
          </div>
          <div className="col-md-4">
            <Card>
              <small className="text-muted">Janela de agendamento</small>
              <div className="fs-3 fw-bold">
                {formatarData(periodo.inicioAgendamento).slice(0, 5)} - {formatarData(periodo.fimAgendamento).slice(0, 5)}
              </div>
              {tcc?.status === 'APTO_BANCA' && !bancaAtiva ? (
                <Link to="/aluno/solicitar-banca" className="btn btn-primary btn-sm">Solicitar banca</Link>
              ) : (
                <small className="text-muted">Período {periodo.descricao}</small>
              )}
            </Card>
          </div>
          <div className="col-md-4">
            <Card>
              <small className="text-muted">Prazo versão final</small>
              <div className="fs-3 fw-bold">{formatarData(periodo.prazoEnvioVersaoFinal)}</div>
              <small className="text-muted">Após a defesa</small>
            </Card>
          </div>
        </div>
      )}

      {bancaAtiva && (
        <Card title="Minha banca" acoes={<StatusBadge status={bancaAtiva.status} />}>
          <p className="mb-1">
            <i className="bi bi-calendar-event me-2" />
            {formatarDataHora(bancaAtiva.dataHoraInicio)}
          </p>
          <p className="mb-1">
            <i className="bi bi-geo-alt me-2" />
            {salas.find((s) => s.id === bancaAtiva.salaId)?.nome ?? 'Remota'} - {bancaAtiva.modalidade}
          </p>
          {bancaAtiva.status === 'REALIZADA' && (
            <p className="mb-0">
              <i className="bi bi-award me-2" />
              Nota final: <strong>{formatarNota(bancaAtiva.notaFinal)}</strong>{' '}
              {bancaAtiva.resultado && <StatusBadge status={bancaAtiva.resultado} />}
              {bancaAtiva.prazoCorrecoes && ` - Correções até ${formatarData(bancaAtiva.prazoCorrecoes)}`}
            </p>
          )}
        </Card>
      )}
    </>
  );
};
