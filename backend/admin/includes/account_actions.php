<?php
// Deactivate (with a reason) or reactivate a boarder or landlord. Runs only on POST.
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['account_action'])) {
  $back = return_to('accounts');
  $error = verified_admin_change($pdo, function () use ($pdo) {
    $id = (int) ($_POST['id'] ?? 0);
    $reason = trim($_POST['reason'] ?? '');
    $stmt = $pdo->prepare("SELECT * FROM users WHERE user_id = ? AND role IN ('boarder', 'landlord')
      AND deleted_at IS NULL FOR UPDATE");
    $stmt->execute([$id]);
    $account = $stmt->fetch();
    if (!$account) throw new DomainException('That account can’t be changed here.');

    $name = full_name($account);
    if ($_POST['account_action'] === 'deactivate') {
      if (!$account['is_active']) throw new DomainException("$name is already deactivated.");
      if (mb_strlen($reason) < 10) throw new DomainException('Write at least a short sentence explaining why.');
      $reason = mb_substr($reason, 0, 500);
      $pdo->prepare('UPDATE users SET is_active = 0, deactivation_reason = ?, updated_by = ? WHERE user_id = ?')
        ->execute([$reason, current_admin_id(), $id]);
      $pdo->prepare('DELETE FROM remember_tokens WHERE user_id = ?')->execute([$id]);
      audit($pdo, 'user.deactivated', 'user', $id, $name, $reason);
      flash("$name was deactivated and can no longer sign in.", 'info');
    } elseif ($_POST['account_action'] === 'activate') {
      if ($account['is_active']) throw new DomainException("$name is already active.");
      $pdo->prepare('UPDATE users SET is_active = 1, deactivation_reason = NULL, updated_by = ? WHERE user_id = ?')
        ->execute([current_admin_id(), $id]);
      audit($pdo, 'user.activated', 'user', $id, $name);
      flash("$name can sign in again.");
    } else {
      throw new DomainException('Unknown action.');
    }
  });
  if ($error !== null) flash($error, 'error');
  go($back['page'], $back['params']);
}

function account_buttons($account)
{
  if (in_array($account['role'], ADMIN_ROLES, true)) return '';
  $active = (bool) $account['is_active'];
  $action = $active ? 'deactivate' : 'activate';
  $class = $active ? 'btn-outline-danger' : 'btn-outline-success';
  $caption = $active ? '<i class="fas fa-user-slash"></i> Deactivate' : '<i class="fas fa-user-check"></i> Reactivate';
  return '<button type="button" class="btn ' . $class . ' btn-sm mb-1" data-bs-toggle="modal" data-bs-target="#' . $action
    . 'Modal" data-id="' . (int) $account['user_id'] . '" data-name="' . e(full_name($account)) . '">' . $caption . '</button>';
}

function account_reason_modal()
{
  reason_modal('deactivateModal', 'Deactivate', 'They are signed out and can’t sign in until the account is reactivated.', 'deactivate', 'account_action', 'Deactivate account', [
    'Posting listings for houses they don’t own.',
    'Harassing other users.',
    'Duplicate or fake account.',
  ]);
  reason_modal('activateModal', 'Reactivate', 'They will be able to sign in again.', 'activate', 'account_action', 'Reactivate account', []);
}
