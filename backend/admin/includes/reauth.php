<?php
function current_password_field(string $id): void
{
  ?>
  <div class="mt-3">
    <label for="<?= e($id) ?>">Your current password <span class="text-danger">*</span></label>
    <input type="password" class="form-control form-control-sm" id="<?= e($id) ?>" name="current_password" autocomplete="current-password" required>
  </div>
  <?php
}

// The actor's row is locked before counting attempts or verifying the password.
// Every browser and every sensitive operation shares this account's limit.
function admin_password_error(PDO $pdo, array $actor): ?string
{
  $password = $_POST['current_password'] ?? '';
  if (!is_string($password) || $password === '') return 'Enter your current password.';
  $id = $actor['user_id'];
  $attempts = $pdo->prepare("SELECT COUNT(*) FROM login_attempts
    WHERE kind = 'admin_reauth' AND identifier = ? AND attempted_at > NOW() - INTERVAL 15 MINUTE");
  $attempts->execute([(string) $id]);
  if ($attempts->fetchColumn() >= 5) return 'Too many wrong tries. Wait 15 minutes and try again.';
  if (!password_verify($password, $actor['password_hash'])) {
    $pdo->prepare("INSERT INTO login_attempts (kind, identifier, user_id, ip_address) VALUES ('admin_reauth', ?, ?, ?)")
      ->execute([(string) $id, $id, client_ip()]);
    return 'Your current password is incorrect.';
  }
  $pdo->prepare("DELETE FROM login_attempts WHERE kind = 'admin_reauth' AND identifier = ?")->execute([(string) $id]);
  return null;
}

// Lock super admins in the same order before modifying privileged access.
// Recheck the actor after waiting so a demoted admin cannot complete a queued change.
function verified_admin_change(PDO $pdo, callable $change, bool $manageAdmins = false): ?string
{
  if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !csrf_ok()) return 'Your session expired. Please try again.';
  $pdo->beginTransaction();
  try {
    $supers = [];
    if ($manageAdmins) {
      // The role/status index can change during a promotion or demotion. Take a
      // stable mutex first so concurrent writers never compete on that index.
      $pdo->exec("INSERT INTO site_settings (setting_key) VALUES ('admin_access_lock')
        ON DUPLICATE KEY UPDATE setting_key = setting_key");
      $supers = $pdo->query("SELECT user_id FROM users WHERE role = 'super_admin' AND is_active = 1
        AND deleted_at IS NULL ORDER BY user_id FOR UPDATE")->fetchAll(PDO::FETCH_COLUMN);
    }
    // Establish our read snapshot only after locking the actor. Locking an
    // absent token in the join would also lock unrelated token insertions.
    $pdo->prepare('SELECT user_id FROM users WHERE user_id = ? FOR UPDATE')->execute([current_admin_id()]);
    $actor = admin_account($pdo);
    if (!admin_session_matches($actor) || ($manageAdmins && $actor['role'] !== 'super_admin')) {
      $pdo->rollBack();
      ob_clean(); // Discard any navigation rendered before this request waited for the lock.
      end_admin_session();
      header('Location: index.php');
      exit;
    }
    $error = admin_password_error($pdo, $actor);
    if ($error !== null) {
      $pdo->commit(); // Keep failed attempts.
      return $error;
    }
    $change($actor, $supers);
    // Capture exactly our own committed credentials, never a subsequent reset.
    $updated = admin_account($pdo);
    $pdo->commit();
    if (!hash_equals(admin_version($actor), admin_version($updated))) start_admin_session($updated);
    return null;
  } catch (Throwable $error) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    if ($error instanceof DomainException) return $error->getMessage();
    throw $error;
  }
}
