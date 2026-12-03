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
import { Select } from '../../components/Select';
import { Spinner } from '../../components/Spinner';
import { Table } from '../../components/Table';
import type { Column } from '../../components/Table';
import type { MembroBanca } from '../../models/MembroBanca';
import type { Professor, Titulacao } from '../../models/Professor';
import type { Tcc } from '../../models/Tcc';
import type { Usuario } from '../../models/Usuario';
import { MSG_ERRO_API } from '../../services/api';
import { membroBancaService } from '../../services/membroBancaService';
import { professorService } from '../../services/professorService';
import { tccService } from '../../services/tccService';
import { usuarioService } from '../../services/usuarioService';
import { agoraLocal } from '../../utils/formatar';

interface FormProfessor {
  nome: string;
  email: string;
  senha: string;
  siape: string;
  titulacao: Titulacao | '';
  areaAtuacao: string;
  externo: boolean;
  instituicaoOrigem: string;
}

type ErrosProfessor = Partial<Record<keyof FormProfessor, string>>;

const formInicial: FormProfessor = {
  nome: '',
  email: '',
  senha: '',
  siape: '',
  titulacao: '',
  areaAtuacao: '',
  externo: false,
  instituicaoOrigem: '',
};

const opcoesTitulacao = [
  { value: 'ESPECIALISTA', label: 'Especialista' },
  { value: 'MESTRE', label: 'Mestre' },
  { value: 'DOUTOR', label: 'Doutor' },
];

