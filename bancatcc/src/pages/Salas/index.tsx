import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Alert } from '../../components/Alert';
import type { Mensagem } from '../../components/Alert';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Checkbox } from '../../components/Checkbox';
import { Input } from '../../components/Input';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { Table } from '../../components/Table';
import type { Column } from '../../components/Table';
import type { Banca } from '../../models/Banca';
import type { NovaSala, Sala } from '../../models/Sala';
import { MSG_ERRO_API } from '../../services/api';
import { bancaService } from '../../services/bancaService';
import { salaService } from '../../services/salaService';

interface FormSala {
  nome: string;
  bloco: string;
  capacidade: string;
  possuiProjetor: boolean;
}

interface ErrosSala {
  nome?: string;
  bloco?: string;
  capacidade?: string;
}

const formInicial: FormSala = {
  nome: '',
  bloco: '',
  capacidade: '',
  possuiProjetor: false,
};

export function Salas() {
  const [salas, setSalas] = useState<Sala[]>([]);
  const [bancas, setBancas] = useState<Banca[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');

  const [form, setForm] = useState<FormSala>(formInicial);
  const [erros, setErros] = useState<ErrosSala>({});
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Sala | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  async function carregarDados() {
    try {
      const [listaSalas, listaBancas] = await Promise.all([
        salaService.listar(),
        bancaService.listar(),
      ]);
      setSalas(listaSalas);
      setBancas(listaBancas);
      setErroCarga('');
    } catch (err) {
      console.error(err);
      setErroCarga(MSG_ERRO_API);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  function validar(): ErrosSala {
    const e: ErrosSala = {};
    if (!form.nome.trim()) e.nome = 'Informe o nome da sala.';
    if (!form.bloco.trim()) e.bloco = 'Informe o bloco.';
    const cap = Number(form.capacidade);
    if (!form.capacidade) {
      e.capacidade = 'Informe a capacidade.';
    } else if (!Number.isInteger(cap) || cap <= 0) {
      e.capacidade = 'A capacidade precisa ser um número inteiro maior que zero.';
    }
    return e;
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  }

  function limparForm() {
    setForm(formInicial);
    setErros({});
    setEditandoId(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    const dados: NovaSala = {
      nome: form.nome.trim(),
      bloco: form.bloco.trim(),
      capacidade: Number(form.capacidade),
      possuiProjetor: form.possuiProjetor,
    };

    setSalvando(true);
    try {
      if (editandoId === null) {
        await salaService.criar(dados);
        setMensagem({ tipo: 'success', texto: 'Sala cadastrada com sucesso.' });
      } else {
        await salaService.atualizar(editandoId, dados);
        setMensagem({ tipo: 'success', texto: 'Sala atualizada com sucesso.' });
      }
      limparForm();
      await carregarDados();
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setSalvando(false);
    }
  }

  function handleEditar(sala: Sala) {
    setEditandoId(sala.id);
    setErros({});
    setForm({
      nome: sala.nome,
      bloco: sala.bloco,
      capacidade: String(sala.capacidade),
      possuiProjetor: sala.possuiProjetor,
    });
  }

  function handleExcluir(sala: Sala) {
    const temBanca = bancas.some((b) => b.salaId === sala.id);
    if (temBanca) {
      setMensagem({ tipo: 'danger', texto: `A ${sala.nome} tem bancas marcadas e não pode ser excluída.` });
      return;
    }
    setParaExcluir(sala);
  }

  async function confirmarExclusao() {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await salaService.excluir(paraExcluir.id);
      setMensagem({ tipo: 'success', texto: 'Sala excluída com sucesso.' });
      if (editandoId === paraExcluir.id) limparForm();
      await carregarDados();
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setExcluindo(false);
      setParaExcluir(null);
    }
  }

  const colunas: Column<Sala>[] = [
    { header: 'Nome', render: (s) => s.nome },
    { header: 'Bloco', render: (s) => s.bloco },
    { header: 'Capacidade', render: (s) => `${s.capacidade} lugares` },
    {
      header: 'Projetor',
      render: (s) => (s.possuiProjetor ? <Badge variant="success">Sim</Badge> : <Badge>Não</Badge>),
    },
  ];

  return (
    <>
      <h2 className="mb-4">Salas</h2>
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>{mensagem.texto}</Alert>
      )}
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}

      <div className="row">
        <div className="col-lg-4">
          <Card title={editandoId === null ? 'Nova sala' : 'Editar sala'}>
            <form onSubmit={handleSubmit} noValidate>
              <Input label="Nome" name="nome" placeholder="Ex.: Sala 204" value={form.nome} onChange={handleChange} error={erros.nome} />
              <Input label="Bloco" name="bloco" placeholder="Ex.: C" value={form.bloco} onChange={handleChange} error={erros.bloco} />
              <Input label="Capacidade" name="capacidade" type="number" min={1} value={form.capacidade} onChange={handleChange} error={erros.capacidade} />
              <Checkbox label="Possui projetor" name="possuiProjetor" checked={form.possuiProjetor} onChange={handleChange} />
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
          <Card title="Salas cadastradas">
            {carregando ? (
              <Spinner />
            ) : (
              <Table
                columns={colunas}
                data={salas}
                emptyMessage="Nenhuma sala cadastrada."
                renderActions={(s) => (
                  <>
                    <Button size="sm" variant="outline-primary" className="me-2" onClick={() => handleEditar(s)}>
                      <i className="bi bi-pencil" /> Editar
                    </Button>
                    <Button size="sm" variant="outline-danger" onClick={() => handleExcluir(s)}>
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
        title="Excluir sala"
        onClose={() => setParaExcluir(null)}
        footer={
          <>
            <Button variant="outline-secondary" onClick={() => setParaExcluir(null)}>Cancelar</Button>
            <Button variant="danger" carregando={excluindo} onClick={confirmarExclusao}>Excluir</Button>
          </>
        }
      >
        Tem certeza que deseja excluir a <strong>{paraExcluir?.nome}</strong>?
      </Modal>
    </>
  );
}
