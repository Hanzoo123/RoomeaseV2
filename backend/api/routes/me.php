<?php
// The signed-in person's own profile, photo and password.

const AVATAR_SIZE = 256;

// Request a one-time email change in this authenticated session. The current
// recovery address stays active until the new mailbox has been verified.
function route_request_email_change()
{
  $user = require_user();
  $email = input('email');
  if (!valid_email($email) || production_demo_account(['email' => $email])
      || strcasecmp($email, $user['email']) === 0) fail(422, 'Enter a different valid email address.');

  $id = (string) $user['user_id'];
  reserve_attempt('email_change', $id, $user['user_id']);
  $current = body()['current'] ?? null;
  if (!is_string($current) || !password_verify($current, $user['password_hash'])) {
    fail(422, 'Your current password is incorrect.');
  }
  if (email_taken($email, $user['user_id'])) fail(409, 'Another account already uses this email.');

  unset($_SESSION['email_change']);
  $code = (string) random_int(100000, 999999);
  if (send_mail($email, 'Confirm your RoomEase email change',
      "Enter this code in My Profile to confirm your new email address: $code. It expires in 10 minutes.") !== true) {
    fail(503, 'The confirmation email could not be sent. Your current email is still active.');
  }
  $_SESSION['email_change'] = [
    'user' => $id, 'old' => $user['email'], 'email' => $email,
    'credential' => password_fingerprint($user), 'hash' => password_hash($code, PASSWORD_DEFAULT),
    'expires' => time() + 600, 'remaining' => 5,
  ];
  ok();
}

function confirm_email_change($user, $email)
{
  $pending = $_SESSION['email_change'] ?? null;
  if (!$pending || $pending['user'] !== (string) $user['user_id'] || $pending['old'] !== $user['email']
      || $pending['email'] !== $email || $pending['expires'] <= time() || !$pending['remaining']
      || !hash_equals($pending['credential'], password_fingerprint($user))) {
    fail(422, 'Request a new confirmation code for this email address.');
  }
  --$_SESSION['email_change']['remaining'];
  if (!password_verify(input('emailCode'), $pending['hash'])) fail(422, 'The email confirmation code is incorrect.');
  unset($_SESSION['email_change']);
}

