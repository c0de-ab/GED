// Ce que l'historique peut enregistrer : chaque action, et le type d'objet qu'elle touche.

export type ActionHistorique =
  | 'CREER_COMPTE'
  | 'INSCRIRE'
  | 'CHANGER_MOT_DE_PASSE'
  | 'ACTIVER_COMPTE'
  | 'CHANGER_ROLES'
  | 'DESACTIVER_COMPTE'
  | 'REINITIALISER_MOT_DE_PASSE'
  | 'CREER_RACK'
  | 'CREER_BOITE'
  | 'DEPLACER_BOITE'
  | 'CREER_DOCUMENT';

export type TypeObjet = 'UTILISATEUR' | 'RACK' | 'BOITE' | 'DOCUMENT';
