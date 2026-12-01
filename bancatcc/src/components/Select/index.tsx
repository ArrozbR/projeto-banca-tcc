import type { SelectHTMLAttributes } from 'react';

export interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  name: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
}

export function Select({ label, name, id, options, placeholder, error, ...props }: SelectProps) {
  const selectId = id || name;

  return (
    <div className="mb-3">
      <label htmlFor={selectId} className="form-label">{label}</label>
      <select
        id={selectId}
        name={name}
        className={`form-select ${error ? 'is-invalid' : ''}`}
        {...props}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((op) => (
          <option key={op.value} value={op.value}>
            {op.label}
          </option>
        ))}
      </select>
      {error && <div className="invalid-feedback">{error}</div>}
    </div>
  );
}
