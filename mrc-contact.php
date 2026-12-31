<?php
declare(strict_types=1);

// Native MRC Salon contact transport. No external service or client secrets.
// The private state file contains only a random salt, expiring HMACs and times.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");

function reply(int $status, string $code, bool $success = false): void {
    http_response_code($status);
    echo json_encode(['success' => $success, 'code' => $code], JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    reply(405, 'method');
}

if (strtolower($_SERVER['HTTP_HOST'] ?? '') !== 'mrcsalon.ca' ||
    ($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://mrcsalon.ca' ||
    (isset($_SERVER['HTTP_SEC_FETCH_SITE']) && $_SERVER['HTTP_SEC_FETCH_SITE'] !== 'same-origin')) {
    reply(403, 'origin');
}

if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0])) !== 'application/json') {
    reply(415, 'content_type');
}

$maxBytes = 16384;
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $maxBytes) reply(413, 'too_large');
$raw = file_get_contents('php://input', false, null, 0, $maxBytes + 1);
if ($raw === false || strlen($raw) > $maxBytes) reply(413, 'too_large');
$data = json_decode($raw, true, 8);
if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) reply(400, 'invalid');
$limits = ['name'=>480, 'phone'=>40, 'email'=>254, 'service'=>100, 'personne'=>100, 'message'=>16000, '_honey'=>100];
foreach ($data as $key=>$value) {
    if (!isset($limits[$key]) || !is_string($value) || strlen($value) > $limits[$key] || preg_match('//u', $value) !== 1) reply(400, 'invalid');
}
foreach (['name','phone','email','service','message'] as $key) {
    if (trim($data[$key] ?? '') === '') reply(400, 'invalid');
}
if (trim($data['_honey'] ?? '') !== '') reply(400, 'invalid');
$name = trim($data['name']);
$phone = trim($data['phone']);
$email = trim($data['email']);
$service = trim($data['service']);
$person = trim($data['personne'] ?? '');
$message = trim(str_replace(["\r\n","\r"], "\n", $data['message']));
foreach ([$name, $phone, $email, $service, $person] as $field) {
    if (preg_match('/[\x00-\x1F\x7F]/', $field)) reply(400, 'invalid');
}
if (preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $message)) reply(400, 'invalid');
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $email)) reply(400, 'invalid');
if (!preg_match('/^[0-9+().\s\-xX#]{7,40}$/D', $phone) || strlen(preg_replace('/\D/','',$phone)) < 7) reply(400, 'invalid');
$serviceOptions = ['Coupe homme','Coupe femme','Coupe enfant','Coupe + mise en plis','Coloration / mèches','Autre service / question'];
$people = ['', 'Jennifer', 'Concetta', 'Lola', 'Émilie', 'Maryse'];
if (!in_array($service, $serviceOptions, true) || !in_array($person, $people, true)) reply(400, 'invalid');
if ($person === 'Jennifer' && in_array($service, ['Coupe femme','Coupe + mise en plis','Coloration / mèches'], true)) reply(400, 'invalid');

// State lives outside the web root, not in a public directory or repository.
// Use the actual peer address, never client-supplied forwarding headers.
$privateDir = dirname(__DIR__) . '/.mrc-contact-state';
if (!is_dir($privateDir) && !@mkdir($privateDir, 0700, true) && !is_dir($privateDir)) reply(503, 'unavailable');
if (is_link($privateDir) || !is_dir($privateDir)) reply(503, 'unavailable');
@chmod($privateDir, 0700);
$statePath = $privateDir . '/rate.json';
if (is_link($statePath)) reply(503, 'unavailable');
$handle = @fopen($statePath, 'c+');
if (!$handle) reply(503, 'unavailable');
@chmod($statePath, 0600);
if (!flock($handle, LOCK_EX)) reply(503, 'unavailable');

try {
    rewind($handle);
    $saved = stream_get_contents($handle, 262145);
    if ($saved === false || strlen($saved) > 262144) reply(503, 'unavailable');
    if ($saved === '') {
        $state = ['key' => bin2hex(random_bytes(32)), 'attempts' => [], 'messages' => []];
    } else {
        $state = json_decode($saved, true, 8);
        if (!is_array($state) || !is_string($state['key'] ?? null) || strlen($state['key']) !== 64 ||
            !is_array($state['attempts'] ?? null) || !is_array($state['messages'] ?? null)) reply(503, 'unavailable');
    }
    $now = time();
    $state['attempts'] = array_values(array_filter($state['attempts'], static function ($a) use ($now) {
        return is_array($a) && is_int($a['t'] ?? null) && $a['t'] > $now-3600 && is_string($a['p'] ?? null);
    }));
    $state['messages'] = array_filter($state['messages'], static function ($t) use ($now) {return is_int($t) && $t > $now-1800;});
    $peer = hash_hmac('sha256', ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), $state['key']);
    $fingerprint = hash_hmac('sha256', json_encode([$name,$phone,strtolower($email),$service,$person,$message], JSON_UNESCAPED_UNICODE), $state['key']);
    if (isset($state['messages'][$fingerprint])) reply(409, 'duplicate');
    $recent = 0;
    foreach ($state['attempts'] as $a) if ($a['p'] === $peer && $a['t'] > $now-600) $recent++;
    if ($recent >= 5 || count($state['attempts']) >= 60) {
        header('Retry-After: 600');
        reply(429, 'rate_limit');
    }
    $state['attempts'][] = ['t'=>$now, 'p'=>$peer];
    // Persist a pre-send dedup reservation; a timeout can't trigger a second mail.
    $state['messages'][$fingerprint] = $now;
    $persist = static function () use ($handle, &$state): bool {
        $encoded = json_encode($state, JSON_UNESCAPED_SLASHES);
        if ($encoded === false || !rewind($handle) || !ftruncate($handle, 0)) return false;
        return fwrite($handle, $encoded) === strlen($encoded) && fflush($handle);
    };
    if (!$persist()) reply(503, 'unavailable');

    $sender = 'felipe@mrcsalon.ca'; // existing MRC-domain mailbox; never impersonate the visitor.
    $body = "Nouveau message depuis mrcsalon.ca\n\nNom : {$name}\nTéléphone : {$phone}\nCourriel : {$email}\nService : {$service}\nMembre de l’équipe : " . ($person === '' ? 'Non précisé' : $person) . "\n\nMessage :\n{$message}\n";
    $headers = [
        'From: MRC Salon <' . $sender . '>',
        'Reply-To: ' . $email,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64'
    ];
    $sent = function_exists('mail') && @mail('mrcsalon.inc@gmail.com', 'Nouveau message - MRC Salon', chunk_split(base64_encode($body)), implode("\r\n",$headers), '-f' . $sender);
    if (!$sent) {
        unset($state['messages'][$fingerprint]);
        $persist();
        error_log('MRC contact: local mail transport rejected a message.');
        reply(503, 'unavailable');
    }
    // True means accepted by the server for delivery, not confirmed in Gmail.
    reply(200, 'accepted', true);
} catch (Throwable $error) {
    error_log('MRC contact: transport or private state unavailable.');
    reply(503, 'unavailable');
} finally {
    flock($handle, LOCK_UN);
    fclose($handle);
}
