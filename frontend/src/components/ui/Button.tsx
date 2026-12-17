import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'outline-light' | 'text' | 'text-light' | 'destructive';

export type ButtonSize = 'sm' | 'md' | 'lg';
export type SurfaceMode = 'dark' | 'light';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border-[#AA8950]/85 bg-[#203B2B] text-[#FAF6EC] shadow-[0_8px_20px_-10px_rgba(170,137,80,0.45),inset_0_1px_0_0_rgba(250,246,236,0.08)] hover:bg-[#294C36] hover:border-[#E5C98F] active:translate-y-px',
  secondary:
    'border-[#AA8950]/75 bg-[#F1E8D2] text-[#211F1B] shadow-[0_6px_16px_-10px_rgba(33,31,27,0.35)] hover:bg-[#FAF6EC] hover:border-[#AA8950] active:translate-y-px',
  outline:
    'border-[#AA8950]/70 bg-transparent text-[#FAF6EC] hover:border-[#E9A6B7] hover:bg-[#203B2B]/55 active:translate-y-px',
  'outline-light':
    'border-[#AA8950]/75 bg-transparent text-[#203B2B] hover:border-[#203B2B] hover:bg-[#E5D7B9]/55 active:translate-y-px',
  text: 'border-transparent bg-transparent text-[#E5C98F] underline-offset-4 hover:text-[#F4C8D2] hover:underline active:translate-y-px',
  'text-light':
    'border-transparent bg-transparent text-[#203B2B] underline-offset-4 hover:text-[#A94C36] hover:underline active:translate-y-px',
  destructive:
    'border-[#A94C36] bg-[#A94C36] text-[#FAF6EC] shadow-[0_6px_16px_-8px_rgba(169,76,54,0.5)] hover:bg-[#bf5a42] hover:border-[#bf5a42] active:translate-y-px',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-6 text-sm gap-2.5',
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-11 w-11',
};

function resolveVariantKey(variant: ButtonVariant, surface: SurfaceMode): ButtonVariant {
  if (surface === 'light') {
    if (variant === 'outline') return 'outline-light';
    if (variant === 'text') return 'text-light';
  }
  return variant;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  surface?: SurfaceMode;
  loading?: boolean;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  surface = 'dark',
  type = 'button',
  loading = false,
  disabled = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = '',
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const resolved = resolveVariantKey(variant, surface);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-md border font-semibold tracking-wide transition duration-150 focus-visible:ring-2 focus-visible:ring-[#E9A6B7] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45',
        VARIANT_CLASSES[resolved],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        LeftIcon && <LeftIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{children}</span>
      {!loading && RightIcon && <RightIcon className="h-4 w-4 shrink-0" aria-hidden="true" />}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  surface?: SurfaceMode;
  loading?: boolean;
}

export function IconButton({
  icon: Icon,
  label,
  variant = 'outline',
  size = 'md',
  surface = 'dark',
  type = 'button',
  loading = false,
  disabled = false,
  className = '',
  ...rest
}: IconButtonProps) {
  const isDisabled = disabled || loading;
  const resolved = resolveVariantKey(variant, surface);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-label={label}
      title={label}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-md border transition duration-150 focus-visible:ring-2 focus-visible:ring-[#E9A6B7] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45',
        VARIANT_CLASSES[resolved],
        ICON_SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Icon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
