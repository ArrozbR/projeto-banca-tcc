import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import type { Mensagem } from '../../components/Alert';
import { StatusBadge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { FileInput } from '../../components/FileInput';
import { Select } from '../../components/Select';
import { Spinner } from '../../components/Spinner';
import { Table } from '../../components/Table';
import type { Column } from '../../components/Table';
import { TextArea } from '../../components/TextArea';
import { useSessao } from '../../contexts/AuthContext';
import { validarArquivoPdf } from '../../models/ArquivoTcc';
import type { ArquivoTcc, TipoArquivo } from '../../models/ArquivoTcc';
import type { Tcc } from '../../models/Tcc';
import { MSG_ERRO_API } from '../../services/api';
import { arquivoService } from '../../services/arquivoService';
import { tccService } from '../../services/tccService';
import { agoraLocal, formatarDataHora, formatarTamanho } from '../../utils/formatar';

const opcoesTipo = [
  { value: 'PRE_BANCA', label: 'PRE_BANCA - versão para a banca' },
  { value: 'VERSAO_CORRIGIDA', label: 'VERSAO_CORRIGIDA - depois das correções' },
  { value: 'VERSAO_FINAL', label: 'VERSAO_FINAL - versão definitiva' },
];

export function EnvioPdf() {
  const { usuario, alunoId } = useSessao();
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [reload, setReload] = useState(0);

  const [tipo, setTipo] = useState<TipoArquivo>('PRE_BANCA');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [erroArquivo, setErroArquivo] = useState('');
  const [observacao, setObservacao] = useState('');
  const [chaveInput, setChaveInput] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    if (alunoId === null) return;

    async function carregar() {
      try {
        const tccs = await tccService.listarPorAluno(alunoId!);
        const meuTcc = tccs[0] ?? null;
        const versoes = meuTcc ? await arquivoService.listarPorTcc(meuTcc.id) : [];
        setTcc(meuTcc);
        setArquivos(versoes);
        setErroCarga('');
      } catch (err) {
        console.error(err);
        setErroCarga(MSG_ERRO_API);
      } finally {
        setCarregando(false);
      }
    }

    carregar();
  }, [alunoId, reload]);

  if (alunoId === null) {
    return <Alert variant="danger">Seu usuário não tem cadastro de aluno. Procure a coordenação.</Alert>;
  }

  function handleArquivo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setArquivo(file);
    if (file) {
      setErroArquivo(validarArquivoPdf(file) ?? '');
    } else {
      setErroArquivo('');
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!tcc) return;

    if (!arquivo) {
      setErroArquivo('Selecione o arquivo PDF.');
      return;
    }

    const erro = validarArquivoPdf(arquivo);
    if (erro) {
      setErroArquivo(erro);
      return;
    }

    let maiorVersao = 0;
    for (const a of arquivos) {
      if (a.versao > maiorVersao) maiorVersao = a.versao;
    }
    const proximaVersao = maiorVersao + 1;

    setEnviando(true);
    try {
      await arquivoService.criar({
        tccId: tcc.id,
        enviadoPorId: usuario.id,
        tipo,
        versao: proximaVersao,
        nomeOriginal: arquivo.name,
        mimeType: arquivo.type,
        tamanhoBytes: arquivo.size,
        enviadoEm: agoraLocal(),
        status: 'PENDENTE',
        observacao: observacao.trim() || undefined,
      });
      setMensagem({ tipo: 'success', texto: `Versão v${proximaVersao} enviada! Agora é aguardar o orientador.` });
      setArquivo(null);
      setObservacao('');
      setChaveInput((k) => k + 1);
      setReload((r) => r + 1);
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setEnviando(false);
    }
  }

  const versaoAprovada = arquivos.find((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR');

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
      <h2 className="mb-4">Envio do arquivo do TCC</h2>
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>{mensagem.texto}</Alert>
      )}
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}

      {carregando ? (
        <Spinner />
      ) : !tcc ? (
        <Alert variant="warning">
          Você ainda não cadastrou o seu TCC. <Link to="/aluno/tcc">Cadastre o TCC primeiro</Link>.
        </Alert>
      ) : (
        <div className="row">
          <div className="col-lg-5">
            <Card title="Nova versão">
              <form onSubmit={handleSubmit} noValidate>
                <Select
                  label="Tipo de envio"
                  name="tipo"
                  options={opcoesTipo}
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as TipoArquivo)}
                />
                <FileInput
                  key={chaveInput}
                  label="Arquivo PDF"
                  name="arquivo"
                  accept="application/pdf"
                  onChange={handleArquivo}
                  error={erroArquivo}
                  ajuda="Somente .pdf, com no máximo 20 MB."
                />
                {arquivo && !erroArquivo && (
                  <p className="small text-muted">
                    <i className="bi bi-file-earmark-pdf text-danger me-1" />
                    {arquivo.name} ({formatarTamanho(arquivo.size)})
                  </p>
                )}
                <TextArea
                  label="Observação para o orientador (opcional)"
                  name="observacao"
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                />
                <Button type="submit" className="w-100" carregando={enviando}>
                  <i className="bi bi-cloud-arrow-up me-1" />
                  Enviar arquivo
                </Button>
              </form>
            </Card>
          </div>

          <div className="col-lg-7">
            <Card title="Histórico de versões">
              <Table columns={colunas} data={arquivos} emptyMessage="Nenhuma versão enviada ainda." />
              {versaoAprovada && (
                <div className="alert alert-light border small mt-3 mb-0">
                  <i className="bi bi-shield-check me-1" />
                  A versão <strong>v{versaoAprovada.versao}</strong> foi aprovada pelo orientador e vai para a banca.
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
