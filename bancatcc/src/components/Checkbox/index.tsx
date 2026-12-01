import type { ChangeEvent } from 'react';

interface CheckboxProps {
  label: string;
  name: string;
  checked: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
}

export const Checkbox = ({ label, name, checked, onChange, disabled }: CheckboxProps) => {
  return (
    <div className="form-check mb-3">
      <input
        id={name}
        name={name}
        type="checkbox"
        className="form-check-input"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <label htmlFor={name} className="form-check-label">
        {label}
      </label>
    </div>
  );
};
