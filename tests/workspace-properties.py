"""Run against a VITE_USE_API=false demo server with Python Playwright."""
from pathlib import Path
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def check(browser, base):
    page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce", color_scheme="dark")
    page.route("**/backend/**", lambda route: route.abort())
    page.route("https://*.tile.openstreetmap.org/**", lambda route: route.abort())
    page.add_init_script("sessionStorage.setItem('roomease.session',JSON.stringify({userId:'u-landlord-1'}))")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(12000)

    def visit(path):
        page.goto(base + "landlord/" + path, wait_until="domcontentloaded")
        page.locator("main .property-workspace").wait_for()
        for width in (320, 390, 768, 991, 992, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (path, width)

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    visit("availability")
    page.get_by_label("Filter rooms by property").select_option("sunrise")
    expect(page.locator(".inventory-row")).to_have_count(5)
    expect(button("Decrease beds taken in Room 3")).to_be_disabled()
    button("Increase beds taken in Room 1").click()
    expect(page.locator(".inventory-row").first).to_contain_text("Full")
    button("Decrease beds taken in Room 1").click()
    page.get_by_role("switch").first.uncheck()
    expect(page.locator(".inventory-row").first).to_contain_text("Closed")
    page.get_by_role("switch").first.check()
    button("Confirm availability").click()
    expect(page.locator(".inventory-row").first).to_contain_text("Confirmed")
    visit("listings/sunrise/rooms/sunrise-r3")
    page.get_by_label("Beds taken", exact=True).fill("0")
    expect(button("Mark moved in")).to_be_disabled()
    button("Save room changes").click()
    expect(page.locator(".ui-field-error")).to_contain_text("reserved")
    # React Router opens its confirmation in an effect after the click returns.
    confirmations = []
    def discard(dialog):
        confirmations.append(dialog.message)
        if len(confirmations) == 1:
            dialog.dismiss()
        else:
            dialog.accept()

    page.on("dialog", discard)
    back = page.locator("main .property-back")
    with page.expect_event("dialog"):
        back.click()
    expect(page.locator(".ui-field-error")).to_be_visible()
    with page.expect_event("dialog"):
        back.click()
    page.locator(".inventory-row").first.wait_for()
    page.remove_listener("dialog", discard)
    assert len(confirmations) == 2 and all("Discard" in text for text in confirmations)
    page.get_by_role("link", name="Edit Room 3", exact=True).first.click()
    button("Mark moved in").click()
    page.once("dialog", lambda dialog: dialog.accept())
    button("Mark moved out").click()
    expect(page.locator(".room-people")).to_contain_text("Moved out")
    visit("listings/city-view/rooms/city-view-r2")
    page.once("dialog", lambda dialog: dialog.accept())
    button("Cancel as no-show").click()
    expect(page.locator(".room-people")).to_contain_text("No approved boarders")
    visit("listings/sunrise/rooms/new")
    photos = Path(__file__).resolve().parents[1] / "public/images/room-types"
    page.locator(".room-photo-grid input").set_input_files([photos / "single-room.webp", photos / "private-room.webp"])
    second = page.get_by_alt_text("Room photo 2")
    expect(second).to_be_visible()
    src = second.get_attribute("src")
    button("Make photo 2 the cover").click()
    assert page.get_by_alt_text("Room photo 1").get_attribute("src") == src
    button("Remove photo 2").click()
    page.get_by_label("Room name", exact=True).fill("Maple")
    page.get_by_label("Monthly rent", exact=False).fill("4567")
    button("Add room").click()
    expect(page.locator(".inventory-row[aria-current=location]")).to_contain_text("Maple")
    button("Previous").click()
    expect(page.locator(".inventory-row")).to_have_count(5)
    button("Next").click()
    expect(page.locator(".inventory-row").first).to_contain_text("Maple")

    visit("listings/sunrise/edit")
    expect(page.locator("#name")).to_have_value("Sunrise Boarding House")
    page.locator("#name").fill("Updated Sunrise")
    button("Save changes").click()
    expect(page.locator("main h1")).to_have_text("Updated Sunrise")
    visit("add-listing")
    button("Continue").click()
    expect(page.locator("#name")).to_have_attribute("aria-invalid", "true")
    coords = page.locator("#property-pin .text-xs")
    initial_pin = coords.inner_text()
    page.locator("#property-pin .leaflet-container").click(position={"x": 115, "y": 140})
    expect(coords).not_to_have_text(initial_pin)
    page.get_by_role("button", name="Reset to Poblacion").click()
    expect(coords).to_have_text(initial_pin)
    button("Enter coordinates").click()
    pin = page.get_by_label("Latitude, longitude")
    pin.fill("20, -70")
    button("Place pin").click()
    expect(page.get_by_text("Enter latitude, longitude", exact=False)).to_be_visible()
    pin.fill("10.68, 124.802")
    pin.press("Enter")
    expect(coords).to_have_text("10.68000, 124.80200")
    page.locator("#name").fill("Garden House")
    page.locator("#address").fill("Test street")
    button("Continue").click()
    button("Continue").click()
    rent = page.get_by_label("Monthly rent", exact=False)
    expect(rent).to_have_attribute("aria-invalid", "true")
    rent.fill("3999")
    button("Continue").click()
    page.get_by_label("Wi-Fi", exact=True).check()
    button("Continue").click()
    page.locator("#property-photos input").set_input_files([photos / "single-room.webp", photos / "private-room.webp"])
    button("Make photo 2 the cover").click()
    cover = page.get_by_alt_text("Listing photo 1").get_attribute("src")
    expect(page.get_by_text("Draft saved in this browser")).to_be_visible()
    page.get_by_role("link", name="My Boarding Houses", exact=True).first.click()
    page.locator(".draft-resume").click()
    expect(page.get_by_role("heading", name="Review your listing")).to_be_visible()
    expect(page.locator(".listing-summary")).to_contain_text("3,999")
    assert page.get_by_alt_text("Listing photo 1").get_attribute("src") == cover
    button("Submit for review").click()
    expect(page.locator("main h1")).to_have_text("Garden House")
    expect(page.locator(".listing-review")).to_contain_text("Waiting for admin review")
    assert page.locator(".gallery-opener img").first.get_attribute("src") == cover
    visit("add-listing")
    expect(page.locator("#name")).to_have_value("")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check(chromium, sys.argv[1].rstrip("/") + "/")
        chromium.close()
    print("Property workspace checks passed")
