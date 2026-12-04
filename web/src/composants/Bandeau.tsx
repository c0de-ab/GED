// Bandeau de message : une icône par ton, annoncé tout de suite aux lecteurs d'écran pour une erreur.
import { CircleAlert, CircleCheck, Clock, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert, type TonAlerte } from '@/composants/ui/alert';

const ICONES: Record<TonAlerte, typeof Info> = {
  erreur: CircleAlert,
  attente: Clock,
  info: Info,
  succes: CircleCheck,
};

export function Bandeau({ ton, children }: { ton: TonAlerte; children: ReactNode }) {
  const Icone = ICONES[ton];
  return (
    <Alert ton={ton} role={ton === 'erreur' ? 'alert' : 'status'}>
      <Icone size={20} aria-hidden="true" className="shrink-0" />
      <div>{children}</div>
    </Alert>
  );
}
