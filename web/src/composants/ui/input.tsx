// Zone de saisie du système de design (shadcn/ui, habillé au thème).
import type { ComponentProps } from 'react';
import { cn } from '@/composants/ui/classes';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        'min-h-[44px] w-full rounded-md border border-outline bg-surface px-md py-sm text-body-lg text-on-surface placeholder:text-on-surface-variant lg:min-h-[40px]',
        'focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none',
        'aria-invalid:border-error',
        className,
      )}
      {...props}
    />
  );
}
