import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ButtonVariant =
  'primary' | 'secondary' | 'outline' | 'outline-light' | 'text' | 'text-light' | 'destructive';

export type ButtonSize = 'sm' | 'md' | 'lg';
export type SurfaceMode = 'dark' | 'light';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'border-[#315C47] bg-[#315C47] text-white hover:bg-[#1B382A] hover:border-[#1B382A]',
  secondary:
    'border-[#DCE5DE] bg-[#FFFFFF] text-[#202824] hover:bg-[#EFEFEB] hover:border-[#858D87]',
  outline: 'border-[#DCE5DE] bg-[#FFFFFF] text-[#202824] hover:bg-[#EFEFEB] hover:border-[#315C47]',
  'outline-light':
    'border-[#DCE5DE] bg-[#FFFFFF] text-[#202824] hover:bg-[#EFEFEB] hover:border-[#315C47]',
  text: 'border-transparent bg-transparent text-[#315C47] hover:bg-[#DCE7DC]/60 hover:text-[#1B382A]',
  'text-light':
    'border-transparent bg-transparent text-[#315C47] hover:bg-[#DCE7DC]/60 hover:text-[#1B382A]',
  destructive: 'border-[#D96B65] bg-[#D96B65] text-white hover:bg-[#c25751] hover:border-[#c25751]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-3 py-1.5 text-xs gap-1.5',
  md: 'min-h-10 px-4 py-2 text-sm gap-2',
  lg: 'min-h-11 px-6 py-2.5 text-sm gap-2',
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
  surface = 'light',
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
        'inline-flex cursor-pointer items-center justify-center rounded-lg border font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#315C47]/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-[#E6EAE3] disabled:text-[#58605B] disabled:border-[#DCE5DE] disabled:opacity-60',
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
  surface = 'light',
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
        'inline-flex cursor-pointer items-center justify-center rounded-lg border transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#315C47]/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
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
