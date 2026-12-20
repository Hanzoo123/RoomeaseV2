<?php
// Profile photos: shown as a circle, or the person's initials when there is none. Saved the
// same way the website's API saves them (a 256 × 256 JPEG in backend/uploads/avatars/), so a
// photo set in either place shows in both.

const AVATAR_SIZE = 256;
const AVATAR_MAX_BYTES = 1536 * 1024;
const AVATAR_FILE_PATTERN = '#^uploads/avatars/[a-f0-9]{32}\.jpg$#';
const AVATARS_DIR = __DIR__ . '/../../uploads/avatars';

// The photo's address from the admin pages (they live in backend/admin/), or null.
function avatar_url($path)
{
  return $path && preg_match(AVATAR_FILE_PATTERN, $path) ? '../' . $path : null;
}

function initials($user)
{
  $letters = mb_strtoupper(mb_substr(trim($user['first_name'] ?? ''), 0, 1) . mb_substr(trim($user['last_name'] ?? ''), 0, 1));
  return $letters !== '' ? $letters : '?';
}

// <img> of the photo, or a circle with initials. $size: avatar-xs, avatar-sm or avatar-xl.
function avatar_html($user, $size = 'avatar-sm', $extraClass = '')
{
  $class = trim("avatar $size $extraClass");
  $url = avatar_url($user['avatar_path'] ?? null);
  if ($url) return '<img class="' . e($class) . '" src="' . e($url) . '" alt="">';
  return '<span class="' . e($class) . '" aria-hidden="true">' . e(initials($user)) . '</span>';
}

// Checks a photo sent as a data URL ("data:image/jpeg;base64,…", already shrunk by the page),
// re-draws it with GD (which drops anything hidden in the file), crops it to a centred square
// and saves it. Returns [path, null], or [null, "why it can't be used"].
function save_avatar_from_data_url($dataUrl)
{
  if (!function_exists('imagecreatefromstring') || !class_exists('finfo')) {
    return [null, 'Photo uploads need PHP’s GD and fileinfo extensions. In WAMP, turn them on under PHP > PHP extensions.'];
  }
  if (!is_string($dataUrl) || !preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', $dataUrl, $parts)) {
    return [null, 'Choose a JPG, PNG or WebP photo.'];
  }
  $bytes = base64_decode($parts[2], true);
  if ($bytes === false || strlen($bytes) > AVATAR_MAX_BYTES) return [null, 'That photo is too large. Choose a smaller one.'];
  $type = (new finfo(FILEINFO_MIME_TYPE))->buffer($bytes);
  $size = @getimagesizefromstring($bytes);
  if (!in_array($type, ['image/jpeg', 'image/png', 'image/webp'], true) || !$size || $size[0] > 6000 || $size[1] > 6000 || $size[0] * $size[1] > 12000000) {
    return [null, 'That isn’t a photo we can use. Try a JPG or PNG.'];
  }
  $source = @imagecreatefromstring($bytes);
  if (!$source) return [null, 'That photo couldn’t be read. Try another one.'];

  $side = min(imagesx($source), imagesy($source));
  $out = imagecreatetruecolor(AVATAR_SIZE, AVATAR_SIZE);
  imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
  imagecopyresampled($out, $source, 0, 0, intdiv(imagesx($source) - $side, 2), intdiv(imagesy($source) - $side, 2), AVATAR_SIZE, AVATAR_SIZE, $side, $side);
  imagedestroy($source);

  if (!is_dir(AVATARS_DIR) && !@mkdir(AVATARS_DIR, 0775, true)) {
    imagedestroy($out);
    return [null, 'The uploads folder can’t be written to.'];
  }
  $file = bin2hex(random_bytes(16)) . '.jpg';
  $saved = @imagejpeg($out, AVATARS_DIR . '/' . $file, 85);
  imagedestroy($out);
  return $saved ? ['uploads/avatars/' . $file, null] : [null, 'The photo couldn’t be saved.'];
}

// Deletes a photo saved by this code or the API; any other path is left alone.
function remove_avatar_file($path)
{
  if ($path && preg_match(AVATAR_FILE_PATTERN, $path) && is_file(AVATARS_DIR . '/' . basename($path))) {
    @unlink(AVATARS_DIR . '/' . basename($path));
  }
}
