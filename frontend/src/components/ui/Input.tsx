import { forwardRef, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  wrapperClassName?: string;
}

/**
 * Reusable warm-styled text input primitive for teammate forms and future search/profile fields.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className = '', wrapperClassName = '', ...rest },
  ref
) {
  return (
    <div
      className={`flex h-9 items-center rounded-xl border border-subtle bg-surface px-3 shadow-soft transition-colors focus-within:border-coral/60 ${wrapperClassName}`.trim()}
    >
      <input
        ref={ref}
        className={`w-full bg-transparent text-[13.5px] text-primary placeholder:text-muted focus:outline-none ${className}`.trim()}
        {...rest}
      />
    </div>
  );
});
