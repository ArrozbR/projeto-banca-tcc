import { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { Sidebar } from '../../components/Sidebar';
import { useAuth } from '../../contexts/AuthContext';
import { periodoService } from '../../services/periodoService';

export function Layout() {
  const { sessao, sair } = useAuth();
  const navigate = useNavigate();
  const [periodo, setPeriodo] = useState<string>();

  useEffect(() => {
    periodoService.listar()
      .then((lista) => {
        if (lista.length > 0) {
          setPeriodo(lista[lista.length - 1].descricao);
        }
      })
      .catch((err) => {
        console.error(err);
      });
  }, []);

  if (!sessao) return null;

  function handleSair() {
    sair();
    navigate('/login');
  }

  return (
    <div className="d-md-flex min-vh-100 bg-light">
      <Sidebar perfil={sessao.usuario.perfil} />
      <div className="flex-grow-1 d-flex flex-column">
        <Navbar
          nomeUsuario={sessao.usuario.nome}
          perfil={sessao.usuario.perfil}
          periodo={periodo}
          onSair={handleSair}
        />
        <main className="container-fluid p-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
