<?php
// Operation => [per account, per network address, window in minutes].
const LIMITS = [
  'login' => [5, 20, 15],
  'email_change' => [5, 20, 15],
  'password_change' => [8, 30, 15],
  'register' => [3, 10, 60],
  'reset' => [3, 10, 15],
  'reset_code' => [15, 40, 15],
  'contact' => [3, 10, 60],
  'photo' => [40, 120, 60],
  'listing_view' => [1, 200, 60],
];

function attempt_identifier($identifier)
{
  return mb_substr(mb_strtolower(trim($identifier)), 0, 190);
}

// One short InnoDB transaction per reservation. A fixed, bounded set of mutex rows
// serializes the count and insert, including simultaneous requests using different
// sessions. No hashing, mail, file work or response handling inside the transaction.
function take_attempt($kind, $identifier, $userId = null, $ip = null, ?PDO $connection = null)
{
  [$accountLimit, $ipLimit, $minutes] = LIMITS[$kind];
  $identifier = attempt_identifier($identifier);
  $ip ??= client_ip();
  $pdo = $connection ?? db();
  $pdo->beginTransaction();
  try {
    $pdo->prepare('INSERT INTO site_settings (setting_key) VALUES (?)
      ON DUPLICATE KEY UPDATE setting_key = setting_key')->execute(['limit_' . $kind]);
    $stmt = $pdo->prepare("SELECT COUNT(*) AS hits, TIMESTAMPDIFF(SECOND, MIN(attempted_at), NOW()) AS oldest,
      TIMESTAMPDIFF(SECOND, MAX(attempted_at), NOW()) AS latest FROM login_attempts
      WHERE kind = ? AND identifier = ? AND attempted_at > NOW() - INTERVAL $minutes MINUTE");
    $stmt->execute([$kind, $identifier]);
    $account = $stmt->fetch();
    $hits = (int) $account['hits'];
    $wait = $hits >= $accountLimit ? 60 * $minutes - $account['oldest'] : 0;
    if ($kind === 'register' && $hits) $wait = max($wait, 60 - $account['latest']);
    if ($kind === 'login' && $hits >= 3) $wait = max($wait, ($hits === 3 ? 5 : 30) - $account['latest']);
    $network = $pdo->prepare("SELECT COUNT(*) FROM login_attempts
      WHERE kind = ? AND ip_address = ? AND attempted_at > NOW() - INTERVAL $minutes MINUTE");
    $network->execute([$kind, $ip]);
    if ($network->fetchColumn() >= $ipLimit) $wait = max($wait, 60 * $minutes);
    if (!$wait) {
      $pdo->prepare('INSERT INTO login_attempts (kind, identifier, user_id, ip_address) VALUES (?, ?, ?, ?)')
        ->execute([$kind, $identifier, $userId, $ip]);
    }
    $pdo->commit();
    // Expired budgets have no further use. Keep cleanup bounded on shared hosting.
    if (random_int(1, 100) === 1) {
      $pdo->exec('DELETE FROM login_attempts WHERE attempted_at < NOW() - INTERVAL 1 DAY LIMIT 500');
    }
    return $wait;
  } catch (Throwable $error) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    throw $error;
  }
}

function reserve_attempt($kind, $identifier, $userId = null, $message = 'Too many tries. Please wait %d minutes and try again.')
{
  $wait = take_attempt($kind, $identifier, $userId);
  if (!$wait) return;
  header("Retry-After: $wait");
  fail(429, $wait < 60 ? "Please wait $wait seconds before trying again." : sprintf($message, ceil($wait / 60)));
}

function clear_tries($kind, $identifier)
{
  db()->prepare('DELETE FROM login_attempts WHERE kind = ? AND identifier = ?')->execute([$kind, attempt_identifier($identifier)]);
}
