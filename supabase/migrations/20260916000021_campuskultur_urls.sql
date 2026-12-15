-- UZH moved the events department's website from del.uzh.ch to
-- campuskultur.uzh.ch. The old host now redirects to www.del.uzh.ch, which
-- no longer resolves, so every embedded 360° tour showed an error.
-- Paths are unchanged; only the host is rewritten (and one stray "//").

update rooms
set visual_3d_urls = array(
  select regexp_replace(
           regexp_replace(u, '^https?://(www\.)?del\.uzh\.ch/', 'https://campuskultur.uzh.ch/'),
           '/static/rooms//+', '/static/rooms/')
  from unnest(visual_3d_urls) as u
)
where exists (select 1 from unnest(visual_3d_urls) as u where u ~ 'del\.uzh\.ch|/static/rooms//');

update rooms
set source_url = regexp_replace(source_url, '^https?://(www\.)?del\.uzh\.ch/', 'https://www.campuskultur.uzh.ch/')
where source_url ~ '^https?://(www\.)?del\.uzh\.ch/';
