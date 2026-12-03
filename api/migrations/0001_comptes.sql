-- Comptes, rôles et historique immuable.

CREATE TABLE utilisateurs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom text NOT NULL,
  email text NOT NULL,
  mot_de_passe_hash text NOT NULL,
  statut text NOT NULL,
  -- Vrai pour un compte créé par l'administrateur : son mot de passe temporaire doit être changé.
  mot_de_passe_a_changer boolean NOT NULL DEFAULT false,
  cree_le timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ck_utilisateurs_statut CHECK (statut IN ('EN_ATTENTE', 'ACTIF', 'DESACTIVE'))
);

-- Index sur lower(email) : Jean@x.fr et jean@x.fr sont le même compte.
CREATE UNIQUE INDEX uq_utilisateurs_email ON utilisateurs (lower(email));

CREATE TABLE utilisateur_roles (
  utilisateur_id bigint NOT NULL REFERENCES utilisateurs (id),
  role text NOT NULL,
  CONSTRAINT pk_utilisateur_roles PRIMARY KEY (utilisateur_id, role),
  CONSTRAINT ck_utilisateur_roles_role
    CHECK (role IN ('DEMANDEUR', 'ARCHIVISTE', 'RESPONSABLE', 'ADMIN'))
);

CREATE TABLE historique (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- NULL quand l'action vient d'un script, par exemple la création du premier administrateur.
  acteur_id bigint REFERENCES utilisateurs (id),
  action text NOT NULL,
  objet_type text NOT NULL,
  objet_id bigint NOT NULL,
  details jsonb NOT NULL DEFAULT '{}',
  cree_le timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_historique_objet ON historique (objet_type, objet_id);

-- R10 : l'historique n'est jamais modifié ni supprimé, même par une requête écrite à la main.
CREATE FUNCTION refuser_modification_historique() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'R10 : l''historique ne se modifie pas et ne se supprime pas';
END;
$$;

CREATE TRIGGER tr_historique_ajout_seulement
  BEFORE UPDATE OR DELETE ON historique
  FOR EACH ROW EXECUTE FUNCTION refuser_modification_historique();

-- TRUNCATE ne passe pas par les déclencheurs de ligne : il lui faut le sien.
CREATE TRIGGER tr_historique_pas_de_vidage
  BEFORE TRUNCATE ON historique
  FOR EACH STATEMENT EXECUTE FUNCTION refuser_modification_historique();
