-- Pas de changement de mot de passe pour l'instant : la colonne ne serait jamais lue.
ALTER TABLE utilisateurs DROP COLUMN mot_de_passe_a_changer;
