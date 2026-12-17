<?php
$forbidden = http_response_code() === 403;
$heading = $forbidden ? 'Access restricted' : 'Page not found';
$message = $forbidden
  ? 'Your account can’t open this page. If you need access, ask a super admin to check your role.'
  : 'This page may have moved or the record may have been removed. Return to the dashboard to find what you need.';
?>
<style>
  .re-status {
    --ink: #142649; --muted: #52617b; --paper: #fff; --tint: #edf4ff; --line: #d8e4fb;
    --blue: #1d5bd8; --detail: #1c4dad; --window: #ffe7a8;
    display: grid; place-items: center; padding: clamp(1rem, 4vw, 4rem);
    background: var(--tint) !important; color: var(--ink);
  }
  [data-bs-theme="dark"] .re-status {
    --ink: #eef4ff; --muted: #b9c6de; --paper: #182640; --tint: #101b30; --line: #314564;
    --detail: #92bdff; --window: #ffce73;
  }
  .re-status section {
    text-align: center; width: min(100%, 35rem); padding: clamp(1.5rem, 4vw, 3.5rem);
    background: var(--paper); border: 1px solid var(--line); border-radius: 1.5rem;
    box-shadow: 0 18px 45px rgba(10, 38, 95, .08);
  }
  .re-status svg { width: min(100%, 16rem); display: block; margin: 0 auto 1.4rem; }
  .re-status strong { font: 700 .8rem/1.3 system-ui, sans-serif; color: var(--detail); letter-spacing: .13em; }
  .re-status h1 { font: 700 clamp(1.8rem, 4vw, 2.7rem)/1.15 Georgia, serif; margin: .5rem auto .9rem; }
  .re-status p { color: var(--muted); line-height: 1.55; margin: 0 auto 1.6rem; max-width: 38ch; }
  .re-status .btn { background: var(--blue); border-radius: .8rem; padding: .75rem 1.4rem; font-weight: 600; color: #fff; }
  .re-status .btn:hover { color: #fff; background: #1646b0; }
  .re-status .btn:focus-visible { outline: 3px solid var(--detail); outline-offset: 4px; }
  @media (prefers-reduced-motion: no-preference) {
    .re-status .symbol { animation: re-arrive .5s ease-out both; }
    @keyframes re-arrive { from { transform: translateY(7px); opacity: 0; } }
  }
</style>
<main class="app-main re-status" aria-labelledby="status-heading">
  <section>
    <svg viewBox="0 0 252 142" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="126" cy="72" r="69" fill="var(--tint)"/>
      <circle cx="187" cy="29" r="12" fill="var(--window)"/>
      <path d="M27 113H224M43 121H80M172 121H210M33 47H78M204 62H227" stroke="var(--line)" stroke-width="3"/>
      <path d="M45 112Q36 84 55 72Q74 84 65 112M186 112Q178 79 199 73Q216 90 207 112" fill="#7ecab0"/>
      <path d="M55 90V112M198 91V112" stroke="#307f70" stroke-width="3"/>
      <path d="M77 112V61L123 24L169 61V112Z" fill="var(--paper)" stroke="var(--detail)" stroke-width="4"/>
      <path d="M147 42V25H159V50" fill="var(--blue)"/>
      <path d="M67 66L123 19L179 66" stroke="var(--blue)" stroke-width="10"/>
      <path d="M108 112V79A15 15 0 0 1 138 79V112" fill="var(--blue)"/>
      <circle cx="130" cy="92" r="2.5" fill="#fff"/>
      <path d="M89 75H99V89H89ZM147 75H157V89H147Z" fill="var(--window)" stroke="var(--detail)" stroke-width="2"/>
      <g class="symbol" stroke="#fff" stroke-width="3.5">
        <circle cx="173" cy="102" r="27" fill="var(--blue)" stroke="var(--paper)" stroke-width="5"/>
        <?php if ($forbidden): ?>
          <path d="M166 99V95A7 7 0 0 1 180 95V99"/>
          <rect x="162" y="99" width="22" height="15" rx="3"/>
          <path d="M173 105V108"/>
        <?php else: ?>
          <circle cx="170" cy="99" r="9"/>
          <path d="M177 106L185 114"/>
        <?php endif; ?>
      </g>
    </svg>
    <strong>ERROR <?= http_response_code() ?></strong>
    <h1 id="status-heading"><?= $heading ?></h1>
    <p><?= $message ?></p>
    <a href="dashboard.php?page=dashboard" class="btn">Back to dashboard</a>
  </section>
</main>
