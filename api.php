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

function base64UrlEncode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode($data) {
    return base64_decode(strtr($data, '-_', '+/') . str_repeat('=', (4 - strlen($data) % 4) % 4));
}

function createAuthToken(array $payload) {
    $encoded = base64UrlEncode(json_encode($payload));
    $sig = base64UrlEncode(hash_hmac('sha256', $encoded, APP_SECRET, true));
    return $encoded . '.' . $sig;
}

function verifyAuthToken($token) {
    if (!$token || strpos($token, '.') === false) return null;
    [$encoded, $sig] = explode('.', $token, 2);
    $expected = base64UrlEncode(hash_hmac('sha256', $encoded, APP_SECRET, true));
    if (!hash_equals($expected, $sig)) return null;
    $payload = json_decode(base64UrlDecode($encoded), true);
    if (!is_array($payload) || empty($payload['exp']) || $payload['exp'] < time()) return null;
    return $payload;
}

function getRequestToken($cookieName) {
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$auth && function_exists('getallheaders')) {
        $headers = getallheaders();
        $auth = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }
    if (preg_match('/^Bearer\s+(.+)$/i', $auth, $m)) {
        return trim($m[1]);
    }
    return $_COOKIE[$cookieName] ?? null;
}

function getAuthenticatedUserId() {
    if (!empty($_SESSION['user_id'])) {
        return (int)$_SESSION['user_id'];
    }
    $payload = verifyAuthToken(getRequestToken('nexus_token'));
    if ($payload && ($payload['role'] ?? '') === 'participant' && !empty($payload['user_id'])) {
        return (int)$payload['user_id'];
    }
    return null;
}

function isAuthenticatedAdmin() {
    if (!empty($_SESSION['is_admin'])) {
        return true;
    }
    $payload = verifyAuthToken(getRequestToken('nexus_admin_token'));
    return $payload && ($payload['role'] ?? '') === 'admin';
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
        $token = createAuthToken([
            'role' => 'participant',
            'user_id' => (int)$user['id'],
            'exp' => time() + 86400
        ]);
        setcookie('nexus_token', $token, [
            'expires' => time() + 86400,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax'
        ]);
        jsonResponse([
            'message' => 'Login successful',
            'token' => $token,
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
        $userId = getAuthenticatedUserId();
        if (!$userId) {
            jsonResponse(['error' => 'Unauthorized'], 401);
        }
        $stmt = $pdo->prepare('SELECT id, pass_id, full_name, email, phone, college, department, year_of_study, meal_preference, events, team_name, team_members, payment_ref, status, admin_notes, created_at FROM participants WHERE id = ?');
        $stmt->execute([$userId]);
        $user = $stmt->fetch();
        if (!$user) {
            jsonResponse(['error' => 'Participant not found'], 404);
        }
        $user['events'] = json_decode($user['events'] ?: '[]', true);
        jsonResponse($user);
    }

    if ($action === 'logout') {
        unset($_SESSION['user_id']);
        setcookie('nexus_token', '', ['expires' => time() - 3600, 'path' => '/']);
        jsonResponse(['message' => 'Logged out']);
    }

    if ($action === 'admin_login' && $method === 'POST') {
        $data = getJsonBody();
        $username = $data['username'] ?? '';
        $password = $data['password'] ?? '';
        if ($username === ADMIN_USER && $password === ADMIN_PASS) {
            $_SESSION['is_admin'] = true;
            $token = createAuthToken([
                'role' => 'admin',
                'exp' => time() + 43200
            ]);
            setcookie('nexus_admin_token', $token, [
                'expires' => time() + 43200,
                'path' => '/',
                'httponly' => true,
                'samesite' => 'Lax'
            ]);
            jsonResponse(['message' => 'Admin login successful', 'token' => $token]);
        }
        jsonResponse(['error' => 'Invalid admin credentials.'], 401);
    }

    if ($action === 'admin_logout') {
        unset($_SESSION['is_admin']);
        setcookie('nexus_admin_token', '', ['expires' => time() - 3600, 'path' => '/']);
        jsonResponse(['message' => 'Admin logged out']);
    }

    if ($action === 'admin_participants' && $method === 'GET') {
        if (!isAuthenticatedAdmin()) {
            jsonResponse(['error' => 'Unauthorized'], 401);
        }
        $rows = $pdo->query('SELECT id, pass_id, full_name, email, phone, college, department, year_of_study, meal_preference, events, team_name, team_members, payment_ref, status, admin_notes, created_at FROM participants ORDER BY created_at DESC')->fetchAll();
        foreach ($rows as &$r) {
            $r['events'] = json_decode($r['events'] ?: '[]', true);
        }
        jsonResponse($rows);
    }

    if ($action === 'admin_status' && $method === 'POST') {
        if (!isAuthenticatedAdmin()) {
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
        if (!isAuthenticatedAdmin()) {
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
