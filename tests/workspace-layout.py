"""Check every workspace route in the Vite demo. An optional folder receives screenshots."""
import json
import math
import tempfile
from pathlib import Path
import shutil
import sys
from playwright.sync_api import expect, sync_playwright

ROUTES = {
    'boarder': ['', 'browse', 'rooms/sunrise', 'rooms/sunrise/sunrise-r1', 'compare',
                'my-room', 'reservations', 'favorites'],
    'landlord': ['', 'listings', 'listings/sunrise', 'listings/sunrise/edit', 'add-listing',
                 'listings/sunrise/rooms/sunrise-r1', 'availability', 'reservations', 'analytics'],
}
COMMON = ['messages', 'messages/c-1', 'notifications', 'profile', 'settings', 'missing-page']
WIDTHS = (1440, 992, 991, 768, 390, 320)


def check(browser, base, output):
    records, errors = [], []
    if output:
        output.mkdir(parents=True, exist_ok=True)
    for role, paths in ROUTES.items():
        page = browser.new_page(viewport={'width': 1440, 'height': 900}, color_scheme='light',
                                reduced_motion='reduce')
        page.set_default_timeout(12000)
        page.route('**/backend/**', lambda route: route.abort())
        page.route('https://**', lambda route: route.abort())
        page.on('pageerror', lambda error: errors.append([page.url, str(error)]))
        page.add_init_script("sessionStorage.setItem('roomease.session',JSON.stringify({userId:'u-" + role + "-1'}))")
        for path in paths + COMMON:
            url = role + ('/' + path if path else '')
            page.goto(base + url, wait_until="domcontentloaded")
            page.wait_for_function("document.querySelector('.app-site main')?.innerText.trim().length > 2")
            page.evaluate("document.fonts.ready")
            if path == 'compare':
                # Populate an otherwise empty comparison in this browser session.
                page.evaluate("""() => {
                    const key = 'roomease.data.v3', data = JSON.parse(localStorage.getItem(key))
                    data.compare['u-boarder-1'] = ['sunrise','city-view'].map(listingId => ({listingId}))
                    localStorage.setItem(key, JSON.stringify(data))
                }""")
                page.reload()
                expect(page.locator('main')).to_contain_text('Sunrise Boarding House')
            for theme in ['light', 'dark']:
                page.set_viewport_size({'width': 1440, 'height': 900})
                if page.locator('html').get_attribute('data-mode') != theme:
                    page.get_by_role('button', name='Switch to ' + theme + ' mode').click()
                expect(page.locator('html')).to_have_attribute('data-mode', theme)
                page.evaluate('document.fonts.ready')
                page.wait_for_timeout(350)  # Let theme colors settle before capturing evidence.
                for width in WIDTHS:
                    page.set_viewport_size({'width': width, 'height': 844 if width < 768 else 900})
                    # Chromium can report the new innerWidth before it applies the header breakpoint.
                    expect(page.locator('.workspace-bar')).to_have_css('height', '62px' if width < 768 else '70px')
                    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))")
                    info = page.evaluate("""() => {
                        const q = s => document.querySelector(s), w = document.documentElement.scrollWidth
                        return { width: innerWidth, overflow: w - innerWidth,
                            bar: q('.topbar').offsetHeight, logo: getComputedStyle(q('.workspace-brand .brand-logo')).backgroundColor,
                            canvas: getComputedStyle(q('.app-shell')).backgroundColor,
                            heading: q('main h1')?.innerText || q('main').innerText.slice(0,40),
                            active: [...document.querySelectorAll('.app-sidebar .sidebar-link.active')].map(e => e.pathname),
                            overflowing: w > innerWidth ? [...document.querySelectorAll('main *')].filter(e =>
                               e.getBoundingClientRect().right > innerWidth+1).slice(0,6).map(e=> e.className.toString()) : []
                        }
                    }""")
                    ok = (info['overflow'] == 0 and info['bar'] == (63 if width < 768 else 71)
                          and len(info['active']) <= 1 and bool(info['heading'])
                          and info['logo'] == ('rgb(54, 93, 219)' if theme == 'light' else 'rgb(255, 255, 255)')
                          and info['canvas'] == ('rgb(245, 247, 251)' if theme == 'light' else 'color(srgb 0.0541176 0.0752941 0.12)'))
                    if not ok:
                        errors.append([url, theme, info])
                        print('CHECK', url, theme, info, flush=True)
                    if output and width in (1440, 390):
                        page.evaluate("window.scrollTo(0,0)")
                        page.screenshot(path=output / (url.replace('/', '-') + f'-{theme}-{width}.jpg'), quality=85, animations="disabled")
                    records.append(dict(path='/' + url, theme=theme, ok=ok, **info))
            print('Checked', url, flush=True)
        page.close()
    if output:
        (output / 'results.json').write_text(json.dumps(records, indent=2))
    assert not errors, errors[:4]
    print(f'{len(records)} workspace layout checks passed')


def check_zoom(pw, base):
    # Chromium stores default page zoom as a logarithm in the profile's default partition.
    with tempfile.TemporaryDirectory() as profile:
        prefs = Path(profile) / 'Default'
        prefs.mkdir()
        zoom = math.log(2) / math.log(1.2)
        (prefs / 'Preferences').write_text(json.dumps({'partition': {'default_zoom_level': {'x': zoom}}}))
        context = pw.chromium.launch_persistent_context(
            profile, executable_path=shutil.which('chromium'), no_viewport=True,
            args=['--window-size=1440,1024'], reduced_motion='reduce')
        for role, paths in ROUTES.items():
            page = context.new_page()
            page.add_init_script("sessionStorage.setItem('roomease.session',JSON.stringify({userId:'u-" + role + "-1'}))")
            page.route('https://**', lambda route: route.abort())
            page.route('**/backend/**', lambda route: route.abort())
            for path in paths + COMMON:
                page.goto(base + role + '/' + path, wait_until='domcontentloaded')
                page.wait_for_function("document.querySelector('.app-site main')?.innerText.trim().length > 2")
                page.evaluate('document.fonts.ready')
                page.wait_for_function("innerWidth === 720 && devicePixelRatio === 2", timeout=5000)
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), page.url
            page.close()
        context.close()
        print("All workspace routes passed at 200% browser zoom")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which('chromium'))
        check(chromium, sys.argv[1].rstrip('/') + '/', Path(sys.argv[2]) if len(sys.argv) > 2 else None)
        chromium.close()
        check_zoom(pw, sys.argv[1].rstrip('/') + '/')
