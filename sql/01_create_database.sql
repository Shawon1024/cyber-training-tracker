-- Phase 1: create the tracker database and confirm the connection.

CREATE DATABASE IF NOT EXISTS cyber_training_tracker
    CHARACTER SET utf8mb4;

USE cyber_training_tracker;

SELECT
    DATABASE() AS active_database,
    VERSION() AS mysql_version,
    CURRENT_DATE() AS report_date;
