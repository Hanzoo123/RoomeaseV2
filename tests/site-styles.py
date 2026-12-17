"""Run with Python Playwright against Vite demo mode or a local seeded PHP build."""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def check_site(browser, base):
    page = browser.new_page(viewport={"width": 390, "height": 900},
                            has_touch=True, color_scheme="dark", reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(12000)

    def visit(path, selector):
        page.goto(base + path, wait_until="domcontentloaded")
        page.locator(selector).first.wait_for()
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), path

    # A route stylesheet loaded ahead of the theme used to turn dark cards white.
    visit("", ".featured-card")
    expect(page.locator("html")).to_have_attribute("data-mode", "dark")
    deck = page.locator(".featured-stack")
    expect(deck).to_be_visible()
    front = deck.locator('[data-depth="0"] article')
    expect(front).to_have_count(1)
    dark_surface = front.evaluate("el => getComputedStyle(el).backgroundColor")
    assert dark_surface != "rgb(255, 255, 255)"
    title = front.locator("h3").inner_text()
    page.get_by_role("button", name="Next room", exact=True).click()
    expect(front.locator("h3")).not_to_have_text(title)
    page.get_by_role("button", name="Previous room", exact=True).click()
    expect(front.locator("h3")).to_have_text(title)

    for width in (320, 575, 576, 767, 768, 991, 992, 1199, 1200, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        expect(deck).to_have_count(int(width < 768))
        nav = page.get_by_role("navigation", name="Main", exact=True)
        expect(nav).to_have_count(int(width >= 1200))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width

    # Check the dark Leaflet controls independently of tile-provider availability.
    page.route("https://*.tile.openstreetmap.org/**", lambda route: route.abort())
    visit("rooms?view=map", ".leaflet-control-zoom-in")
    zoom = page.locator(".leaflet-control-zoom-in").first
    expect(zoom).to_have_css("background-color", dark_surface)

    visit("", ".featured-card")
    page.get_by_role("button", name="Switch to light mode").first.click()
    expect(page.locator("html")).to_have_attribute("data-mode", "light")
    visit("", ".featured-card")
    expect(page.locator(".featured-card").first).not_to_have_css("background-color", dark_surface)
    visit("rooms", ".room-results-grid")
    page.locator('button[aria-label^="More filters"]:visible').first.click()
    expect(page.get_by_role("dialog")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog")).not_to_be_visible()
    # Signed-out comparison shares the component while retaining the public layout.
    picks = page.locator(".room-results-grid .compare-pick")
    for index in (0, 1):
        picks.nth(index).click()
    page.locator(".compare-bar a").click()
    expect(page.locator(".compare-table")).to_be_visible()
    expect(page.locator(".workspace-compare")).to_have_count(0)
    expect(page.locator(".compare-table button[aria-label$='from compare']")).to_have_count(2)
    for width in (320, 390, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        page.wait_for_function("document.documentElement.scrollWidth <= innerWidth", timeout=1500)
        if width < 768:
            assert page.locator(".ui-table-scroll").evaluate("e => e.scrollWidth > e.clientWidth")
    visit("login", "#password")
    page.get_by_label("Show password", exact=True).click()
    expect(page.locator("#password")).to_have_attribute("type", "text")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check_site(chromium, sys.argv[1].rstrip("/") + "/")
        chromium.close()
        print("Site style checks passed")
