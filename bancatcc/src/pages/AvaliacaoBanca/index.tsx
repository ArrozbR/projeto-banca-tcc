import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import type { Mensagem } from '../../components/Alert';
import { StatusBadge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Checkbox } from '../../components/Checkbox';
import { Input } from '../../components/Input';
import { Spinner } from '../../components/Spinner';
import { TextArea } from '../../components/TextArea';
import { useSessao } from '../../contexts/AuthContext';
import type { Aluno } from '../../models/Aluno';
import type { ArquivoTcc } from '../../models/ArquivoTcc';
import { calcularNotaFinal, definirResultado } from '../../models/Avaliacao';
import type { Avaliacao } from '../../models/Avaliacao';
import type { BancaDetalhada } from '../../models/Banca';
import { ehTitular } from '../../models/MembroBanca';
import type { PeriodoLetivo } from '../../models/PeriodoLetivo';
import type { Professor } from '../../models/Professor';
import { MSG_ERRO_API } from '../../services/api';
import { alunoService } from '../../services/alunoService';
import { arquivoService } from '../../services/arquivoService';
import { avaliacaoService } from '../../services/avaliacaoService';
import { bancaService } from '../../services/bancaService';
import { periodoService } from '../../services/periodoService';
import { professorService } from '../../services/professorService';
import { tccService } from '../../services/tccService';
import { agoraLocal, formatarData, formatarDataHora, formatarNota, formatarTamanho } from '../../utils/formatar';

interface FormAvaliacao {
  nota: string;
  parecer: string;
  exigeCorrecoes: boolean;
}

type ErrosAvaliacao = Partial<Record<keyof FormAvaliacao, string>>;

interface DadosTela {
  banca: BancaDetalhada;
  professores: Professor[];
  alunos: Aluno[];
  arquivo: ArquivoTcc;
  avaliacoes: Avaliacao[];
  periodo: PeriodoLetivo;
}