export function Professores() {
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [membros, setMembros] = useState<MembroBanca[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState('');

  const [form, setForm] = useState<FormProfessor>(formInicial);
  const [erros, setErros] = useState<ErrosProfessor>({});
  const [editando, setEditando] = useState<Professor | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Professor | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  async function carregar() {
    try {
      const [profs, users, listaTccs, listaMembros] = await Promise.all([
        professorService.listarComUsuario(),
        usuarioService.listar(),
        tccService.listar(),
        membroBancaService.listar(),
      ]);
      setProfessores(profs);
      setUsuarios(users);
      setTccs(listaTccs);
      setMembros(listaMembros);
      setErroCarga('');
    } catch (err) {
      console.error(err);
      setErroCarga(MSG_ERRO_API);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function validar(): ErrosProfessor {
    const e: ErrosProfessor = {};
    const email = form.email.trim().toLowerCase();

    if (!form.nome.trim()) e.nome = 'Informe o nome.';
    if (!email) {
      e.email = 'Informe o e-mail.';
    } else if (!email.includes('@')) {
      e.email = 'E-mail inválido.';
    } else if (usuarios.some((u) => u.email.toLowerCase() === email && u.id !== editando?.usuarioId)) {
      e.email = 'Já existe um usuário com esse e-mail.';
    }

    if (!editando && !form.senha) {
      e.senha = 'Informe uma senha para o primeiro acesso.';
    }

    if (!form.siape.trim()) {
      e.siape = 'Informe o SIAPE.';
    } else if (professores.some((p) => p.siape === form.siape.trim() && p.id !== editando?.id)) {
      e.siape = 'Já existe um professor com esse SIAPE.';
    }

    if (!form.titulacao) e.titulacao = 'Escolha a titulação.';
    if (!form.areaAtuacao.trim()) e.areaAtuacao = 'Informe a área de atuação.';
    if (form.externo && !form.instituicaoOrigem.trim()) {
      e.instituicaoOrigem = 'Informe a instituição de origem.';
    }
    return e;
  }

  function handleChange(e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    const isCheck = e.target instanceof HTMLInputElement && e.target.type === 'checkbox';
    setForm({ ...form, [name]: isCheck ? (e.target as HTMLInputElement).checked : value });
  }

  function limparForm() {
    setForm(formInicial);
    setErros({});
    setEditando(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0 || !form.titulacao) return;

    const dadosProfessor = {
      siape: form.siape.trim(),
      titulacao: form.titulacao,
      areaAtuacao: form.areaAtuacao.trim(),
      externo: form.externo,
      instituicaoOrigem: form.externo ? form.instituicaoOrigem.trim() : '',
    };

    setSalvando(true);
    try {
      if (!editando) {
        const usuario = await usuarioService.criar({
          nome: form.nome.trim(),
          email: form.email.trim().toLowerCase(),
          senha: form.senha,
          perfil: 'PROFESSOR',
          ativo: true,
          criadoEm: agoraLocal(),
        });
        await professorService.criar({ usuarioId: usuario.id, ...dadosProfessor });
        setMensagem({ tipo: 'success', texto: 'Professor cadastrado com sucesso.' });
      } else {
        const dadosUsuario: Partial<Usuario> = {
          nome: form.nome.trim(),
          email: form.email.trim().toLowerCase(),
        };
        if (form.senha) dadosUsuario.senha = form.senha;

        await usuarioService.atualizar(editando.usuarioId, dadosUsuario);
        await professorService.atualizar(editando.id, dadosProfessor);
        setMensagem({ tipo: 'success', texto: 'Professor atualizado com sucesso.' });
      }
      limparForm();
      await carregar();
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setSalvando(false);
    }
  }

  function handleEditar(professor: Professor) {
    setEditando(professor);
    setErros({});
    setForm({
      nome: professor.usuario?.nome ?? '',
      email: professor.usuario?.email ?? '',
      senha: '',
      siape: professor.siape,
      titulacao: professor.titulacao,
      areaAtuacao: professor.areaAtuacao,
      externo: professor.externo,
      instituicaoOrigem: professor.instituicaoOrigem ?? '',
    });
  }

  function handleExcluir(professor: Professor) {
    const orienta = tccs.some((t) => t.orientadorId === professor.id || t.coorientadorId === professor.id);
    const estaEmBanca = membros.some((m) => m.professorId === professor.id);
    if (orienta || estaEmBanca) {
      setMensagem({
        tipo: 'danger',
        texto: `${professor.usuario?.nome ?? 'Este professor'} orienta TCCs ou participa de bancas e não pode ser excluído.`,
      });
      return;
    }
    setParaExcluir(professor);
  }

  async function confirmarExclusao() {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await professorService.excluir(paraExcluir.id);
      await usuarioService.excluir(paraExcluir.usuarioId);
      setMensagem({ tipo: 'success', texto: 'Professor excluído com sucesso.' });
      if (editando?.id === paraExcluir.id) limparForm();
      await carregar();
    } catch (err) {
      console.error(err);
      setMensagem({ tipo: 'danger', texto: MSG_ERRO_API });
    } finally {
      setExcluindo(false);
      setParaExcluir(null);
    }
  }

  const colunas: Column<Professor>[] = [
    {
      header: 'Nome',
      render: (p) => (
        <>
          <div className="fw-semibold">{p.usuario?.nome}</div>
          <small className="text-muted">{p.usuario?.email}</small>
        </>
      ),
    },
    { header: 'SIAPE', render: (p) => p.siape },
    { header: 'Titulação', render: (p) => p.titulacao },
    { header: 'Área', render: (p) => p.areaAtuacao },
    {
      header: 'Vínculo',
      render: (p) =>
        p.externo ? (
          <Badge variant="warning">Externo - {p.instituicaoOrigem}</Badge>
        ) : (
          <Badge variant="primary">Interno</Badge>
        ),
    },
  ];

  return (
    <>
      <h2 className="mb-4">Professores</h2>
      {mensagem && (
        <Alert variant={mensagem.tipo} onClose={() => setMensagem(null)}>{mensagem.texto}</Alert>
      )}
      {erroCarga && <Alert variant="danger">{erroCarga}</Alert>}

      <div className="row">
        <div className="col-xl-4">
          <Card title={editando ? 'Editar professor' : 'Novo professor'}>
            <form onSubmit={handleSubmit} noValidate>
              <Input label="Nome" name="nome" value={form.nome} onChange={handleChange} error={erros.nome} />
              <Input label="E-mail" name="email" type="email" value={form.email} onChange={handleChange} error={erros.email} />
              <Input
                label={editando ? 'Nova senha (deixe em branco para manter)' : 'Senha'}
                name="senha"
                type="password"
                value={form.senha}
                onChange={handleChange}
                error={erros.senha}
              />
              <div className="row">
                <div className="col-sm-6">
                  <Input label="SIAPE" name="siape" value={form.siape} onChange={handleChange} error={erros.siape} />
                </div>
                <div className="col-sm-6">
                  <Select label="Titulação" name="titulacao" placeholder="Selecione..." options={opcoesTitulacao} value={form.titulacao} onChange={handleChange} error={erros.titulacao} />
                </div>
              </div>
              <Input label="Área de atuação" name="areaAtuacao" value={form.areaAtuacao} onChange={handleChange} error={erros.areaAtuacao} />
              <Checkbox label="Membro externo à instituição" name="externo" checked={form.externo} onChange={handleChange} />
              {form.externo && (
                <Input label="Instituição de origem" name="instituicaoOrigem" value={form.instituicaoOrigem} onChange={handleChange} error={erros.instituicaoOrigem} />
              )}
              <div className="d-flex gap-2">
                <Button type="submit" carregando={salvando}>
                  {editando ? 'Salvar alterações' : 'Cadastrar'}
                </Button>
                {editando && <Button variant="outline-secondary" onClick={limparForm}>Cancelar</Button>}
              </div>
            </form>
          </Card>
        </div>

        <div className="col-xl-8">
          <Card title="Professores cadastrados">
            {carregando ? (
              <Spinner />
            ) : (
              <Table
                columns={colunas}
                data={professores}
                emptyMessage="Nenhum professor cadastrado."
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
        title="Excluir professor"
        onClose={() => setParaExcluir(null)}
        footer={
          <>
            <Button variant="outline-secondary" onClick={() => setParaExcluir(null)}>Cancelar</Button>
            <Button variant="danger" carregando={excluindo} onClick={confirmarExclusao}>Excluir</Button>
          </>
        }
      >
        Tem certeza que deseja excluir <strong>{paraExcluir?.usuario?.nome}</strong>? O login dele também será removido.
      </Modal>
    </>
  );
}
