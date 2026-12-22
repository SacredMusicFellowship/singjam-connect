-- Bounds how long a single query can run as the anon/render-facing role, so a
-- burst of slow cold-cache page renders can't hold connections long enough to
-- starve sign-in and other traffic (ENG-266).
alter role authenticator set statement_timeout = '8s';
