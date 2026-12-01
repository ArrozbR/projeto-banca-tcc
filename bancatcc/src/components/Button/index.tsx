import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant =
  | 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark' | 'link'
  | 'outline-primary' | 'outline-secondary' | 'outline-success' | 'outline-danger' | 'outline-warning';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: Variant;
  size?: 'sm' | 'lg';
  carregando?: boolean;
}

export const Button = ({
  children,
  variant = 'primary',
  size,
  type = 'button',
  carregando = false,
  disabled,
  className = '',
  ...props
}: ButtonProps) => {
  let classe = `btn btn-${variant}`;
  if (size) classe += ` btn-${size}`;
  if (className) classe += ` ${className}`;

  return (
    <button type={type} className={classe} disabled={disabled || carregando} {...props}>
      {carregando && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
      {children}
    </button>
  );
};
