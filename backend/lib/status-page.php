<?php
// Independent of the application bundle, sessions, database and network.
function render_status_page(int $status, string $base, bool $admin = false): void
{
  $maintenance = $status === 503;
  http_response_code($status);
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: no-store');
  if ($maintenance) header('Retry-After: 300');
  $title = $maintenance ? 'We’ll be back soon' : 'We couldn’t load this page';
  $message = $maintenance
    ? 'RoomEase is temporarily unavailable. Please try again in a few minutes.'
    : 'Something went wrong on our side. Please try again in a moment.';
  $home = $admin ? 'index.php' : htmlspecialchars($base, ENT_QUOTES, 'UTF-8');
  ?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title><?= $status ?> · <?= $title ?> · RoomEase</title>
  <script>
    try {
      const theme = localStorage.getItem('roomease.theme')
      if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme
    } catch {}
  </script>
  <style>
    :root { color-scheme: light dark; background: #f4f7ff; color: #122042; --blue: #1d5bd8; --muted: #485b80 }
    :root[data-theme="light"] { color-scheme: light }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) { background: #10182b; color: #f6f8ff; --blue: #94b7ff; --muted: #c1cde4 }
    }
    :root[data-theme="dark"] { color-scheme: dark; background: #10182b; color: #f6f8ff; --blue: #94b7ff; --muted: #c1cde4 }
    body { margin: 0; font: 1rem/1.6 system-ui,sans-serif; min-height: 100vh; min-height: 100svh; display: grid; place-items: center }
    @media (prefers-reduced-motion: no-preference) {
      main { animation: arrive .35s ease-out }
      @keyframes arrive { from { opacity: 0; transform: translateY(6px) } }
    }
    main { max-width: 33rem; padding: 2rem 1.25rem; text-align: center }
    strong { color: var(--blue); font-size: 1.55rem; letter-spacing: -.04em; display: inline-flex; gap: .4em; align-items: center }
    small { display: block; margin-top: 3rem; color: var(--blue); font-weight: 700; letter-spacing: .14em }
    h1 { font: bold clamp(2.1rem, 6vw, 3.5rem)/1.05 Georgia,serif; letter-spacing: -.04em; margin: .7rem 0; text-wrap: balance }
    p { max-width: 26rem; margin: 1.25rem auto 2rem; color: var(--muted); text-wrap: pretty }
    a { color: var(--blue); display: inline-block; padding: .8rem 1.4rem; font-weight: 600; border-radius: 2rem }
    a:first-of-type { background: #1d5bd8; color: white; text-decoration: none }
    a:hover { text-decoration: underline }
    a:focus-visible { outline: .2rem solid var(--blue); outline-offset: .2rem }
  </style>
</head>
<body>
  <main>
    <strong>
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" fill="currentColor">
        <path fill-rule="evenodd" d="M1 15 18 2 35 15 32 19 30 17.5V33H6V17.5L4 19ZM10 14.5V23L18 20 26 23V14.5L18 8Z"/>
        <path d="M15 13h2.5v2.5H15zm3.5 0H21v2.5h-2.5zM15 16.5h2.5V19H15zm3.5 0H21V19h-2.5z"/>
      </svg>
      RoomEase
    </strong>
    <small><?= $status ?></small>
    <h1><?= $title ?></h1>
    <p><?= $message ?></p>
    <a href="<?= $admin ? $home : '' ?>">Try again</a>
    <?php if (!$admin && !$maintenance): ?><a href="<?= $home ?>">Go home</a><?php endif; ?>
  </main>
</body>
</html>
  <?php
  exit;
}
