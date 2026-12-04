-- Le texte saisi, prêt pour ILIKE : sans accents, puis % _ et \ échappés pour être cherchés
-- tels quels. L'échappement vient après unaccent, qui change aussi ＼ ％ ＿ (pleine chasse) en
-- \ % _ : échappé avant, un ％ redeviendrait un joker, et un ＼ final ferait échouer la requête.
CREATE FUNCTION motif_litteral(texte text) RETURNS text
  LANGUAGE sql STABLE
  RETURN replace(replace(replace(unaccent(texte), '\', '\\'), '%', '\%'), '_', '\_');
