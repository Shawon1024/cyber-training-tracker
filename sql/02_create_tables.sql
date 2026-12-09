USE cyber_training_tracker;

CREATE TABLE IF NOT EXISTS roles (
    role_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS qualifications (
    qualification_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    qualification_name VARCHAR(150) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS staff (
    staff_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    role_id INT UNSIGNED NOT NULL,
    CONSTRAINT fk_staff_role FOREIGN KEY (role_id)
        REFERENCES roles (role_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS role_requirements (
    role_id INT UNSIGNED NOT NULL,
    qualification_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (role_id, qualification_id),
    CONSTRAINT fk_requirement_role FOREIGN KEY (role_id)
        REFERENCES roles (role_id),
    CONSTRAINT fk_requirement_qualification FOREIGN KEY (qualification_id)
        REFERENCES qualifications (qualification_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS earned_credentials (
    credential_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    staff_id INT UNSIGNED NOT NULL,
    qualification_id INT UNSIGNED NOT NULL,
    issued_on DATE NOT NULL,
    expires_on DATE,
    CONSTRAINT fk_credential_staff FOREIGN KEY (staff_id)
        REFERENCES staff (staff_id),
    CONSTRAINT fk_credential_qualification FOREIGN KEY (qualification_id)
        REFERENCES qualifications (qualification_id),
    CONSTRAINT chk_credential_dates CHECK (
        expires_on IS NULL OR expires_on >= issued_on
    ),
    INDEX idx_credential_history (staff_id, qualification_id, issued_on)
) ENGINE=InnoDB;

SHOW TABLES;