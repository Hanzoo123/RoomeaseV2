"""Run with the Vite demo and Python Playwright. Pass the server URL as the first argument."""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def check_widths(page):
    for width in (320, 390, 768, 991, 992, 1200, 1440):
        page.set_viewport_size({"width": width, "height": 844})
        page.wait_for_function("document.documentElement.scrollWidth <= innerWidth")


def check(browser, base, theme):
    page = browser.new_page(color_scheme=theme, reduced_motion="reduce", viewport={"width": 1440, "height": 844})
    page.set_default_timeout(10000)
    page.route("**/backend/**", lambda route: route.abort())
    page.route("https://*.tile.openstreetmap.org/**", lambda route: route.abort())
    page.add_init_script("sessionStorage.setItem('roomease.session',JSON.stringify({userId:'u-boarder-1'}))")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "/boarder/browse")
    cards = page.locator(".workspace-room")
    expect(cards.first).to_be_visible()
    page.evaluate("document.fonts.ready")
    check_widths(page)
    filters = page.get_by_role("button", name="Filters", exact=True)
    filters.click()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_be_visible()
    check_widths(page)
    if page.evaluate("CSS.supports('appearance: base-select')"):
        location = dialog.get_by_role("combobox", name="Location", exact=True)
        location.click()
        expect(dialog.locator("select:open")).to_have_count(1)
        page.keyboard.press("ArrowDown")
        page.keyboard.press("Escape")
        expect(dialog.locator("select:open")).to_have_count(0)
        expect(location).to_be_focused()
        expect(location).to_have_value("")
    dialog.get_by_label("Min Rent").fill("4000")
    dialog.get_by_label("Max Rent").fill("3500")
    expect(dialog.get_by_role("alert")).to_be_visible()
    expect(dialog.get_by_role("button", name="Show 0 houses")).to_be_disabled()
    dialog.get_by_label("Min Rent").clear()
    dialog.get_by_label("Measured from").select_option("center")
    dialog.get_by_role("button", name="Wi-Fi").click()
    dialog.get_by_role("checkbox").check()
    page.keyboard.press("Escape")
    expect(filters).to_be_focused()
    expect(cards.first).to_contain_text("from the town center")
    expect(page.get_by_role("group", name="Active filters")).to_contain_text("Wi-Fi")
    page.get_by_role("button", name="Clear filters", exact=True).click()
    page.get_by_role("combobox", name="Sort by").select_option("price-asc")
    rents = [int(text.replace("₱", "").replace(",", "")) for text in cards.locator(".workspace-rent strong").all_text_contents()]
    assert rents == sorted(rents)
    # Return through the explicit listing back link after following a deep result.
    page.set_viewport_size({"width": 390, "height": 844})
    target = cards.nth(3).locator("footer a")
    target.evaluate("e => e.scrollIntoView({block:'center'})")
    page.wait_for_function("scrollY > 400")
    # Resizing can still reflow the cards. Use the actual departure offset at click time.
    target.evaluate("e => e.addEventListener('click', () => { window.departureY = scrollY }, {once:true})")
    before = page.url
    target.click()
    scroll = page.evaluate("window.departureY")
    assert scroll > 400
    page.locator(".room-details-back").click()
    expect(page).to_have_url(before)
    page.wait_for_function("y => Math.abs(scrollY - y) < 3", arg=scroll)
    page.get_by_role("button", name="Map", exact=True).click()
    expect(page.locator(".map-pin").first).to_be_visible()
    check_widths(page)
    # The map pins work even when the provider is offline.
    page.locator(".map-pin").first.dispatch_event("click")
    expect(page.locator(".discovery-map li[data-active=true] h2 a")).to_be_focused()
    first = cards.first
    first_path = first.locator("h2 a").get_attribute("href")
    save = first.locator(".fav-btn")
    value = save.get_attribute("aria-pressed")
    save.click()
    expect(save).not_to_have_attribute("aria-pressed", value)
    first.locator(".compare-pick").click()
    page.get_by_role("button", name="Grid", exact=True).click()
    expect(first.locator(".compare-pick")).to_have_attribute("aria-pressed", "true")
    for i in (1, 2):
        cards.nth(i).locator(".compare-pick").click()
    page.locator(".compare-bar a").click()
    expect(page.locator(".compare-cover")).to_have_count(3)
    expect(page.locator(".compare-table .workspace-status")).to_have_count(3)
    expect(page.locator(".compare-table")).not_to_contain_text("undefined")
    check_widths(page)
    page.set_viewport_size({"width": 320, "height": 844})
    # Reach every column on a narrow screen without moving the whole page horizontally.
    table = page.locator(".ui-table-scroll")
    table.evaluate("e => e.scrollLeft = e.scrollWidth")
    assert table.evaluate("e => e.scrollLeft > 0")
    expect(page.locator("thead .compare-label")).to_be_in_viewport()
    for left in (2, 1, 0):
        page.locator(".workspace-compare button[aria-label$='from compare']").last.click()
        if left == 2:
            expect(page.locator(".compare-cover")).to_have_count(2)
        elif left == 1:
            expect(page.locator(".compare-single a")).to_have_attribute("href", first_path)
        else:
            expect(page.get_by_text("No rooms selected yet")).to_be_visible()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        for mode in ("light", "dark"):
            check(chromium, sys.argv[1].rstrip("/"), mode)
        chromium.close()
    print("Workspace discovery checks passed")
