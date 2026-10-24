-- Runs once when the data directory is first created.
-- Development uses POSTGRES_DB=hr_events; integration tests need a separate database
-- so a test run can never touch development data.
CREATE DATABASE hr_events_test;
