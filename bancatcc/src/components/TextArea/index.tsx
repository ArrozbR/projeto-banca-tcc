import type { TextareaHTMLAttributes } from 'react';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  name: string;
  error?: string;
}

export const TextArea = ({ label, name, id, rows = 3, error, ...props }: TextAreaProps) => {
  const areaId = id || name;

  return (
    <div className="mb-3">
      <label htmlFor={areaId} className="form-label">{label}</label>
      <textarea
        id={areaId}
        name={name}
        rows={rows}
        className={`form-control ${error ? 'is-invalid' : ''}`}
        {...props}
      />
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
};
