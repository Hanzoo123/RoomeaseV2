"""Run with Python Playwright against the browser-only Vite demo, passing its base URL."""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def check_details(browser, base):
    page = browser.new_page(viewport={"width": 1440, "height": 900}, color_scheme="light", reduced_motion="reduce")
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/backend/**", lambda route: route.abort())
    page.route("https://*.tile.openstreetmap.org/**", lambda route: route.abort())
    page.add_init_script("sessionStorage.setItem('roomease.session', JSON.stringify({userId: 'u-boarder-1'}))")
    house = base + "/boarder/rooms/city-view"
    page.goto(house)
    panel = page.locator("#reservation")
    expect(panel.locator("#room")).to_have_value("city-view-r1")
    expect(page.locator(".listing-gallery .ui-tag")).to_have_text("Sample photo")
    photo = page.get_by_role("button", name="Enlarge sample photo")
    photo.click()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_contain_text("Sample photo")
    dialog.get_by_role("button", name="Zoom in").click()
    expect(dialog.get_by_role("button", name="Fit image")).to_be_visible()
    page.keyboard.press("Escape")
    expect(photo).to_be_focused()
    page.locator(".room-details-nav").get_by_text("Rooms").click()
    page.wait_for_function("() => document.querySelector('#rooms').getBoundingClientRect().top < 190")
    page.get_by_label("Available only").click()
    rows = page.locator(".directory-row")
    expect(rows).to_have_count(1)
    page.get_by_label("Available only").click()
    expect(rows).to_have_count(4)
    page.get_by_label("Sort rooms").select_option("rent")
    expect(page.get_by_label("Sort rooms")).to_have_value("rent")
    for number in (1, 2):
        pick = page.get_by_role("button", name=f"Compare Room {number}", exact=True)
        pick.click()
        expect(pick).to_have_attribute("aria-pressed", "true")
    page.locator(".picked-rooms").get_by_text("Compare").click()
    expect(dialog.locator("table")).to_contain_text("Due at move-in")
    expect(dialog.locator("table")).to_contain_text("Ask landlord")
    page.keyboard.press("Escape")
    expect(dialog).not_to_be_visible()
    page.locator(".directory-main").filter(has_text="Room 1").click()
    expect(page.locator(".booking-selection")).to_contain_text("Room 1")
    page.locator(".room-details-back").click()
    expect(page.get_by_label("Sort rooms")).to_have_value("rent")
    expect(page.locator(".picked-rooms")).to_contain_text("2 of")

    page.goto(house + "/city-view-r2")
    expect(panel).to_contain_text("No open beds")
    expect(panel.locator("form")).to_have_count(0)
    page.goto(house + "?room=city-view-r2")
    expect(panel.get_by_role("alert")).to_contain_text("no longer available")
    expect(panel.get_by_role("button", name="Request reservation")).to_be_disabled()

    # Two real file URLs in the demo emulate manually uploaded room photos.
    page.evaluate("""() => {
      const key = 'roomease.data.v3', data = JSON.parse(localStorage.getItem(key))
      const rooms = data.listings.find(item => item.id === 'city-view').rooms
      rooms[0].photos = ['/images/room-types/private-room.webp', '/images/room-types/single-room.webp']
      rooms[0].moveInCosts = { advance: 3500, deposit: 1200, fees: 0 }
      rooms[1].isOpen = false
      localStorage.setItem(key, JSON.stringify(data))
    }""")
    page.goto(house + "/city-view-r2")
    expect(panel).to_contain_text("Requests paused")
    expect(panel.locator("form")).to_have_count(0)
    page.goto(house + "/city-view-r1")
    page.get_by_role("button", name="Enlarge photo 1 of 2").click()
    page.keyboard.press("ArrowRight")
    expect(dialog).to_contain_text("Photo 2 / 2")
    page.keyboard.press("Escape")
    expect(panel).to_contain_text("₱4,700")
    for color in ("dark", "light"):
        page.get_by_role("button", name=f"Switch to {color} mode").click()
        for width in (320, 390, 768, 991, 992, 1200, 1440):
            page.set_viewport_size({"width": width, "height": 844})
            page.wait_for_function("""() => document.documentElement.scrollWidth <= innerWidth &&
                [...document.querySelectorAll('.room-details-stat-value')].every(el =>
                  el.scrollWidth <= el.clientWidth && el.offsetHeight < parseFloat(getComputedStyle(el).lineHeight) * 1.5)""")
            page.evaluate("window.scrollTo(0, document.body.scrollHeight / 2)")
            page.wait_for_function("""() => Math.abs(document.querySelector('.room-details-nav').getBoundingClientRect().top
                - document.querySelector('.topbar').getBoundingClientRect().bottom) < 1""")
            page.evaluate("window.scrollTo(0, 0)")

    page.set_viewport_size({"width": 390, "height": 844})
    shortcut = page.get_by_role("complementary", name="Reservation shortcuts")
    shortcut.get_by_role("link").click()
    expect(shortcut).not_to_be_visible()
    expect(panel.locator("#booking-heading")).to_be_focused()
    submit = panel.get_by_role("button", name="Request reservation")
    submit.click()
    date = panel.locator("#move-in")
    expect(date).to_be_focused()
    expect(date).to_have_attribute("aria-invalid", "true")
    date.fill(date.get_attribute("max"))
    submit.click()
    expect(panel).to_contain_text("Pending")
    expect(panel).to_contain_text("Room 1")
    expect(panel).to_contain_text("₱4,700")
    panel.get_by_role("button", name="Cancel request").click()
    dialog.get_by_role("button", name="Keep request").click()
    expect(panel).to_contain_text("Pending")
    panel.get_by_role("button", name="Cancel request").click()
    dialog.get_by_role("button", name="Cancel request").click()
    expect(submit).to_be_visible()
    page.goto(base + "/rooms/city-view")
    expect(page.locator(".listing-gallery .ui-tag")).to_contain_text("Illustration")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check_details(browser, sys.argv[1].rstrip("/"))
        browser.close()
    print("Room detail, gallery and reservation checks passed")
