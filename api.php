<?php
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/config.php';

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

function jsonResponse($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function getJsonBody() {
    $raw = file_get_contents('php://input');
    return json_decode($raw, true) ?: [];
}

try {
    $pdo = getDB();

    if ($action === 'register' && $method === 'POST') {
        $data = getJsonBody();
        $fullName = trim($data['full_name'] ?? '');
        $email = strtolower(trim($data['email'] ?? ''));
        $password = $data['password'] ?? '';
        $phone = trim($data['phone'] ?? '');
        $college = trim($data['college'] ?? '');
        $department = trim($data['department'] ?? '');
        $year = trim($data['year_of_study'] ?? '');
        $mealPreference = trim($data['meal_preference'] ?? '');
        $events = $data['events'] ?? [];
        $teamName = trim($data['team_name'] ?? '') ?: null;
        $teamMembers = trim($data['team_members'] ?? '') ?: null;
        $paymentRef = trim($data['payment_ref'] ?? '') ?: null;

        if (!$fullName || !$email || !$password || !$phone || !$college || !$department || !$year || !$mealPreference) {
            jsonResponse(['error' => 'All required fields must be filled.'], 400);
        }
        if (!in_array($mealPreference, ['Veg', 'Non Veg'], true)) {
            jsonResponse(['error' => 'Please select a valid lunch meal preference (Veg or Non Veg).'], 400);
        }
        if (!is_array($events) || count($events) === 0) {
            jsonResponse(['error' => 'Please select at least 1 event.'], 400);
        }
        if (count($events) > 3) {
            jsonResponse(['error' => 'Each student is permitted to participate in a maximum of THREE (3) events only.'], 400);
        }

        $stmt = $pdo->prepare('SELECT id FROM participants WHERE email = ?');
        $stmt->execute([$email]);
        if ($stmt->fetch()) {
            jsonResponse(['error' => 'An account with this email is already registered.'], 409);
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare('
            INSERT INTO participants (full_name, email, password, phone, college, department, year_of_study, meal_preference, events, team_name, team_members, payment_ref)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $fullName, $email, $hash, $phone, $college, $department, $year, $mealPreference,
            json_encode(array_values($events)), $teamName, $teamMembers, $paymentRef
        ]);

        $newId = (int)$pdo->lastInsertId();
        $passId = 'NEXUS-' . (1000 + $newId);
        $pdo->prepare('UPDATE participants SET pass_id = ? WHERE id = ?')->execute([$passId, $newId]);

        jsonResponse([
            'message' => 'Registration successful!',
            'pass_id' => $passId,
            'payment_url' => PAYMENT_URL
        ], 201);
    }

    if ($action === 'login' && $method === 'POST') {
        $data = getJsonBody();
        $email = strtolower(trim($data['email'] ?? ''));
        $password = $data['password'] ?? '';

        if (!$email || !$password) {
            jsonResponse(['error' => 'Email and password are required.'], 400);
        }

        $stmt = $pdo->prepare('SELECT * FROM participants WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password'])) {
            jsonResponse(['error' => 'Invalid email or password.'], 401);
        }

        $_SESSION['user_id'] = $user['id'];
        jsonResponse([
            'message' => 'Login successful',
            'user' => [
                'id' => $user['id'],
                'pass_id' => $user['pass_id'],
                'full_name' => $user['full_name'],
                'email' => $user['email'],
                'status' => $user['status']
            ]
        ]);
    }

    if ($action === 'me' && $method === 'GET') {
        if (empty($_SESSION['user_id'])) {
            jsonResponse(['error' => 'Unauthorized'], 401);
        }
        $stmt = $pdo->prepare('SELECT id, pass_id, full_name, email, phone, college, department, year_of_study, meal_preference, events, team_name, team_members, payment_ref, status, admin_notes, created_at FROM participants WHERE id = ?');
        $stmt->execute([$_SESSION['user_id']]);
        $user = $stmt->fetch();
        if (!$user) {
            jsonResponse(['error' => 'Participant not found'], 404);
        }
        $user['events'] = json_decode($user['events'] ?: '[]', true);
        jsonResponse($user);
    }

    if ($action === 'logout') {
        unset($_SESSION['user_id']);
        jsonResponse(['message' => 'Logged out']);
    }

    if ($action === 'admin_login' && $method === 'POST') {
        $data = getJsonBody();
        $username = $data['username'] ?? '';
        $password = $data['password'] ?? '';
        if ($username === ADMIN_USER && $password === ADMIN_PASS) {
            $_SESSION['is_admin'] = true;
            jsonResponse(['message' => 'Admin login successful']);
        }
        jsonResponse(['error' => 'Invalid admin credentials.'], 401);
    }

    if ($action === 'admin_logout') {
        unset($_SESSION['is_admin']);
        jsonResponse(['message' => 'Admin logged out']);
    }

    if ($action === 'admin_participants' && $method === 'GET') {
        if (empty($_SESSION['is_admin'])) {
            jsonResponse(['error' => 'Unauthorized'], 401);
        }
        $rows = $pdo->query('SELECT id, pass_id, full_name, email, phone, college, department, year_of_study, meal_preference, events, team_name, team_members, payment_ref, status, admin_notes, created_at FROM participants ORDER BY created_at DESC')->fetchAll();
        foreach ($rows as &$r) {
            $r['events'] = json_decode($r['events'] ?: '[]', true);
        }
        jsonResponse($rows);
    }

    if ($action === 'admin_status' && $method === 'POST') {
        if (empty($_SESSION['is_admin'])) {
            jsonResponse(['error' => 'Unauthorized'], 401);
        }
        $data = getJsonBody();
        $id = (int)($data['id'] ?? 0);
        $status = $data['status'] ?? '';
        $notes = $data['admin_notes'] ?? null;

        if (!in_array($status, ['pending', 'approved', 'rejected'], true)) {
            jsonResponse(['error' => 'Invalid status'], 400);
        }
        $stmt = $pdo->prepare('UPDATE participants SET status = ?, admin_notes = ? WHERE id = ?');
        $stmt->execute([$status, $notes, $id]);
        jsonResponse(['message' => "Status updated to $status"]);
    }

    if ($action === 'admin_delete' && $method === 'POST') {
        if (empty($_SESSION['is_admin'])) {
            jsonResponse(['error' => 'Unauthorized'], 401);
        }
        $data = getJsonBody();
        $id = (int)($data['id'] ?? 0);
        $pdo->prepare('DELETE FROM participants WHERE id = ?')->execute([$id]);
        jsonResponse(['message' => 'Participant deleted']);
    }

    jsonResponse(['error' => 'Invalid action'], 400);
} catch (Exception $e) {
    jsonResponse(['error' => 'Server error: ' . $e->getMessage()], 500);
}
?>
