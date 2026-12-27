import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, CheckCircle2, Clock, Info, X, XCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-[10px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-[#0B5D46] text-white hover:bg-[#084937] focus-visible:outline-[#0B5D46]',
        secondary:
          'bg-white dark:bg-[#12221F] text-[#102A43] dark:text-[#F1F5F4] border border-[#D9E2DF] dark:border-[#253D38] hover:bg-[#F0F4F2] dark:hover:bg-[#182C28]',
        ghost:
          'text-[#102A43] dark:text-[#E2ECE9] hover:bg-[#E6F2EE] dark:hover:bg-[#182C28]',
        amber: 'bg-[#B45309] text-white hover:bg-[#92400E]',
        danger: 'bg-[#DC4545] text-white hover:bg-[#B91C1C]',
        link: 'text-[#0B5D46] dark:text-[#34D399] underline-offset-4 hover:underline p-0 h-auto',
      },
      size: {
        sm: 'h-9 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-11 px-5 text-sm',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = 'Button';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full h-10 rounded-[10px] border border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#0F1D1A] px-3 text-sm text-[#102A43] dark:text-[#F1F5F4] placeholder:text-[#6B7E8A] dark:placeholder:text-[#7D948E] focus:border-[#0B5D46] dark:focus:border-[#34D399] transition-colors',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full min-h-[88px] rounded-[10px] border border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#0F1D1A] px-3 py-2.5 text-sm text-[#102A43] dark:text-[#F1F5F4] placeholder:text-[#6B7E8A] dark:placeholder:text-[#7D948E] focus:border-[#0B5D46] dark:focus:border-[#34D399] transition-colors',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'w-full h-10 rounded-[10px] border border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#0F1D1A] px-3 text-sm text-[#102A43] dark:text-[#F1F5F4] focus:border-[#0B5D46] dark:focus:border-[#34D399]',
        className
      )}
      {...props}
    />
  )
);
Select.displayName = 'Select';

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('block text-sm font-medium text-[#102A43] dark:text-[#E6EFEA] mb-1.5', className)}
      {...props}
    />
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[14px] border border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#12221F] text-[#102A43] dark:text-[#F1F5F4]',
        className
      )}
      {...props}
    />
  );
}

export function StatusText({
  tone,
  label,
  className,
}: {
  tone: 'success' | 'warning' | 'error' | 'info' | 'muted';
  label: string;
  className?: string;
}) {
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertCircle
        : tone === 'error'
          ? XCircle
          : tone === 'info'
            ? Clock
            : Info;
  const color =
    tone === 'success'
      ? 'text-[#066F4D] dark:text-[#5EEAD4]'
      : tone === 'warning'
        ? 'text-[#8A4B00] dark:text-[#FCD34D]'
        : tone === 'error'
          ? 'text-[#A61D1D] dark:text-[#FCA5A5]'
          : tone === 'info'
            ? 'text-[#0B5D46] dark:text-[#6EE7B7]'
            : 'text-[#4B5D6B] dark:text-[#B0C2BE]';

  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-semibold', color, className)}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-[10px] bg-[#E3EAE7] dark:bg-[#1F342F]', className)}
      aria-hidden="true"
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-dashed border-[#C7D4D0] dark:border-[#2C4741] bg-[#F7F9F8] dark:bg-[#0F1D1A] p-8 text-center">
      <h3 className="text-base font-semibold text-[#102A43] dark:text-[#F1F5F4]">{title}</h3>
      <p className="mt-1.5 text-sm text-[#4B5D6B] dark:text-[#B0C2BE] max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-[14px] border border-[#F2C3C3] dark:border-[#5C2626] bg-[#FDECEC] dark:bg-[#311515] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
    >
      <div className="flex items-start gap-3">
        <XCircle className="w-5 h-5 text-[#A61D1D] dark:text-[#FCA5A5] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-sm text-[#7A1717] dark:text-[#FECACA]">{message}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-3xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vs-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'w-full my-auto max-h-[92vh] flex flex-col rounded-[14px] border border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#12221F] text-[#102A43] dark:text-[#F1F5F4] shadow-xl overflow-hidden',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#D9E2DF] dark:border-[#253D38]">
          <div>
            <h2 id="vs-dialog-title" className="text-lg font-bold tracking-tight">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-[10px] text-[#4B5D6B] hover:bg-[#F0F4F2] dark:text-[#B0C2BE] dark:hover:bg-[#182C28] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5 flex-1">{children}</div>
      </div>
    </div>
  );
}

export function statusToTone(status: string): 'success' | 'warning' | 'error' | 'info' | 'muted' {
  if (['verified', 'approved', 'awarded', 'paid', 'resolved', 'published', 'met'].includes(status)) return 'success';
  if (['correction_required', 'institution_pending', 'pending', 'waitlisted', 'override_pending', 'flagged', 'pending_evidence', 'in_review'].includes(status)) return 'warning';
  if (['rejected', 'failed', 'unmet'].includes(status)) return 'error';
  if (['submitted', 'under_verification', 'resubmitted', 'screening_ready', 'scheduled', 'open'].includes(status)) return 'info';
  return 'muted';
}
