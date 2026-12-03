// Bandeau de message : erreur, attente, information ou réussite, chacun avec sa couleur et son icône.
import { CircleAlert, CircleCheck, Clock, Info } from 'lucide-react';
import type { ReactNode } from 'react';

export type TonBandeau = 'erreur' | 'attente' | 'info' | 'succes';

const STYLES: Record<TonBandeau, { classes: string; Icone: typeof Info }> = {
  erreur: {
    classes: 'border-error/30 bg-error-container text-on-error-container',
    Icone: CircleAlert,
  },
  attente: {
    classes: 'border-warning/30 bg-warning-container text-on-warning-container',
    Icone: Clock,
  },
  info: { classes: 'border-outline bg-surface-subtle text-on-surface', Icone: Info },
  succes: {
    classes: 'border-success/30 bg-success-container text-on-success-container',
    Icone: CircleCheck,
  },
};

export function Bandeau({ ton, children }: { ton: TonBandeau; children: ReactNode }) {
  const { classes, Icone } = STYLES[ton];
  return (
    // Une erreur est annoncée tout de suite par les lecteurs d'écran ; le reste, poliment.
    <div
      role={ton === 'erreur' ? 'alert' : 'status'}
      className={`flex items-start gap-sm rounded-md border px-md py-sm ${classes}`}
    >
      <Icone size={20} aria-hidden="true" className="shrink-0" />
      <div className="text-body-md">{children}</div>
    </div>
  );
}
