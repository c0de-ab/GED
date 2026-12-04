-- Chaque contrainte porte un nom choisi : le code et les messages d'erreur la reconnaissent
-- par ce nom, pas par celui que PostgreSQL invente.
ALTER TABLE utilisateurs RENAME CONSTRAINT utilisateurs_pkey TO pk_utilisateurs;
ALTER TABLE utilisateur_roles
  RENAME CONSTRAINT utilisateur_roles_utilisateur_id_fkey TO fk_utilisateur_roles_utilisateur;
ALTER TABLE historique RENAME CONSTRAINT historique_pkey TO pk_historique;
ALTER TABLE historique RENAME CONSTRAINT historique_acteur_id_fkey TO fk_historique_acteur;
ALTER TABLE sessions RENAME CONSTRAINT sessions_pkey TO pk_sessions;
