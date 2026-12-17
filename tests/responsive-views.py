"""Exercise React layouts in Vite demo mode, using only the seeded fictional users."""
import shutil
import sys
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

PUBLIC = ['', 'rooms', 'rooms?view=map', 'rooms/compare', 'rooms/sunrise',
          'rooms/sunrise/sunrise-r1', 'services', 'about', 'contact', 'privacy',
          'terms', 'login', 'signup', 'forgot-password', '404']
SHARED = ['', '/messages', '/notifications', '/profile', '/settings']
BOARDER = SHARED + ['/browse', '/rooms/sunrise', '/rooms/sunrise/sunrise-r1',
                    '/compare', '/my-room', '/reservations', '/favorites']
LANDLORD = SHARED + ['/listings', '/listings/sunrise', '/listings/sunrise/edit',
                     '/add-listing', '/listings/sunrise/rooms/sunrise-r1',
                     '/availability', '/reservations', '/analytics']
WIDTHS = (320, 390, 768, 1024, 1440)


def run(browser, base):
    errors = []
    count = 0
    for role, paths in [('', PUBLIC), ('boarder', BOARDER), ('landlord', LANDLORD)]:
        page = browser.new_page(reduced_motion='reduce', viewport={'width': 390, 'height': 844})
        page.set_default_timeout(75000)
        cdp = page.context.new_cdp_session(page)
        cdp.send("Network.enable")
        cdp.send("Network.setBlockedURLs", {"urls": ["https://*"]})
        page.on('pageerror', lambda exc: errors.append((page.url, str(exc))))
        if role:
            page.add_init_script(f"""sessionStorage.setItem('roomease.session',
                JSON.stringify({{userId: 'u-{role}-1'}}))""")
        for suffix in paths:
            path = role + suffix
            page.goto(base + path, wait_until='domcontentloaded')
            page.wait_for_function("document.body.innerText.trim().length > 45 && (document.querySelector('main')?.innerText.trim().length ?? 50) > 12")
            page.evaluate("document.fonts.ready")
            assert urlparse(page.url).path == urlparse(base + path).path, (path, page.url)
            for width in WIDTHS:
                page.set_viewport_size({'width': width, 'height': 900})
                # Let matchMedia-driven components swap before checking both palettes.
                overflows = page.evaluate("""async () => {
                  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
                  const root = document.documentElement
                  const result = []
                  for (const mode of ['dark', 'light']) {
                    root.dataset.mode = mode
                    if (root.scrollWidth > innerWidth)
                      result.push([mode, root.scrollWidth, innerWidth])
                  }
                  return result
                }""")
                errors.extend((path, *entry) for entry in overflows)
                count += 2
            print(path or '/', count, 'checks', errors[-2:], flush=True)
        page.close()
    assert not errors, errors


if __name__ == '__main__':
    url = sys.argv[1].rstrip('/') + '/'
    assert urlparse(url).hostname in ('127.0.0.1', 'localhost'), 'Use a local Vite demo'
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which('chromium'))
        run(chromium, url)
        chromium.close()
