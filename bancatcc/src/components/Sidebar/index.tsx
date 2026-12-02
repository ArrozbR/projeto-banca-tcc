import { NavLink } from 'react-router-dom';
import type { PerfilUsuario } from '../../models/Usuario';

interface ItemMenu {
  to: string;
  label: string;
  icone: string;
}

const menus: Record<PerfilUsuario, ItemMenu[]> = {
  ALUNO: [
    { to: '/aluno/inicio', label: 'Início', icone: 'bi-house' },
    { to: '/aluno/tcc', label: 'Meu TCC', icone: 'bi-journal-text' },
    { to: '/aluno/envio-pdf', label: 'Envio do PDF', icone: 'bi-file-earmark-pdf' },
    { to: '/aluno/solicitar-banca', label: 'Solicitar banca', icone: 'bi-calendar-plus' },
  ],
  PROFESSOR: [
    { to: '/professor/orientandos', label: 'Orientandos', icone: 'bi-people' },
    { to: '/professor/bancas', label: 'Minhas bancas', icone: 'bi-clipboard-check' },
  ],
  COORDENADOR: [
    { to: '/coordenador/agenda', label: 'Agenda de bancas', icone: 'bi-calendar3' },
    { to: '/coordenador/salas', label: 'Salas', icone: 'bi-door-closed' },
    { to: '/coordenador/periodos', label: 'Períodos letivos', icone: 'bi-calendar-range' },
    { to: '/coordenador/professores', label: 'Professores', icone: 'bi-person-badge' },
  ],
};

interface SidebarProps {
  perfil: PerfilUsuario;
}

export const Sidebar = ({ perfil }: SidebarProps) => {
  return (
    <aside className="sidebar text-white p-3 d-print-none">
      <div className="fs-5 fw-bold mb-4 px-2">
        <i className="bi bi-mortarboard-fill me-2" />
        BancaTCC
      </div>
      <ul className="nav nav-pills flex-column gap-1">
        {menus[perfil].map((item) => (
          <li key={item.to} className="nav-item">
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                `nav-link text-white ${isActive ? 'active' : 'opacity-75'}`
              }
            >
              <i className={`bi ${item.icone} me-2`} />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </aside>
  );
};
