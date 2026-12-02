import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Alert } from '../../components/Alert';
import type { Mensagem } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { Table } from '../../components/Table';
import type { Column } from '../../components/Table';
import type { NovoPeriodoLetivo, PeriodoLetivo } from '../../models/PeriodoLetivo';
import type { Tcc } from '../../models/Tcc';
import { MSG_ERRO_API } from '../../services/api';
import { periodoService } from '../../services/periodoService';
import { tccService } from '../../services/tccService';
import { formatarData } from '../../utils/formatar';

type ErrosPeriodo = Partial<Record<keyof NovoPeriodoLetivo, string>>;

const formVazio: NovoPeriodoLetivo = {
  descricao: '',
  inicioAgendamento: '',
  fimAgendamento: '',
  prazoEnvioPreBanca: '',
  prazoEnvioVersaoFinal: '',
};

export const Periodos = () => {
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');

  const [form, setForm] = useState<NovoPeriodoLetivo>(formVazio);
  const [erros, setErros] = useState<ErrosPeriodo>({});
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [paraExcluir, setParaExcluir] = useState<PeriodoLetivo | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  async function buscarTudo() {
    try {
      const listaPeriodos = await periodoService.listar();
      const listaTccs = await tccService.listar();
      setPeriodos(listaPeriodos);
      setTccs(listaTccs);
      setErroCarga('');
    } catch (err) {
      console.error(err);
      setErroCarga(MSG_ERRO_API);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    buscarTudo();
  }, []);

  function validar(): ErrosPeriodo {
    const errosForm: ErrosPeriodo = {};
    if (!form.descricao.trim()) errosForm.descricao = 'Informe a descrição (ex.: 2026-2).';
    if (!form.inicioAgendamento) errosForm.inicioAgendamento = 'Informe o início do agendamento.';
    if (!form.fimAgendamento) {
      errosForm.fimAgendamento = 'Informe o fim do agendamento.';
    } else if (form.inicioAgendamento && form.fimAgendamento < form.inicioAgendamento) {
      errosForm.fimAgendamento = 'O fim precisa ser depois do início.';
    }
    if (!form.prazoEnvioPreBanca) errosForm.prazoEnvioPreBanca = 'Informe o prazo do PDF pré-banca.';
    if (!form.prazoEnvioVersaoFinal) {
      errosForm.prazoEnvioVersaoFinal = 'Informe o prazo da versão final.';
    } else if (form.prazoEnvioPreBanca && form.prazoEnvioVersaoFinal < form.prazoEnvioPreBanca) {
      errosForm.prazoEnvioVersaoFinal = 'A versão final precisa ser depois da pré-banca.';
    }
    return errosForm;
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  function limparForm() {
    setForm(formVazio);
    setErros({});
    setEditandoId(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const dados: NovoPeriodoLetivo = { ...form, descricao: form.descricao.trim() };
    setSalvando(true);
    try {
      if (editandoId === null) {
        await periodoService.criar(dados);
        setMensagem({ tipo: 'success', texto: 'Período cadastrado com sucesso.' });
      } else {
        await periodoService.atualizar(editandoId, dados);
        setMensagem({ tipo: 'success', texto: 'Período atualizado com sucesso.' });
      }
      limparForm();
      await buscarTudo();
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setSalvando(false);
    }
  }

  function handleEditar(periodo: PeriodoLetivo) {
    setEditandoId(periodo.id);
    setErros({});
    setForm({
      descricao: periodo.descricao,
      inicioAgendamento: periodo.inicioAgendamento,
      fimAgendamento: periodo.fimAgendamento,
      prazoEnvioPreBanca: periodo.prazoEnvioPreBanca,
      prazoEnvioVersaoFinal: periodo.prazoEnvioVersaoFinal,
    });
  }

  function handleExcluir(periodo: PeriodoLetivo) {
    if (tccs.some((t) => t.periodoId === periodo.id)) {
      setMensagem({
        tipo: 'danger',
        texto: `O período ${periodo.descricao} tem TCCs cadastrados e não pode ser excluído.`,
      });
      return;
    }
    setParaExcluir(periodo);
  }

  async function confirmarExclusao() {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await periodoService.excluir(paraExcluir.id);
      setMensagem({ tipo: 'success', texto: 'Período excluído com sucesso.' });
      if (editandoId === paraExcluir.id) limparForm();
      await buscarTudo();
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setExcluindo(false);
      setParaExcluir(null);
    }
  }

  const colunas: Column<PeriodoLetivo>[] = [
    { header: 'Período', render: (p) => <strong>{p.descricao}</strong> },
    {
      header: 'Janela de agendamento',
      render: (p) => `${formatarData(p.inicioAgendamento)} a ${formatarData(p.fimAgendamento)}`,
    },
    { header: 'Prazo pré-banca', render: (p) => formatarData(p.prazoEnvioPreBanca) },
    { header: 'Prazo versão final', render: (p) => formatarData(p.prazoEnvioVersaoFinal) },
  ];

  return (
    <>
      <h2 className="mb-4">Períodos letivos</h2>
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>{mensagem.texto}</Alert>
      )}
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}

      <div className="row">
        <div className="col-lg-4">
          <Card title={editandoId === null ? 'Novo período' : 'Editar período'}>
            <form onSubmit={handleSubmit} noValidate>
              <Input label="Descrição" name="descricao" placeholder="Ex.: 2026-2" value={form.descricao} onChange={handleChange} error={erros.descricao} />
              <div className="row">
                <div className="col-sm-6">
                  <Input label="Início do agendamento" name="inicioAgendamento" type="date" value={form.inicioAgendamento} onChange={handleChange} error={erros.inicioAgendamento} />
                </div>
                <div className="col-sm-6">
                  <Input label="Fim do agendamento" name="fimAgendamento" type="date" value={form.fimAgendamento} onChange={handleChange} error={erros.fimAgendamento} />
                </div>
              </div>
              <Input label="Prazo de envio do PDF pré-banca" name="prazoEnvioPreBanca" type="date" value={form.prazoEnvioPreBanca} onChange={handleChange} error={erros.prazoEnvioPreBanca} />
              <Input label="Prazo de envio da versão final" name="prazoEnvioVersaoFinal" type="date" value={form.prazoEnvioVersaoFinal} onChange={handleChange} error={erros.prazoEnvioVersaoFinal} />
              <div className="d-flex gap-2">
                <Button type="submit" carregando={salvando}>
                  {editandoId === null ? 'Cadastrar' : 'Salvar alterações'}
                </Button>
                {editandoId !== null && (
                  <Button variant="outline-secondary" onClick={limparForm}>Cancelar</Button>
                )}
              </div>
            </form>
          </Card>
        </div>

        <div className="col-lg-8">
          <Card title="Períodos cadastrados">
            {carregando ? (
              <Spinner />
            ) : (
              <Table
                columns={colunas}
                data={periodos}
                emptyMessage="Nenhum período cadastrado."
                renderActions={(p) => (
                  <>
                    <Button size="sm" variant="outline-primary" className="me-2" onClick={() => handleEditar(p)}>
                      <i className="bi bi-pencil" /> Editar
                    </Button>
                    <Button size="sm" variant="outline-danger" onClick={() => handleExcluir(p)}>
                      <i className="bi bi-trash" /> Excluir
                    </Button>
                  </>
                )}
              />
            )}
          </Card>
        </div>
      </div>

      <Modal
        show={paraExcluir !== null}
        title="Excluir período"
        onClose={() => setParaExcluir(null)}
        footer={
          <>
            <Button variant="outline-secondary" onClick={() => setParaExcluir(null)}>Cancelar</Button>
            <Button variant="danger" carregando={excluindo} onClick={confirmarExclusao}>Excluir</Button>
          </>
        }
      >
        Tem certeza que deseja excluir o período <strong>{paraExcluir?.descricao}</strong>?
      </Modal>
    </>
  );
};
