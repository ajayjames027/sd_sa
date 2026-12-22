<?php
// NEXUS Symposium - Database & App Configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'freewmbl_nexus');
define('DB_USER', 'freewmbl_nexus');
define('DB_PASS', 'Freewill@26');

define('ADMIN_USER', 'admin');
define('ADMIN_PASS', 'nexus@2026');
define('PAYMENT_URL', 'https://service.sjctni.edu/Seminar/25/index.php?programcode=SS16141947');
define('APP_SECRET', 'nexus_sjc_bvoc_hmac_secret_2026');

function getDB() {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
        ]);
        // Auto-create table if not exists
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS participants (
                id INT AUTO_INCREMENT PRIMARY KEY,
                pass_id VARCHAR(50) UNIQUE,
                full_name VARCHAR(150) NOT NULL,
                email VARCHAR(150) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                phone VARCHAR(50) NOT NULL,
                college VARCHAR(255) NOT NULL,
                department VARCHAR(150) NOT NULL,
                year_of_study VARCHAR(50) NOT NULL,
                meal_preference ENUM('Veg', 'Non Veg') DEFAULT NULL,
                events TEXT NOT NULL,
                team_name VARCHAR(150) DEFAULT NULL,
                team_members TEXT DEFAULT NULL,
                payment_ref VARCHAR(100) DEFAULT NULL,
                status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
                admin_notes TEXT DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");
        // Ensure meal_preference and payment_ref columns exist on pre-existing tables
        $col = $pdo->query("SHOW COLUMNS FROM participants LIKE 'meal_preference'")->fetch();
        if (!$col) {
            $pdo->exec("ALTER TABLE participants ADD COLUMN meal_preference ENUM('Veg', 'Non Veg') DEFAULT NULL AFTER year_of_study");
        }
        $paymentCol = $pdo->query("SHOW COLUMNS FROM participants LIKE 'payment_ref'")->fetch();
        if (!$paymentCol) {
            $pdo->exec("ALTER TABLE participants ADD COLUMN payment_ref VARCHAR(100) DEFAULT NULL AFTER team_members");
        }
    }
    return $pdo;
}
?>
