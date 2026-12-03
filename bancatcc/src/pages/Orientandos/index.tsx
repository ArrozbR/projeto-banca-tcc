import { useEffect, useState } from 'react';
import { Alert } from '../../components/Alert';
import type { Mensagem } from '../../components/Alert';
import { StatusBadge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { Table } from '../../components/Table';
import type { Column } from '../../components/Table';
import { TextArea } from '../../components/TextArea';
import { useSessao } from '../../contexts/AuthContext';
import type { Aluno } from '../../models/Aluno';
import type { ArquivoTcc } from '../../models/ArquivoTcc';
import type { StatusTcc, Tcc } from '../../models/Tcc';
import { MSG_ERRO_API } from '../../services/api';
import { alunoService } from '../../services/alunoService';
import { arquivoService } from '../../services/arquivoService';
import { tccService } from '../../services/tccService';
import { formatarDataHora, formatarTamanho } from '../../utils/formatar';

function proximoStatusTcc(arquivo: ArquivoTcc, tcc: Tcc): StatusTcc | null {
  if (arquivo.tipo === 'PRE_BANCA' && tcc.status === 'EM_ANDAMENTO') {
    return 'APTO_BANCA';
  }
  if (
    arquivo.tipo === 'VERSAO_FINAL' &&
    (tcc.status === 'APROVADO' || tcc.status === 'APROVADO_COM_RESSALVAS')
  ) {
    return 'CONCLUIDO';
  }
  return null;
}

export function Orientandos() {
  const { professorId } = useSessao();
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [reload, setReload] = useState(0);

  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [processandoId, setProcessandoId] = useState<number | null>(null);
  const [paraRejeitar, setParaRejeitar] = useState<ArquivoTcc | null>(null);
  const [motivo, setMotivo] = useState('');
  const [erroMotivo, setErroMotivo] = useState('');

  useEffect(() => {
    if (professorId === null) return;

    async function carregar() {
      try {
        const [listaTccs, listaAlunos, listaArquivos] = await Promise.all([
          tccService.listarPorOrientador(professorId!),
          alunoService.listarComUsuario(),
          arquivoService.listar(),
        ]);
        setTccs(listaTccs);
        setAlunos(listaAlunos);
        setArquivos(listaArquivos);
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

  async function handleAprovar(arquivo: ArquivoTcc, tcc: Tcc) {
    setProcessandoId(arquivo.id);
    try {
      await arquivoService.atualizar(arquivo.id, { status: 'APROVADO_ORIENTADOR' });
      const novoStatus = proximoStatusTcc(arquivo, tcc);
      if (novoStatus) {
        await tccService.atualizar(tcc.id, { status: novoStatus });
      }
      setMensagem({
        tipo: 'success',
        texto: novoStatus
          ? `Versão v${arquivo.versao} aprovada. Status do TCC atualizado para ${novoStatus.replaceAll('_', ' ')}.`
          : `Versão v${arquivo.versao} aprovada.`,
      });
      setReload((r) => r + 1);
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setProcessandoId(null);
    }
  }

  function abrirRejeicao(arquivo: ArquivoTcc) {
    setParaRejeitar(arquivo);
    setMotivo('');
    setErroMotivo('');
  }

  async function confirmarRejeicao() {
    if (!paraRejeitar) return;
    if (motivo.trim().length < 5) {
      setErroMotivo('Explique ao aluno o motivo da rejeição.');
      return;
    }

    setProcessandoId(paraRejeitar.id);
    try {
      await arquivoService.atualizar(paraRejeitar.id, {
        status: 'REJEITADO',
        observacao: motivo.trim(),
      });
      setMensagem({ tipo: 'success', texto: `Versão v${paraRejeitar.versao} rejeitada.` });
      setParaRejeitar(null);
      setReload((r) => r + 1);
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setProcessandoId(null);
    }
  }

  function nomeAluno(alunoId: number) {
    const a = alunos.find((item) => item.id === alunoId);
    return a?.usuario?.nome ?? '-';
  }

  const colunas: Column<ArquivoTcc>[] = [
    { header: 'Versão', render: (a) => <strong>v{a.versao}</strong> },
    { header: 'Tipo', render: (a) => a.tipo },
    { header: 'Arquivo', render: (a) => a.nomeOriginal },
    { header: 'Enviado em', render: (a) => formatarDataHora(a.enviadoEm) },
    { header: 'Tamanho', render: (a) => formatarTamanho(a.tamanhoBytes) },
    { header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    { header: 'Observação', render: (a) => <small className="text-muted">{a.observacao ?? '-'}</small> },
  ];

  return (
    <>
      <h2 className="mb-4">Orientandos</h2>
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>{mensagem.texto}</Alert>
      )}
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}

      {carregando ? (
        <Spinner />
      ) : tccs.length === 0 ? (
        <Alert variant="info">Você não orienta nenhum TCC no momento.</Alert>
      ) : (
        tccs.map((tcc) => {
          const versoes = arquivos
            .filter((a) => a.tccId === tcc.id)
            .sort((a, b) => b.versao - a.versao);

          return (
            <Card key={tcc.id} title={tcc.titulo} acoes={<StatusBadge status={tcc.status} />}>
              <p className="text-muted small">
                <i className="bi bi-person me-1" />
                Aluno(a): {nomeAluno(tcc.alunoId)}
              </p>
              <Table
                columns={colunas}
                data={versoes}
                emptyMessage="O aluno ainda não enviou nenhum PDF."
                renderActions={(a) =>
                  a.status === 'PENDENTE' ? (
                    <>
                      <Button size="sm" variant="success" className="me-2" carregando={processandoId === a.id} onClick={() => handleAprovar(a, tcc)}>
                        <i className="bi bi-check-lg" /> Aprovar
                      </Button>
                      <Button size="sm" variant="outline-danger" disabled={processandoId === a.id} onClick={() => abrirRejeicao(a)}>
                        <i className="bi bi-x-lg" /> Rejeitar
                      </Button>
                    </>
                  ) : null
                }
              />
            </Card>
          );
        })
      )}

      <Modal
        show={paraRejeitar !== null}
        title={`Rejeitar versão v${paraRejeitar?.versao ?? ''}`}
        onClose={() => setParaRejeitar(null)}
        footer={
          <>
            <Button variant="outline-secondary" onClick={() => setParaRejeitar(null)}>Cancelar</Button>
            <Button variant="danger" carregando={processandoId === paraRejeitar?.id} onClick={confirmarRejeicao}>
              Rejeitar
            </Button>
          </>
        }
      >
        <TextArea
          label="Motivo (o aluno vai ver)"
          name="motivo"
          rows={4}
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          error={erroMotivo}
        />
      </Modal>
    </>
  );
}
