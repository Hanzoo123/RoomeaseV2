"""Run with python3 tests/dashboard-motion.py http://localhost:5173 against Vite demo mode."""
import shutil
import sys
from playwright.sync_api import expect, sync_playwright


def check(browser, base, role):
    page = browser.new_page(viewport={"width": 1360, "height": 860}, reduced_motion="no-preference")
    page.set_default_timeout(10000)
    page.route("https://**", lambda route: route.abort())
    page.route("**/backend/**", lambda route: route.abort())
    page.add_init_script("sessionStorage.setItem('roomease.session',JSON.stringify({userId:'u-" + role + "-1'}))")
    page.add_init_script("""window.entries = []
        document.addEventListener('animationstart', e => {
          if (e.animationName === 'workspace-enter') {
            entries.push([location.pathname, e.target.parentElement.id])
          }
        })""")
    page.goto(base + '/' + role, wait_until="domcontentloaded")
    content = page.locator("#workspace-main > .content-width")

    def entered(path):
        page.wait_for_function("path => entries.at(-1)?.[0] === path", arg=path)
        page.evaluate("""() => Promise.all(document.querySelector('#workspace-main > .content-width')
            .getAnimations().map(a => a.finished))""")
        expect(content).to_have_css("transform", "none")
        expect(content).to_have_css("opacity", "1")

    root = '/' + role
    entered(root)
    page.evaluate("window.shell = [document.querySelector('.app-sidebar'), document.querySelector('.topbar')]")
    path = root + ('/availability' if role == 'landlord' else '/favorites')
    page.locator(f'.app-sidebar a[href="{path}"]').click()
    entered(path)
    if role == 'landlord':
        page.get_by_label('Search rooms', exact=True).fill('Room 2')
        expect(page.locator('.room-box').first).to_contain_text('Room 2')
    page.locator('.topbar button[title="Notifications"]').click()
    page.get_by_role('link', name='View all notifications').click()
    entered(root + '/notifications')
    page.go_back()
    entered(path)
    assert page.evaluate("shell.every(el => el.isConnected)")
    page.set_viewport_size({"width": 390, "height": 844})
    page.locator('.topbar .workspace-account').click()
    page.get_by_role('menuitem', name='Settings').click()
    entered(root + '/settings')
    expect(page.locator('.app-drawer')).to_have_count(0)
    assert page.evaluate("entries") == [[url, "workspace-main"] for url in
        (root, path, root + '/notifications', path, root + '/settings')]

    # Both the account setting and device preference suppress page motion.
    page.locator('.appearance').get_by_text('Reduced motion', exact=True).click()
    page.locator('.appearance').get_by_text('Save preferences').click()
    expect(page.locator('.appearance').get_by_text('Save preferences')).to_be_disabled()
    page.locator('.topbar button[title="Notifications"]').click()
    page.get_by_role('link', name='View all notifications').click()
    expect(page.locator('main h1')).to_be_visible()
    expect(content).to_have_css('animation-name', 'none')
    page.emulate_media(reduced_motion='reduce')
    page.goto(base + root + '/settings')
    page.locator('.appearance').get_by_text('On', exact=True).click()
    expect(page.locator('html')).to_have_attribute('data-motion', 'on')
    expect(content).to_have_css('animation-name', 'none')
    page.close()
    print('PASS dashboard motion', role, flush=True)


with sync_playwright() as pw:
    chromium = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for user in ('landlord', 'boarder'):
        check(chromium, sys.argv[1].rstrip('/'), user)
    chromium.close()
