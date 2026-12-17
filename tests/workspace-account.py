"""Run against VITE_USE_API=false with python3 tests/workspace-account.py http://localhost:3000."""
import re
import shutil
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def check(browser, base, role):
    errors = []
    page = browser.new_page(viewport={"width": 1440, "height": 900}, color_scheme="light", reduced_motion="reduce")
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)
    page.route("**/backend/**", lambda route: route.abort())
    page.add_init_script("sessionStorage.setItem('roomease.session',JSON.stringify({userId:'u-" + role + "-1'}))")

    def visit(path):
        page.goto(f"{base}/{role}/{path}")
        page.locator(".account-page").wait_for()
        page.evaluate("document.fonts.ready")
        for width in (320, 390, 768, 991, 992, 1440):
            page.set_viewport_size({"width": width, "height": 844})
            page.wait_for_function("width => innerWidth === width && document.documentElement.scrollWidth <= width", arg=width)

    visit("messages")
    expect(page.locator(".account-count")).to_have_text("2 unread" if role == "boarder" else "1 unread")
    page.set_viewport_size({"width": 320, "height": 720})
    search = page.get_by_label("Filter conversations by name or listing")
    search.fill("not a listing")
    expect(page.get_by_text("No matching conversations.")).to_be_visible()
    search.fill("Sunrise")
    page.locator(".conversation-item").click()
    text = page.locator("#message-input")
    text.fill("Is this room available?")
    # Some mobile keyboards resize only the visual viewport.
    page.evaluate("""() => {
        Object.defineProperty(visualViewport, 'height', {value: 410, configurable: true})
        visualViewport.dispatchEvent(new Event('resize'))
    }""")
    page.wait_for_function("document.querySelector('#message-input').getBoundingClientRect().bottom <= 410")
    expect(page.get_by_role("button", name="Send message")).to_be_in_viewport()
    page.get_by_role("button", name="Send message").click()
    expect(page.locator(".bubble").last).to_contain_text("Is this room available?")
    expect(text).to_have_value("")
    page.evaluate("""() => {
        delete visualViewport.height
        visualViewport.dispatchEvent(new Event('resize'))
    }""")
    page.set_viewport_size({"width": 390, "height": 800})
    page.get_by_role("link", name="Back to conversations").click()
    expect(search).to_have_value("Sunrise")
    expect(page.locator(".conversation-item")).to_be_focused()
    if role == "boarder":
        expect(page.locator(".account-count")).to_have_count(0)
    visit("messages/c-1")
    expect(page.locator(".bubble").last).to_contain_text("Is this room available?")
    expect(page.get_by_role("link", name="View boarding house")).to_have_attribute("href", re.compile("/sunrise$"))
    visit("notifications")
    page.get_by_role("tab", name=re.compile("^Unread")).click()
    expect(page.locator(".activity-unread")).to_have_count(3 if role == "boarder" else 2)
    page.locator(".activity-dismiss").last.click()
    expect(page.locator(".activity-unread")).to_have_count(2 if role == "boarder" else 1)
    bell = page.locator('.topbar button[title="Notifications"]')
    panel = page.get_by_role("region", name="Recent notifications")
    unread = 2 if role == "boarder" else 1
    for width in (320, 1440):
        page.set_viewport_size({"width": width, "height": 540})
        bell.click()
        expect(panel).to_be_in_viewport(ratio=1)
        expect(panel.locator("[data-unread]")).to_have_count(unread)
        expect(panel.get_by_role("link", name="View all notifications")).to_be_in_viewport()
        page.keyboard.press("Escape")
        expect(panel).not_to_be_visible()
        expect(bell).to_be_focused()
        expect(bell).to_have_accessible_name(f"Notifications, {unread} unread")
    bell.click()
    page.locator(".workspace-account").click()
    expect(panel).not_to_be_visible()
    bell.click()
    expect(page.get_by_role("menu", name="Account")).not_to_be_visible()
    panel.locator(".notice-item[data-unread]").first.click()
    expect(bell).to_have_accessible_name(f"Notifications, {unread - 1} unread")
    expect(panel).not_to_be_visible()
    expect(page).to_have_url(re.compile(f"/{role}/reservations$"))
    visit("notifications")
    if role == "boarder":
        page.get_by_role("button", name="Mark all as read").click()
    expect(page.get_by_role("button", name="Notifications, 0 unread")).to_be_visible()
    page.get_by_role("button", name="Switch to dark mode").click()
    visit("profile")
    page.locator("#profile-name").fill(" ")
    page.locator("#profile-email").fill("bad-address")
    page.get_by_role("button", name="Save changes").click()
    expect(page.locator("#profile-name")).to_be_focused()
    expect(page.locator("#profile-email-error")).to_be_visible()
    page.reload()
    page.locator('input[type="file"]').set_input_files(Path(__file__).resolve().parents[1] / "public/images/room-types/single-room.webp")
    page.get_by_role("button", name="Remove profile photo").click()
    expect(page.get_by_role("button", name="Add photo")).to_be_visible()
    page.locator("#profile-name").fill("Account Review")
    page.get_by_role("button", name="Save changes").click()
    expect(page.locator(".account-card h2")).to_have_text("Account Review")
    page.reload()
    expect(page.locator("#profile-name")).to_have_value("Account Review")
    visit("settings")
    preference = page.locator("#pref-tips")
    original = preference.is_checked()
    preference.click()
    page.reload()
    expect(preference).to_be_checked(checked=not original)
    page.locator("#current-password").fill("invalid")
    page.locator("#new-password").fill("short")
    page.get_by_role("button", name="Update password").click()
    expect(page.get_by_role("alert")).to_contain_text("checklist")
    opener = page.get_by_role("button", name="Reset demo data")
    opener.click()
    page.keyboard.press("Escape")
    expect(opener).to_be_focused()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        for user_role in ("boarder", "landlord"):
            check(chromium, sys.argv[1].rstrip("/"), user_role)
        chromium.close()
        print("Shared account pages passed for both roles")
