interface SpinnerProps {
  texto?: string;
}

export function Spinner({ texto = 'Carregando...' }: SpinnerProps) {
  return (
    <div className="d-flex justify-content-center align-items-center gap-2 py-5 text-muted">
      <div className="spinner-border text-primary" role="status" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}