export function AvaliacaoBanca() {
  const { id } = useParams();
  const { professorId } = useSessao();

  const [dados, setDados] = useState<DadosTela | null>(null);
  const [erroCarga, setErroCarga] = useState('');
  const [reload, setReload] = useState(0);

  const [form, setForm] = useState<FormAvaliacao>({ nota: '', parecer: '', exigeCorrecoes: false });
  const [erros, setErros] = useState<ErrosAvaliacao>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    async function carregar() {
      try {
        const banca = await bancaService.buscarDetalhada(Number(id));
        const [professores, alunos, arquivo, avaliacoes, periodo] = await Promise.all([
          professorService.listarComUsuario(),
          alunoService.listarComUsuario(),
          arquivoService.buscarPorId(banca.arquivoAvaliadoId),
          avaliacaoService.listarPorMembros(banca.membrosBanca.map((m) => m.id)),
          periodoService.buscarPorId(banca.tcc.periodoId),
        ]);

        setDados({ banca, professores, alunos, arquivo, avaliacoes, periodo });
        setErroCarga('');

        const meuMembro = banca.membrosBanca.find((m) => m.professorId === professorId);
        const minha = avaliacoes.find((a) => a.membroBancaId === meuMembro?.id);
        if (minha) {
          setForm({
            nota: String(minha.nota),
            parecer: minha.parecer,
            exigeCorrecoes: minha.exigeCorrecoes,
          });
        }
      } catch (err) {
        console.error(err);
        setErroCarga(MSG_ERRO_API);
      }
    }

    carregar();
  }, [id, professorId, reload]);

  if (erroCarga) return <Alert variant="danger">{erroCarga}</Alert>;
  if (!dados) return <Spinner />;

  const { banca, professores, alunos, arquivo, avaliacoes, periodo } = dados;
  const meuMembro = banca.membrosBanca.find((m) => m.professorId === professorId);
  const minhaAvaliacao = avaliacoes.find((a) => a.membroBancaId === meuMembro?.id);
  const nomeAluno = alunos.find((a) => a.id === banca.tcc.alunoId)?.usuario?.nome ?? '-';
  const local = banca.sala ? `${banca.sala.nome} - Bloco ${banca.sala.bloco}` : 'Remota';

  function nomeProfessor(idProfessor: number) {
    return professores.find((p) => p.id === idProfessor)?.usuario?.nome ?? 'Professor';
  }

  function validar(): ErrosAvaliacao {
    const e: ErrosAvaliacao = {};
    const nota = Number(form.nota.replace(',', '.'));
    if (!form.nota.trim()) {
      e.nota = 'Informe a nota.';
    } else if (Number.isNaN(nota) || nota < 0 || nota > 10) {
      e.nota = 'A nota deve ser um número de 0 a 10.';
    }
    if (form.parecer.trim().length < 10) {
      e.parecer = 'Escreva um parecer com pelo menos 10 caracteres.';
    }
    return e;
  }

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    const isCheck = e.target instanceof HTMLInputElement && e.target.type === 'checkbox';
    setForm({ ...form, [name]: isCheck ? (e.target as HTMLInputElement).checked : value });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!meuMembro) return;

    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const dadosAvaliacao = {
      membroBancaId: meuMembro.id,
      nota: Number(form.nota.replace(',', '.')),
      parecer: form.parecer.trim(),
      exigeCorrecoes: form.exigeCorrecoes,
      registradaEm: agoraLocal(),
    };

    setSalvando(true);
    try {
      if (minhaAvaliacao) {
        await avaliacaoService.atualizar(minhaAvaliacao.id, dadosAvaliacao);
      } else {
        await avaliacaoService.criar(dadosAvaliacao);
      }

      const titulares = banca.membrosBanca.filter((m) => ehTitular(m) && m.statusConvite !== 'RECUSADO');
      const avaliacoesTitulares = await avaliacaoService.listarPorMembros(titulares.map((m) => m.id));

      if (avaliacoesTitulares.length === titulares.length) {
        const notaFinal = calcularNotaFinal(avaliacoesTitulares);
        const resultado = definirResultado(avaliacoesTitulares);
        await bancaService.atualizar(banca.id, {
          notaFinal,
          resultado,
          status: 'REALIZADA',
          prazoCorrecoes: resultado === 'APROVADO_COM_RESSALVAS' ? periodo.prazoEnvioVersaoFinal : '',
        });
        await tccService.atualizar(banca.tccId, { status: resultado });
        setMensagem({
          tipo: 'success',
          texto: `Avaliação salva! Todos avaliaram: nota final ${formatarNota(notaFinal)} (${resultado.replaceAll('_', ' ')}).`,
        });
      } else {
        const faltam = titulares.length - avaliacoesTitulares.length;
        setMensagem({
          tipo: 'success',
          texto: `Avaliação salva! Falta(m) ${faltam} avaliação(ões) para fechar o resultado.`,
        });
      }
      setReload((r) => r + 1);
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setSalvando(false);
    }
  }

  let bloqueio = '';
  if (!meuMembro) {
    bloqueio = 'Você não faz parte desta banca.';
  } else if (meuMembro.papel === 'SUPLENTE') {
    bloqueio = 'Suplentes não registram nota, a não ser que substituam um titular.';
  } else if (banca.status !== 'CONFIRMADA' && banca.status !== 'REALIZADA') {
    bloqueio = 'A avaliação só abre depois que a coordenação confirmar a banca.';
  }

  return (
    <>
      <h2 className="mb-1">Avaliação da banca</h2>
      <p className="text-muted mb-4">
        {formatarDataHora(banca.dataHoraInicio)} | {local}
        {meuMembro && (
          <>
            {' '}| Papel: <StatusBadge status={meuMembro.papel} />
          </>
        )}
      </p>
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>{mensagem.texto}</Alert>
      )}

      <div className="row">
        <div className="col-lg-5">
          <Card>
            <small className="text-muted">Aluno</small>
            <p className="fw-semibold">{nomeAluno}</p>
            <small className="text-muted">Título</small>
            <p className="fw-semibold">{banca.tcc.titulo}</p>
            <div className="border rounded p-2 d-flex align-items-center gap-2 mb-3">
              <i className="bi bi-file-earmark-pdf-fill text-danger fs-3" />
              <div>
                <div className="fw-semibold small">{arquivo.nomeOriginal}</div>
                <small className="text-muted">
                  {arquivo.tipo} | v{arquivo.versao} | {formatarTamanho(arquivo.tamanhoBytes)}
                </small>
              </div>
            </div>
            <small className="text-muted">Composição</small>
            <ul className="list-unstyled mb-0">
              {banca.membrosBanca.map((m) => {
                const av = avaliacoes.find((a) => a.membroBancaId === m.id);
                let textoNota = 'pendente';
                if (m.papel === 'SUPLENTE') textoNota = '-';
                else if (av) textoNota = `nota ${formatarNota(av.nota)}`;

                return (
                  <li key={m.id} className="d-flex justify-content-between border-bottom py-1 small">
                    <span>{nomeProfessor(m.professorId)} - {m.papel.toLowerCase()}</span>
                    <span className="text-muted">{textoNota}</span>
                  </li>
                );
              })}
            </ul>
          </Card>

          {banca.notaFinal !== undefined && banca.resultado && (
            <Card title="Resultado da banca">
              <div className="d-flex align-items-center gap-3">
                <span className="fs-2 fw-bold text-primary">{formatarNota(banca.notaFinal)}</span>
                <StatusBadge status={banca.resultado} />
              </div>
              {banca.prazoCorrecoes && (
                <small className="text-muted">Prazo para correções: {formatarData(banca.prazoCorrecoes)}</small>
              )}
            </Card>
          )}
        </div>

        <div className="col-lg-7">
          <Card title="Sua avaliação">
            {bloqueio ? (
              <Alert variant="info">{bloqueio}</Alert>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div className="row">
                  <div className="col-sm-4">
                    <Input
                      label="Nota (0 a 10)"
                      name="nota"
                      type="number"
                      min={0}
                      max={10}
                      step={0.1}
                      value={form.nota}
                      onChange={handleChange}
                      error={erros.nota}
                    />
                  </div>
                </div>
                <TextArea label="Parecer" name="parecer" rows={5} value={form.parecer} onChange={handleChange} error={erros.parecer} />
                <Checkbox
                  label="Exigir correções antes da versão final"
                  name="exigeCorrecoes"
                  checked={form.exigeCorrecoes}
                  onChange={handleChange}
                />
                <Button type="submit" carregando={salvando}>
                  {minhaAvaliacao ? 'Atualizar avaliação' : 'Registrar avaliação'}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
