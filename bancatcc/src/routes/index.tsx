import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { PerfilUsuario } from '../models/Usuario';
import { ROTA_INICIAL } from './rotas';
import { Layout } from '../pages/Layout';
import { Login } from '../pages/Login';
import { PainelAluno } from '../pages/PainelAluno';
import { CadastroTcc } from '../pages/CadastroTcc';
import { EnvioPdf } from '../pages/EnvioPdf';
import { SolicitarBanca } from '../pages/SolicitarBanca';
import { Orientandos } from '../pages/Orientandos';
import { MinhasBancas } from '../pages/MinhasBancas';
import { AvaliacaoBanca } from '../pages/AvaliacaoBanca';
import { AgendaBancas } from '../pages/AgendaBancas';
import { Salas } from '../pages/Salas';
import { Periodos } from '../pages/Periodos';
import { Professores } from '../pages/Professores';
import { AtaBanca } from '../pages/AtaBanca';

function RotaPrivada({ perfis }: { perfis?: PerfilUsuario[] }) {
  const { sessao } = useAuth();

  if (!sessao) {
    return <Navigate to="/login" replace />;
  }

  if (perfis && !perfis.includes(sessao.usuario.perfil)) {
    return <Navigate to={ROTA_INICIAL[sessao.usuario.perfil]} replace />;
  }

  return <Outlet />;
}

function RedirecionarInicio() {
  const { sessao } = useAuth();
  if (!sessao) return <Navigate to="/login" replace />;
  return <Navigate to={ROTA_INICIAL[sessao.usuario.perfil]} replace />;
}

export const AppRouters = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<RotaPrivada />}>
        <Route element={<Layout />}>
          <Route path="/bancas/:id/ata" element={<AtaBanca />} />

          <Route element={<RotaPrivada perfis={['ALUNO']} />}>
            <Route path="/aluno/inicio" element={<PainelAluno />} />
            <Route path="/aluno/tcc" element={<CadastroTcc />} />
            <Route path="/aluno/envio-pdf" element={<EnvioPdf />} />
            <Route path="/aluno/solicitar-banca" element={<SolicitarBanca />} />
          </Route>

          <Route element={<RotaPrivada perfis={['PROFESSOR']} />}>
            <Route path="/professor/orientandos" element={<Orientandos />} />
            <Route path="/professor/bancas" element={<MinhasBancas />} />
            <Route path="/professor/bancas/:id/avaliacao" element={<AvaliacaoBanca />} />
          </Route>

          <Route element={<RotaPrivada perfis={['COORDENADOR']} />}>
            <Route path="/coordenador/agenda" element={<AgendaBancas />} />
            <Route path="/coordenador/salas" element={<Salas />} />
            <Route path="/coordenador/periodos" element={<Periodos />} />
            <Route path="/coordenador/professores" element={<Professores />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<RedirecionarInicio />} />
    </Routes>
  );
};
