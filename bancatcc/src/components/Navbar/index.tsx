import type { PerfilUsuario } from '../../models/Usuario';
import { Button } from '../Button';

const nomesPerfil: Record<PerfilUsuario, string> = {
  ALUNO: 'Aluno',
  PROFESSOR: 'Professor',
  COORDENADOR: 'Coordenador',
};

interface NavbarProps {
  nomeUsuario: string;
  perfil: PerfilUsuario;
  periodo?: string;
  onSair: () => void;
}

export const Navbar = ({ nomeUsuario, perfil, periodo, onSair }: NavbarProps) => {
  return (
    <nav className="navbar bg-white border-bottom px-4 py-2 d-print-none">
      <span className="text-muted small">
        Período letivo{' '}
        {periodo && <span className="badge text-bg-light border">{periodo}</span>}
      </span>

      <div className="d-flex align-items-center gap-3">
        <div className="text-end lh-sm">
          <div className="fw-semibold">{nomeUsuario}</div>
          <small className="text-muted">{nomesPerfil[perfil]}</small>
        </div>
        <span className="avatar rounded-circle bg-primary text-white fw-bold">
          {nomeUsuario.charAt(0)}
        </span>
        <Button variant="outline-secondary" size="sm" onClick={onSair}>
          <i className="bi bi-box-arrow-right me-1" />
          Sair
        </Button>
      </div>
    </nav>
  );
};
