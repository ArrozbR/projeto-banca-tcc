import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { useAuth } from '../../contexts/AuthContext';
import { ROTA_INICIAL } from '../../routes/rotas';

interface ErrosLogin {
  email?: string;
  senha?: string;
}

export const Login = () => {
  const { sessao, entrar } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<ErrosLogin>({});
  const [erroLogin, setErroLogin] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (sessao) {
    return <Navigate to={ROTA_INICIAL[sessao.usuario.perfil]} replace />;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const novosErros: ErrosLogin = {};
    if (!email.trim()) {
      novosErros.email = 'Informe o e-mail.';
    } else if (!email.includes('@')) {
      novosErros.email = 'E-mail inválido.';
    }

    if (!senha) {
      novosErros.senha = 'Informe a senha.';
    }

    setErros(novosErros);
    if (novosErros.email || novosErros.senha) return;

    setEnviando(true);
    setErroLogin('');
    try {
      const novaSessao = await entrar(email.trim(), senha);
      if (!novaSessao) {
        setErroLogin('E-mail ou senha inválidos.');
        return;
      }
      navigate(ROTA_INICIAL[novaSessao.usuario.perfil], { replace: true });
    } catch (err) {
      console.error(err);
      setErroLogin('Não foi possível conectar na API. Confere se o JSON Server está rodando (npm run api).');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="container-fluid">
      <div className="row min-vh-100">
        <div className="col-lg-6 d-none d-lg-flex flex-column justify-content-center login-marca text-white p-5">
          <h1 className="fw-bold">
            <i className="bi bi-mortarboard-fill me-2" />
            BancaTCC
          </h1>
          <p className="fs-5 opacity-75">
            Agende sua banca de TCC, envie o PDF e acompanhe a avaliação em um só lugar.
          </p>
          <ul className="list-unstyled opacity-75">
            <li><i className="bi bi-check2-circle me-2" />Envio versionado do PDF</li>
            <li><i className="bi bi-check2-circle me-2" />Agendamento com checagem de conflitos</li>
            <li><i className="bi bi-check2-circle me-2" />Avaliação e ata digitais</li>
          </ul>
        </div>

        <div className="col-lg-6 d-flex align-items-center justify-content-center bg-light p-4">
          <div className="card shadow-sm border-0 w-100" style={{ maxWidth: 400 }}>
            <div className="card-body p-4">
              <h3 className="fw-bold mb-0">Entrar</h3>
              <p className="text-muted small mb-4">Use seu e-mail institucional</p>

              {erroLogin && <Alert variant="danger">{erroLogin}</Alert>}

              <form onSubmit={handleSubmit} noValidate>
                <Input
                  label="E-mail"
                  name="email"
                  type="email"
                  placeholder="nome@univ.edu.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={erros.email}
                />
                <Input
                  label="Senha"
                  name="senha"
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  error={erros.senha}
                />
                <Button type="submit" className="w-100" carregando={enviando}>
                  Entrar
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
