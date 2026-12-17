import { forwardRef, type ButtonHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'surface' | 'ghost' | 'app';
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-coral text-white shadow-soft hover:bg-[#F26846] disabled:opacity-45',
  surface: 'border border-subtle bg-surface text-primary shadow-soft hover:border-coral/50',
  app: 'border border-subtle bg-app text-secondary hover:text-primary',
  ghost: 'text-secondary hover-surface',
};

/**
 * Reusable tactile button primitive with Hearth's spring-shrink press interaction.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, className = '', type = 'button', children, ...rest },
  ref
) {
  const variantClass = variant ? VARIANT_CLASSES[variant] : '';
  return (
    <button
      ref={ref}
      type={type}
      className={`btn-tactile ${variantClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
});
