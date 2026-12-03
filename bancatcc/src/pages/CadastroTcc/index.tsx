import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import type { Mensagem } from '../../components/Alert';
import { StatusBadge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';
import { Spinner } from '../../components/Spinner';
import { TextArea } from '../../components/TextArea';
import { useSessao } from '../../contexts/AuthContext';
import type { PeriodoLetivo } from '../../models/PeriodoLetivo';
import type { Professor } from '../../models/Professor';
import type { Tcc } from '../../models/Tcc';
import { MSG_ERRO_API } from '../../services/api';
import { periodoService } from '../../services/periodoService';
import { professorService } from '../../services/professorService';
import { tccService } from '../../services/tccService';
import { agoraLocal } from '../../utils/formatar';

interface FormTcc {
  titulo: string;
  resumo: string;
  palavrasChave: string;
  orientadorId: string;
  coorientadorId: string;
  periodoId: string;
}

type ErrosTcc = Partial<Record<keyof FormTcc, string>>;

const formInicial: FormTcc = {
  titulo: '',
  resumo: '',
  palavrasChave: '',
  orientadorId: '',
  coorientadorId: '',
  periodoId: '',
};

function formatarNomeProf(p: Professor) {
  let nome = p.usuario?.nome ?? 'Professor';
  if (p.externo) nome += ` (externo - ${p.instituicaoOrigem})`;
  return nome;
}

export const CadastroTcc = () => {
  const { alunoId } = useSessao();
  const [tcc, setTcc] = useState<Tcc | null>(null);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');
  const [atualizar, setAtualizar] = useState(0);

  const [form, setForm] = useState<FormTcc>(formInicial);
  const [erros, setErros] = useState<ErrosTcc>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);

  useEffect(() => {
    if (alunoId === null) return;

    async function carregar() {
      try {
        const [tccs, listaProfs, listaPeriodos] = await Promise.all([
          tccService.listarPorAluno(alunoId!),
          professorService.listarComUsuario(),
          periodoService.listar(),
        ]);
        const meuTcc = tccs[0] ?? null;
        setTcc(meuTcc);
        setProfessores(listaProfs);
        setPeriodos(listaPeriodos);
        setErroCarga('');

        if (meuTcc) {
          setForm({
            titulo: meuTcc.titulo,
            resumo: meuTcc.resumo,
            palavrasChave: meuTcc.palavrasChave,
            orientadorId: String(meuTcc.orientadorId),
            coorientadorId: meuTcc.coorientadorId ? String(meuTcc.coorientadorId) : '',
            periodoId: String(meuTcc.periodoId),
          });
        } else if (listaPeriodos.length > 0) {
          setForm((atual) => ({ ...atual, periodoId: String(listaPeriodos[listaPeriodos.length - 1].id) }));
        }
      } catch (err) {
        console.error(err);
        setErroCarga(MSG_ERRO_API);
      } finally {
        setCarregando(false);
      }
    }

    carregar();
  }, [alunoId, atualizar]);

  if (alunoId === null) {
    return <Alert variant="danger">Seu usuário não tem cadastro de aluno. Procure a coordenação.</Alert>;
  }

  const podeEditar = !tcc || tcc.status === 'EM_ANDAMENTO';

  function validar(): ErrosTcc {
    const e: ErrosTcc = {};
    if (form.titulo.trim().length < 10) e.titulo = 'O título precisa ter pelo menos 10 caracteres.';
    if (form.resumo.trim().length < 30) e.resumo = 'O resumo precisa ter pelo menos 30 caracteres.';
    if (!form.palavrasChave.trim()) e.palavrasChave = 'Informe ao menos uma palavra-chave.';
    if (!form.orientadorId) e.orientadorId = 'Escolha o orientador.';
    if (form.coorientadorId && form.coorientadorId === form.orientadorId) {
      e.coorientadorId = 'O coorientador não pode ser igual ao orientador.';
    }
    if (!form.periodoId) e.periodoId = 'Escolha o período letivo.';
    return e;
  }

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (alunoId === null) return;

    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const dados = {
      titulo: form.titulo.trim(),
      resumo: form.resumo.trim(),
      palavrasChave: form.palavrasChave.trim(),
      orientadorId: Number(form.orientadorId),
      coorientadorId: form.coorientadorId ? Number(form.coorientadorId) : null,
      periodoId: Number(form.periodoId),
    };

    setSalvando(true);
    try {
      if (!tcc) {
        await tccService.criar({ ...dados, alunoId, status: 'EM_ANDAMENTO', criadoEm: agoraLocal() });
        setMensagem({ tipo: 'success', texto: 'TCC cadastrado! Agora você pode enviar o PDF pré-banca.' });
      } else {
        await tccService.atualizar(tcc.id, dados);
        setMensagem({ tipo: 'success', texto: 'Dados do TCC atualizados.' });
      }
      setAtualizar((v) => v + 1);
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setSalvando(false);
    }
  }

  const opcoesOrientador = professores
    .filter((p) => !p.externo)
    .map((p) => ({ value: p.id, label: formatarNomeProf(p) }));

  const opcoesCoorientador = professores
    .filter((p) => String(p.id) !== form.orientadorId)
    .map((p) => ({ value: p.id, label: formatarNomeProf(p) }));

  const opcoesPeriodo = periodos.map((p) => ({ value: p.id, label: p.descricao }));

  return (
    <>
      <div className="d-flex align-items-center gap-3 mb-4">
        <h2 className="mb-0">{tcc ? 'Meu TCC' : 'Cadastrar TCC'}</h2>
        {tcc && <StatusBadge status={tcc.status} />}
      </div>

      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>
          {mensagem.texto}{' '}
          {mensagem.tipo === 'success' && <Link to="/aluno/envio-pdf">Ir para o envio do PDF</Link>}
        </Alert>
      )}
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}
      {!podeEditar && (
        <Alert variant="info">
          Seu PDF já foi aprovado pelo orientador, então os dados do TCC não podem mais ser alterados.
        </Alert>
      )}

      {carregando ? (
        <Spinner />
      ) : (
        <div className="row">
          <div className="col-xl-8">
            <Card>
              <form onSubmit={handleSubmit} noValidate>
                <fieldset disabled={!podeEditar}>
                  <Input label="Título" name="titulo" value={form.titulo} onChange={handleChange} error={erros.titulo} />
                  <TextArea label="Resumo" name="resumo" rows={5} value={form.resumo} onChange={handleChange} error={erros.resumo} />
                  <Input
                    label="Palavras-chave (separadas por vírgula)"
                    name="palavrasChave"
                    placeholder="Ex.: redes neurais, saúde"
                    value={form.palavrasChave}
                    onChange={handleChange}
                    error={erros.palavrasChave}
                  />
                  <div className="row">
                    <div className="col-md-6">
                      <Select label="Orientador" name="orientadorId" placeholder="Selecione..." options={opcoesOrientador} value={form.orientadorId} onChange={handleChange} error={erros.orientadorId} />
                    </div>
                    <div className="col-md-6">
                      <Select label="Coorientador (opcional)" name="coorientadorId" placeholder="Sem coorientador" options={opcoesCoorientador} value={form.coorientadorId} onChange={handleChange} error={erros.coorientadorId} />
                    </div>
                  </div>
                  <Select label="Período letivo" name="periodoId" placeholder="Selecione..." options={opcoesPeriodo} value={form.periodoId} onChange={handleChange} error={erros.periodoId} />
                  {podeEditar && (
                    <Button type="submit" carregando={salvando}>
                      {tcc ? 'Salvar alterações' : 'Cadastrar TCC'}
                    </Button>
                  )}
                </fieldset>
              </form>
            </Card>
          </div>
        </div>
      )}
    </>
  );
};
