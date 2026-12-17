"""Contrast checks for the seeded Vite demo. See docs/contrast.md."""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


# Composite computed colors onto the nearest opaque surface in an sRGB canvas.
# This also covers the dashboard's OKLCH colors and the sign-in field's color-mix.
COLORS = """(element, part) => {
  const ctx = document.createElement('canvas').getContext('2d')
  const paint = color => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    return [...ctx.getImageData(0, 0, 1, 1).data]
  }
  const backgrounds = []
  for (let node = part === 'outside' ? element.parentElement : element; node; node = node.parentElement)
    backgrounds.unshift(getComputedStyle(node).backgroundColor)
  const background = backgrounds.map(paint).at(-1)
  const style = getComputedStyle(element, part === 'placeholder' ? '::placeholder' : null)
  const foreground = paint(part === 'outside' || part === 'inside' ? style.borderTopColor : style.color)
  return [background, foreground]
}"""


def luminance(pixel):
    def linear(channel):
        value = channel / 255
        return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4

    return sum(linear(c) * weight for c, weight in zip(pixel, (.2126, .7152, .0722)))


def check(page, base, mode):
    def measure(label, selector, part='text'):
        pixels = page.locator(selector).first.evaluate(COLORS, part)
        assert pixels[0][3] == 255, f'No opaque background found for {label}'
        lo, hi = sorted(map(luminance, pixels))
        ratio = (hi + .05) / (lo + .05)
        print(f'{mode} {label} {part} {ratio:.2f}')
        assert ratio >= (3 if part in ('inside', 'outside') else 4.5), (label, pixels, ratio)

    page.goto(base + 'login')
    page.get_by_role('button', name=f'Switch to {mode} mode').first.click()
    expect(page.locator('html')).to_have_attribute('data-mode', mode)
    page.reload()
    page.locator('#password').wait_for()
    expect(page.locator('html')).to_have_attribute('data-mode', mode)
    expect(page.locator('html')).to_have_css('color-scheme', mode)
    measure('Sign-in input', '#password')
    measure('Sign-in input', '#password', 'inside')
    measure('Sign-in input', '#password', 'outside')

    page.goto(base + 'rooms?view=map')
    page.locator('.map-pin').first.wait_for()
    measure('Map price', '.map-pin')
    measure('Map zoom', '.leaflet-control-zoom-in')
    measure('Attribution link', '.leaflet-control-attribution a')
    measure('Offline note', '.map-offline')
    measure('Muted text', '.result-item [class*="tw:text-muted"]')
    page.locator('.result-item').first.focus()
    measure('Selected map price', '.map-pin.active')

    # Use the local demo account picker without submitting any reservations.
    page.goto(base + 'login')
    page.locator('.dashed-box li').filter(has_text='Landlord').get_by_role('button', name='Use').click()
    page.locator('form button[type=submit]').first.click()
    page.locator('.app-site').wait_for()
    page.goto(base + 'landlord/reservations')
    page.locator('.request-list').first.wait_for()
    measure('Dashboard prompt', '.topbar-search .workspace-prompt')
    measure('Dashboard input', '.topbar-search input', 'outside')
    measure('Dashboard input', '.topbar-search input', 'inside')
    measure('Selected tab count', '.ui-tab.active .ui-tag')
    page.get_by_role('tab', name='All').click()
    for label in ('Pending', 'Approved', 'Declined', 'Cancelled'):
        measure(label, f'.request-list .ui-tag:text-is("{label}")')
    page.locator('.request-list article:has(.ui-tag:text-is("Pending")) button').first.click()
    measure('Request dialog', '.ui-dialog-title')
    measure('Primary action', '.ui-dialog-actions .ui-button-primary')
    measure('Primary action', '.ui-dialog-actions .ui-button-primary', 'outside')
    measure('Secondary action', '.ui-dialog-actions .ui-button-secondary', 'outside')
    measure('Decline', '.ui-dialog-actions .ui-button-danger-outline')
    page.keyboard.press('Escape')
    expect(page.locator('.ui-dialog-panel')).to_have_count(0)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
        for selected, system in [('light', 'dark'), ('dark', 'light')]:
            tab = browser.new_page(color_scheme=system, reduced_motion='reduce')
            tab.set_default_navigation_timeout(60000)
            tab.route('https://*.tile.openstreetmap.org/**', lambda route: route.abort())
            check(tab, sys.argv[1].rstrip('/') + '/', selected)
            tab.close()
        browser.close()
