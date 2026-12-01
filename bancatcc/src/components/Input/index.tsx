import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  error?: string;
}

export const Input = ({ label, name, id, type = 'text', error, className = '', ...props }: InputProps) => {
  const inputId = id || name;

  return (
    <div className="mb-3">
      <label htmlFor={inputId} className="form-label">{label}</label>
      <input
        id={inputId}
        name={name}
        type={type}
        className={`form-control ${error ? 'is-invalid' : ''} ${className}`}
        {...props}
      />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
};
