import type { ChangeEvent } from 'react';

interface FileInputProps {
  label: string;
  name: string;
  accept?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  ajuda?: string;
}

export function FileInput({ label, name, accept, onChange, error, ajuda }: FileInputProps) {
  return (
    <div className="mb-3">
      <label htmlFor={name} className="form-label">{label}</label>
      <input
        id={name}
        name={name}
        type="file"
        accept={accept}
        onChange={onChange}
        className={`form-control ${error ? 'is-invalid' : ''}`}
      />
      {error && <div className="invalid-feedback">{error}</div>}
      {ajuda && !error && <div className="form-text">{ajuda}</div>}
    </div>
  );
}
