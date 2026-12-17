"""Exercise both roles against a VITE_USE_API=false development server."""
import shutil
import sys
from playwright.sync_api import expect, sync_playwright


def check(browser, base, role):
    page = browser.new_page(color_scheme="light", viewport={"width": 1440, "height": 930})
    page.route("https://**", lambda route: route.abort())
    page.route("**/backend/**", lambda route: route.abort())
    page.add_init_script("sessionStorage.setItem('roomease.session',JSON.stringify({userId:'u-" + role + "-1'}))")
    page.goto(base + "/" + role + "/settings")
    panel = page.locator(".appearance")
    root = page.locator("html")
    site = page.locator(".app-site")
    expect(panel.get_by_role("radio", name="Modern Blue")).to_be_checked()
    page.emulate_media(color_scheme="dark")
    expect(root).to_have_attribute("data-mode", "dark")
    panel.get_by_text("Light", exact=True).click()
    expect(root).to_have_attribute("data-mode", "light")
    for color in ("Teal", "Amber", "Indigo", "Rose"):
        panel.get_by_text(color, exact=True).click()
        expect(site).to_have_attribute("data-palette", color.lower())
    panel.get_by_text("Cancel", exact=True).click()
    expect(site).to_have_attribute("data-palette", "blue")
    expect(root).to_have_attribute("data-mode", "dark")
    for choice in ("Small", "Large", "Compact", "Collapsed", "Reduced motion", "Amber"):
        panel.get_by_text(choice, exact=True).click()
    expect(root).to_have_css("font-size", "18px")
    expect(root).to_have_attribute("data-motion", "reduced")
    expect(page.locator(".app-sidebar")).to_have_css("width", "90px")
    panel.get_by_text("Save preferences").click()
    expect(panel.get_by_text("Save preferences")).to_be_disabled()
    for route in (role + "/settings", role):
        page.goto(base + "/" + route)
        expect(site).to_have_attribute("data-palette", "amber")
        expect(page.locator("main h1")).to_be_visible()
        page.evaluate("document.fonts.ready")
        for width in (1440, 992, 768, 390, 320):
            page.set_viewport_size({"width": width, "height": 850})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (route, width)
        page.get_by_role("button", name="Open menu").click()
        expect(page.locator(".app-drawer .brand-logo")).to_be_visible()
        page.keyboard.press("Escape")
    page.close()
    print("PASS", role, "appearance")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        for role in ("boarder", "landlord"):
            check(chromium, sys.argv[1].rstrip("/"), role)
        chromium.close()
