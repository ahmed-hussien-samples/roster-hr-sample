import * as Dialog from '@radix-ui/react-dialog';
import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../lib/utils.ts';

const buttonVariants = cva('inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer', {
  variants: {
    variant: {
      default: 'bg-primary text-primary-foreground hover:opacity-90',
      outline: 'border bg-card hover:bg-muted',
      ghost: 'hover:bg-muted',
      danger: 'bg-danger text-white hover:opacity-90',
    },
    size: { default: 'h-10 px-4', sm: 'h-8 px-3', icon: 'h-10 w-10' },
  },
  defaultVariants: { variant: 'default', size: 'default' },
});
export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>>(
  ({ className, variant, size, ...p }, ref) => <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...p} />);
const field = 'w-full rounded-md border bg-card px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-primary';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => <input ref={ref} className={cn(field, 'h-10', className)} {...p} />);
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => <textarea ref={ref} className={cn(field, 'py-2 min-h-20', className)} {...p} />);
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...p }, ref) => <select ref={ref} className={cn(field, 'h-10', className)} {...p} />);
export const Card = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn('rounded-lg border bg-card', className)} {...p} />;
const tones: Record<string, string> = {
  gray: 'bg-muted text-foreground', blue: 'bg-blue-600 text-white', green: 'bg-emerald-700 text-white',
  amber: 'bg-amber-500 text-black', red: 'bg-red-700 text-white',
};
export const Badge = ({ tone = 'gray', children }: { tone?: string; children: ReactNode }) =>
  <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', tones[tone] || tones.gray)}>{children}</span>;
export const Label = ({ children, className }: { children: ReactNode; className?: string }) => <label className={cn('mb-1 block text-sm font-medium', className)}>{children}</label>;

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 no-print" />
        <Dialog.Content aria-describedby={undefined} className={cn('fixed z-50 bg-card text-foreground border shadow-lg inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-xl p-4 sm:inset-auto sm:start-1/2 sm:top-1/2 sm:-translate-y-1/2 sm:rtl:translate-x-1/2 sm:ltr:-translate-x-1/2 sm:w-[min(92vw,40rem)] sm:rounded-xl sm:p-6', wide && 'sm:w-[min(94vw,52rem)]')}>
          <Dialog.Title className="mb-4 text-lg font-semibold no-print">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
