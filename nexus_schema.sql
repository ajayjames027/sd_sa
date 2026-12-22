-- NEXUS Symposium MySQL Schema for phpMyAdmin
-- Database: freewmbl_nexus

CREATE TABLE IF NOT EXISTS `participants` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `pass_id` VARCHAR(50) DEFAULT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50) NOT NULL,
  `college` VARCHAR(255) NOT NULL,
  `department` VARCHAR(150) NOT NULL,
  `year_of_study` VARCHAR(50) NOT NULL,
  `meal_preference` ENUM('Veg', 'Non Veg') DEFAULT NULL,
  `events` TEXT NOT NULL,
  `team_name` VARCHAR(150) DEFAULT NULL,
  `team_members` TEXT DEFAULT NULL,
  `payment_ref` VARCHAR(100) DEFAULT NULL,
  `status` ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  `admin_notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_pass_id` (`pass_id`),
  UNIQUE KEY `unique_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
