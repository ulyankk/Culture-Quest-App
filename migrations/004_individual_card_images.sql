-- Preserve card IDs and all personal collections; replace only old sheet references.
UPDATE cards SET image_url='/museum-art/cards/' || slug || '.png', image_index=0
WHERE museum_id IN (SELECT id FROM museums WHERE slug IN ('tretyakov','moscow','kremlin'))
  AND image_url IN ('/museum-art/tretyakov.png','/museum-art/moscow.png','/museum-art/kremlin.png');
