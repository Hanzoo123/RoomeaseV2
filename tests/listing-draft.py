"""Run against the Vite demo with VITE_USE_API=false."""
import shutil
import sys
from playwright.sync_api import expect, sync_playwright


def check(browser, base):
    context = browser.new_context(viewport={"width": 390, "height": 850}, reduced_motion="reduce",
                                  geolocation={"latitude": 10.68, "longitude": 124.802},
                                  permissions=["geolocation"])
    context.route("https://**", lambda route: route.abort())
    context.route("**/backend/**", lambda route: route.abort())

    def editor(account, storage=True):
        page = context.new_page()
        page.set_default_timeout(8000)
        page.add_init_script("sessionStorage.setItem('roomease.session', JSON.stringify({userId:'u-landlord-" + account + "'}))")
        if not storage:
            page.add_init_script("Object.defineProperty(window, 'indexedDB', {value: undefined})")
        page.goto(base + "/landlord/add-listing")
        expect(page.locator("#name")).to_be_visible()
        return page

    first = editor("1")
    first.locator("#name").fill("Garden Lodge")
    first.get_by_role("button", name="Preview listing").click()
    expect(first.locator("#preview-card")).to_contain_text("Garden Lodge")
    coords = first.locator("#property-pin .text-xs")
    before = coords.inner_text()
    first.get_by_role("button", name="Use my location").click()
    confirm = first.get_by_role("button", name="Place pin")
    expect(confirm).to_be_visible()
    expect(coords).to_have_text(before)
    confirm.click()
    expect(coords).to_have_text("10.68000, 124.80200")
    expect(first.locator(".draft-status")).to_contain_text("Draft saved")
    other = editor("2")
    expect(other.locator("#name")).to_have_value("")
    other.close()
    second = editor("1")
    expect(second.locator("#name")).to_have_value("Garden Lodge")
    expect(second.locator("#property-pin .text-xs")).to_have_text("10.68000, 124.80200")
    second.locator("#name").fill("Updated Lodge")
    expect(second.locator(".draft-status")).to_contain_text("Draft saved")
    first.locator("#name").fill("Stale draft")
    expect(first.locator(".draft-status")).to_contain_text("another tab")
    first.close()
    second.reload()
    expect(second.locator("#name")).to_have_value("Updated Lodge")
    second.once("dialog", lambda dialog: dialog.accept())
    second.get_by_role("button", name="Start over").click()
    expect(second.locator("#name")).to_have_value("")
    second.reload()
    expect(second.locator("#name")).to_have_value("")
    blocked = editor("1", storage=False)
    expect(blocked.locator(".draft-status")).to_contain_text("unavailable")
    blocked.locator("#name").fill("Sunrise Boarding House")
    blocked.get_by_role("button", name="Continue").click()
    expect(blocked.get_by_text("You already have a property", exact=False)).to_be_visible()
    context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check(browser, sys.argv[1].rstrip("/"))
        browser.close()
        print("PASS location confirmation, draft isolation, concurrent tabs, discard and unavailable storage")
