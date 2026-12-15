-- Ultimate Guitar "Official" charts (…-official-5573727) are mostly locked
-- behind UG Pro, so a song never shows one. The web chart API turns them away
-- with a reason (core chordChartUrlProblem); this catches the paths that write
-- songs directly, such as add_song and update_song from Ben's chatbots.
-- Submissions keep their old official links so reviewers can still reject them.
alter table public.songs
  add constraint songs_chord_chart_not_ug_official
  check (chord_chart_url is null or chord_chart_url !~* '-official-\d+/?([?#]|$)');
