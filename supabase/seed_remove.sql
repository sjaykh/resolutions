-- Removes all demo data created by seed.sql: the demo people, the resolutions they started,
-- and every membership, check-in and clap attached to them.
-- Note: a real person who joined a demo resolution loses that membership and its check-ins.
delete from auth.users where email like 'seed-%@resolutions.invalid';
