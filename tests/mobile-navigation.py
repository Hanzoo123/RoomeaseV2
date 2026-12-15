"""Run against Vite demo mode with the same Python/Chromium setup as site-styles.py."""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def swipe(page, dx, dy):
    # Dispatch real browser touch events so a vertical pan must move the viewport.
    session = page.context.new_cdp_session(page)
    for step in range(9):
        session.send("Input.dispatchTouchEvent", {
            "type": "touchStart" if step == 0 else "touchMove",
            "touchPoints": [{"x": 230 + step * dx / 8, "y": 470 + step * dy / 8}],
        })
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    session.detach()


def check_navigation(browser, base):
    expect.set_options(timeout=15000)
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    page.route("https://*.tile.openstreetmap.org/**", lambda route: route.abort())
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base, wait_until="domcontentloaded")
    toggle = page.get_by_role("button", name="Toggle navigation")
    menu = page.get_by_role("navigation", name="Mobile")
    toggle.press("Enter")
    expect(menu.locator('[aria-current="page"]')).to_have_text("Home")
    page.keyboard.press("Tab")
    expect(menu.get_by_text("Home")).to_be_focused()
    page.keyboard.press("Escape")
    expect(toggle).to_be_focused()
    expect(menu).not_to_be_visible()

    toggle.tap()
    menu.get_by_text("Find a Place to Stay").tap()
    expect(page.locator(".room-results-grid")).to_be_visible()
    expect(page.get_by_role("link", name="Search rooms", exact=True)).to_have_attribute("aria-current", "page")
    page.go_back()
    expect(menu).not_to_be_visible()

    deck = page.locator(".featured-stack")
    front = deck.locator('[data-depth="0"] article')
    expect(front).to_be_visible()
    page.evaluate("document.fonts.ready")
    deck.evaluate("el => el.scrollIntoView({block: 'center'})")
    first = front.locator("h3").inner_text()
    swipe(page, -130, 0)
    expect(front.locator("h3")).not_to_have_text(first)
    second = front.locator("h3").inner_text()
    start = page.evaluate("scrollY")
    swipe(page, 0, -130)
    page.wait_for_function("start => scrollY > start + 30", arg=start)
    expect(front.locator("h3")).to_have_text(second)
    # The first tap during native kinetic scrolling stops the scroll. Wait
    # until the user's vertical pan has actually ended before testing the link.
    page.evaluate("""() => new Promise(resolve => {
      let last = scrollY, stable = 0
      function tick() {
        stable = last === scrollY ? stable + 1 : 0
        last = scrollY
        if (stable >= 5) resolve()
        else requestAnimationFrame(tick)
      }
      tick()
    })""")
    deck.evaluate("el => el.scrollIntoView({block: 'center', behavior: 'instant'})")
    front.locator(".featured-cover").tap()
    tabs = page.locator(".room-details-nav")
    expect(tabs).to_be_visible()
    tabs.locator("a").nth(1).tap()
    page.wait_for_function("""() => {
      const header = document.querySelector('.site-header')
      const tabs = document.querySelector('.room-details-nav')
      return Math.abs(tabs.getBoundingClientRect().top - header.getBoundingClientRect().bottom) < 1
    }""")
    header_height = page.locator(".site-header").bounding_box()["height"]
    toggle.tap()
    expect(menu).to_be_visible()
    assert page.locator(".site-header").bounding_box()["height"] == header_height
    page.keyboard.press("Escape")
    expect(toggle).to_be_focused()

    page.goto(base + "login", wait_until="domcontentloaded")
    page.get_by_role("listitem").filter(has_text="Boarder").get_by_text("Use", exact=True).click()
    page.locator('form button[type="submit"]').click()
    drawer_button = page.get_by_role("button", name="Open menu")
    drawer_button.press("Enter")
    expect(page.get_by_role("button", name="Close menu")).to_be_focused()
    page.keyboard.press("Escape")
    expect(drawer_button).to_be_focused()
    drawer_button.press("Enter")
    account = page.locator(".app-drawer .workspace-account")
    account.press("Enter")
    page.keyboard.press("Tab")
    expect(page.locator(".app-drawer .ui-menu a").first).to_be_focused()
    page.keyboard.press("Escape")
    expect(account).to_be_focused()
    page.keyboard.press("Escape")
    expect(drawer_button).to_be_focused()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check_navigation(chromium, sys.argv[1].rstrip("/") + "/")
        chromium.close()
        print("Mobile navigation checks passed")
