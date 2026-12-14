/* RoomEase admin: light/dark theme, accent colour and the notification bell's "mark read".
   Loaded in <head> so the theme can be applied before the page is first painted.

   The saved choices come from the server as <html data-theme="auto|light|dark" data-accent="…">
   and are saved back through preferences.php. "auto" follows the device and reacts when the
   device switches. */
(function () {
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function csrf() {
    var meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.content : '';
  }

  function wantsDark() {
    var theme = root.getAttribute('data-theme');
    return theme === 'dark' || (theme === 'auto' && !!media && media.matches);
  }

  // Bootstrap and AdminLTE share the same color mode, including overlays.
  function paint() {
    var dark = wantsDark();
    root.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
    markChoices();
    document.dispatchEvent(new CustomEvent('roomease:appearance', { detail: { dark: dark, accent: root.getAttribute('data-accent') } }));
  }

  // Highlights the current theme and colour in the Appearance panel.
  function markChoices() {
    var theme = root.getAttribute('data-theme');
    var accent = root.getAttribute('data-accent');
    document.querySelectorAll('[data-theme-choice]').forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-theme-choice') === theme ? 'true' : 'false');
    });
    document.querySelectorAll('[data-accent-choice]').forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-accent-choice') === accent ? 'true' : 'false');
    });
  }

  // POSTs to preferences.php; resolves with the saved settings, or shows why it failed.
  function post(fields) {
    var body = new URLSearchParams(Object.assign({ csrf_token: csrf() }, fields));
    return fetch('preferences.php', { method: 'POST', body: body, credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
      .then(function (response) { return response.json().catch(function () { return { ok: false, error: 'Unexpected answer from the server.' }; }); })
      .then(function (data) {
        if (!data.ok) throw new Error(data.error || 'Could not save that.');
        return data.prefs;
      })
      .catch(function (error) {
        if (window.toastr) toastr.error(error.message || 'Could not save that.', 'Not saved');
        throw error;
      });
  }

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    paint();
    post({ action: 'save', theme: theme }).catch(function () {});
  }

  function setAccent(accent) {
    root.setAttribute('data-accent', accent);
    paint();
    post({ action: 'save', accent: accent }).catch(function () {});
  }

  window.RoomEase = {
    paint: paint,
    isDark: wantsDark,
    setTheme: setTheme,
    setAccent: setAccent,
    toggleDark: function () { setTheme(wantsDark() ? 'light' : 'dark'); }
  };

  if (media && media.addEventListener) {
    media.addEventListener('change', function () { if (root.getAttribute('data-theme') === 'auto') paint(); });
  }

  document.addEventListener('click', function (event) {
    var target = event.target.closest ? event.target.closest('[data-theme-choice], [data-accent-choice], [data-theme-toggle], [data-appearance-reset], [data-notif-read]') : null;
    if (!target) return;
    if (target.hasAttribute('data-theme-choice')) { setTheme(target.getAttribute('data-theme-choice')); }
    else if (target.hasAttribute('data-accent-choice')) { setAccent(target.getAttribute('data-accent-choice')); }
    else if (target.hasAttribute('data-theme-toggle')) { event.preventDefault(); window.RoomEase.toggleDark(); }
    else if (target.hasAttribute('data-appearance-reset')) {
      root.setAttribute('data-theme', 'auto');
      root.setAttribute('data-accent', 'green');
      paint();
      post({ action: 'reset' }).catch(function () {});
    } else if (target.hasAttribute('data-notif-read')) {
      event.preventDefault();
      post({ action: 'notifications_read' }).then(function () {
        document.querySelectorAll('.notif-badge').forEach(function (badge) { badge.remove(); });
        document.querySelectorAll('.notif-item.unseen').forEach(function (item) { item.classList.remove('unseen'); });
        target.remove();
      }).catch(function () {});
    }
  });

  paint();
  document.addEventListener('DOMContentLoaded', markChoices);
})();