// PATCH /me. An ordinary profile edit never writes the recovery address.
function route_update_profile()
{
  $user = require_user();
  [$fields, $person] = validate_person(false);
  if ($fields) fail(422, reset($fields), $fields);
  $id = $user['user_id'];
  if (strcasecmp($person['email'], $user['email']) !== 0) {
    confirm_email_change($user, $person['email']);
    db()->beginTransaction();
    try {
      $change = db()->prepare('UPDATE users SET email = ?, first_name = ?, last_name = ?, phone_number = ?, updated_by = user_id
        WHERE user_id = ? AND email = ? AND password_hash = ? AND is_active = 1 AND deleted_at IS NULL');
      $change->execute([$person['email'], $person['first'], $person['last'], $person['phone'], $id, $user['email'], $user['password_hash']]);
      if (!$change->rowCount()) {
        db()->rollBack();
        fail(409, 'Your account changed. Reload your profile and try again.');
      }
      invalidate_password_resets($id);
      db()->commit();
    } catch (PDOException $error) {
      if (db()->inTransaction()) db()->rollBack();
      if (($error->errorInfo[1] ?? null) == 1062) fail(409, 'Another account already uses this email.');
      throw $error;
    }
    send_mail($user['email'], 'Your RoomEase recovery email changed',
      'The email address on your RoomEase account has changed. If you did not make this change, contact the RoomEase team.');
  } else {
    db()->prepare('UPDATE users SET first_name = ?, last_name = ?, phone_number = ?, updated_by = user_id WHERE user_id = ?')
      ->execute([$person['first'], $person['last'], $person['phone'], $id]);
  }
  audit('profile.updated', 'user', $user['user_id'], $person['first'] . ' ' . $person['last']);
  ok(['user' => public_user(load_account($user['user_id']))]);
}

// POST /me/avatar { image: "data:image/jpeg;base64,…" }. The app already shrinks the photo;
// here it is checked, re-drawn and saved as a 256 × 256 JPEG.
function route_upload_avatar()
{
  $user = require_user();
  reserve_attempt('photo', (string) $user['user_id'], $user['user_id']);
  $source = decode_photo(body()['image'] ?? '');
  // Center-crop to a square and scale down to 256 × 256.
  $side = min(imagesx($source), imagesy($source));
  $avatar = redraw_photo($source, AVATAR_SIZE, AVATAR_SIZE, intdiv(imagesx($source) - $side, 2), intdiv(imagesy($source) - $side, 2), $side, $side);
  $path = save_photo($avatar, 'avatars');
  imagedestroy($source);
  imagedestroy($avatar);

  replace_avatar_path($user, $path);
  ok(['user' => public_user(load_account($user['user_id']))]);
}

// DELETE /me/avatar
function route_delete_avatar()
{
  $user = require_user();
  replace_avatar_path($user, null);
  ok(['user' => public_user(load_account($user['user_id']))]);
}

function replace_avatar_path($user, $newPath)
{
  $oldPath = $user['avatar_path'];
  if ($oldPath === $newPath) return;

  // Only the request that replaces this exact path may delete its file.
  try {
    $update = db()->prepare('UPDATE users SET avatar_path = ?, updated_by = user_id
      WHERE user_id = ? AND avatar_path <=> ?');
    $update->execute([$newPath, $user['user_id'], $oldPath]);
  } catch (PDOException $error) {
    remove_photo($newPath, 'avatars');
    throw $error;
  }
  if (!$update->rowCount()) {
    remove_photo($newPath, 'avatars');
    fail(409, 'Your profile photo changed. Reload your profile and try again.');
  }
  remove_photo($oldPath, 'avatars');
}

// PATCH /me/preferences accepts notification flags and partial appearance changes.
function route_update_preferences()
{
  $user = require_user();
  $names = ['emailUpdates' => 'email_updates', 'reservationAlerts' => 'reservation_alerts', 'listingTips' => 'listing_tips'];
  $changes = [];
  foreach ($names as $name => $column) {
    if (!array_key_exists($name, body())) continue;
    if (!is_bool(body()[$name])) fail(422, 'Notification settings are on or off.');
    $changes[$column] = body()[$name];
  }
  $appearance = array_intersect_key(body(), APPEARANCE_OPTIONS);
  foreach ($appearance as $key => $value) {
    if (!in_array($value, APPEARANCE_OPTIONS[$key], true)) fail(422, 'Invalid appearance option.');
  }
  if ($changes) save_user_preferences(db(), $user['user_id'], $changes);
  if ($appearance) save_user_appearance(db(), $user['user_id'], $appearance);
  ok(['user' => public_user(load_account($user['user_id']))]);
}

// POST /me/password { current, next }: signs out other devices, keeps this one.
function route_change_password()
{
  $user = require_user();
  reserve_attempt('password_change', (string) $user['user_id'], $user['user_id']);
  $current = body()['current'] ?? '';
  $next = body()['next'] ?? '';
  if (!is_string($current) || !password_verify($current, $user['password_hash'])) {
    fail(422, 'Your current password is incorrect.', ['current' => 'Your current password is incorrect.']);
  }
  if (!is_string($next) || ($problems = password_problems($next))) {
    fail(422, 'Your new password needs ' . implode(', ', $problems ?? ['8 or more characters']) . '.');
  }
  if (password_verify($next, $user['password_hash'])) fail(422, 'Choose a password you haven’t been using.');

  clear_tries('password_change', (string) $user['user_id']);
  $newHash = hash_account_password($next);
  db()->beginTransaction();
  $update = db()->prepare('UPDATE users SET password_hash = ?, must_change_password = 0, updated_by = user_id
    WHERE user_id = ? AND password_hash = ? AND is_active = 1 AND deleted_at IS NULL');
  $update->execute([$newHash, $user['user_id'], $user['password_hash']]);
  if ($update->rowCount() !== 1) {
    db()->rollBack();
    fail(409, 'Your account changed. Sign in again.');
  }
  invalidate_password_resets($user['user_id']);
  $remembered = isset($_COOKIE[REMEMBER_COOKIE]);
  forget_remember_cookie(true, $user['user_id']);
  $user['password_hash'] = $newHash;
  if ($remembered) issue_remember_cookie($user);
  db()->commit();
  session_regenerate_id(true);
  unset($_SESSION['email_change']);
  $_SESSION['password'] = password_fingerprint($user);
  audit('profile.password_changed', 'user', $user['user_id'], trim($user['first_name'] . ' ' . $user['last_name']));
  ok(null);
}
