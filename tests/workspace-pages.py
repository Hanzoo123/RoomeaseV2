"""Run against the Vite demo with python3 tests/workspace-pages.py http://localhost:3000."""
import shutil
import sys
from playwright.sync_api import expect, sync_playwright


def check_layout(page, role):
    logo = page.locator(".app-sidebar .brand-logo")
    expect(logo).to_have_css("background-color", "rgb(61, 96, 210)")
    for theme in ("light", "dark"):
        if theme == "dark":
            page.get_by_role("button", name="Switch to dark mode").click()
            expect(logo).to_have_css("background-color", "rgb(255, 255, 255)")
        for width in (320, 390, 576, 768, 991, 992, 1200, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            expect(page.locator(".topbar")).to_have_css("height", "63px" if width < 768 else "71px")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (role, theme, width)
            assert page.locator("main article .workspace-rent").evaluate_all(
                "els => els.length && els.every(e => e.offsetWidth && e.getBoundingClientRect().right <= innerWidth)"
            ), (role, theme, width)
            if width == 390:
                trigger = page.get_by_role("button", name="Open menu")
                trigger.click()
                drawer = page.locator(".app-drawer")
                expect(drawer.locator(".brand-logo")).to_be_visible()
                expect(drawer.locator(".workspace-brand small")).to_have_text(role.title() + " portal")
                expect(drawer.locator(".sidebar-link.active")).to_have_count(1)
                page.keyboard.press("Escape")
                expect(trigger).to_be_focused()
    page.get_by_role("button", name="Switch to light mode").click()


def active(page, name):
    expect(page.locator(".app-sidebar .sidebar-link.active[aria-current=page]")).to_contain_text(name)


def boarder(page, base):
    cards = page.locator(".workspace-room")
    expect(cards).to_have_count(2)
    page.get_by_label("Sort favorites").select_option("name")
    expect(cards.first).to_contain_text("City View")
    page.get_by_label("Sort favorites").select_option("rent")
    expect(cards.first).to_contain_text("₱3,000")
    recent = page.locator(".workspace-recent")
    recent.get_by_role("button", name="Save Green Haven Residences to favorites").click()
    expect(cards).to_have_count(3)
    page.set_viewport_size({"width": 320, "height": 844})
    tray = page.get_by_role("region", name="Rooms to compare")
    cards.first.locator(".compare-pick").click()
    expect(tray.get_by_role("link")).to_have_attribute("aria-disabled", "true")
    for index in (1, 2):
        cards.nth(index).locator(".compare-pick").click()
    expect(tray.get_by_role("link")).to_have_attribute("aria-disabled", "false")
    assert tray.evaluate("e => e.scrollWidth <= e.clientWidth")
    tray.get_by_role("link").click()
    expect(page).to_have_url(base + "boarder/compare")
    active(page, "Browse Rooms")
    page.go_back()
    tray.get_by_role("button", name="Clear").click()
    for _ in range(3):
        cards.first.locator(".fav-btn").click()
    expect(page.get_by_text("No saved rooms yet")).to_be_visible()
    recent.locator(".fav-btn").first.click()
    expect(cards).to_have_count(1)
    # The title link stretches over the photo. Click the visible photo center.
    cover = cards.first.locator(".workspace-cover")
    cover.evaluate("el => el.scrollIntoView({block: 'center'})")
    box = cover.bounding_box()
    page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    expect(page.locator(".room-details-nav")).to_be_visible()
    active(page, "Browse Rooms")
    for width in (390, 1440):
        page.set_viewport_size({"width": width, "height": 844})
        page.evaluate("window.scrollTo(0, document.body.scrollHeight / 2)")
        page.wait_for_function("""() => Math.abs(document.querySelector('.room-details-nav').getBoundingClientRect().top
            - document.querySelector('.topbar').getBoundingClientRect().bottom) < 1""", timeout=4000)


def landlord(page, base):
    expect(page.locator('a[href="/landlord/add-listing"]')).to_have_count(1)
    rows = page.locator(".workspace-property")
    page.get_by_role("tab", name="Live 2").click()
    expect(rows).to_have_count(2)
    page.keyboard.press("ArrowRight")
    expect(rows).to_have_count(1)
    expect(rows.first).to_contain_text("Riverside")
    page.keyboard.press("End")
    page.get_by_role("button", name="Show all listings").click()
    expect(rows).to_have_count(3)
    delete = rows.first.get_by_role("button", name="Delete Sunrise Boarding House")
    delete.click()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_be_visible()
    page.keyboard.press("Shift+Tab")
    expect(dialog.get_by_role("button", name="Delete")).to_be_focused()
    page.keyboard.press("Tab")
    expect(dialog.get_by_role("button", name="Close")).to_be_focused()
    page.keyboard.press("Escape")
    expect(delete).to_be_focused()
    rows.first.get_by_role("link", name="Edit").click()
    expect(page.get_by_role("heading", name="Edit Sunrise Boarding House")).to_be_visible()
    active(page, "My Boarding Houses")
    for route, name in [("add-listing", "My Boarding Houses"), ("listings/sunrise", "My Boarding Houses"),
                        ("listings/sunrise/rooms/sunrise-r1", "Manage Rooms")]:
        page.goto(base + "landlord/" + route)
        active(page, name)


def check(browser, base):
    for role, view, run in [("boarder", "favorites", boarder), ("landlord", "listings", landlord)]:
        page = browser.new_page(viewport={"width": 1440, "height": 900}, color_scheme="light", reduced_motion="reduce")
        page.set_default_timeout(8000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/backend/**", lambda route: route.abort())
        page.route("https://*.tile.openstreetmap.org/**", lambda route: route.abort())
        page.add_init_script("sessionStorage.setItem('roomease.session',JSON.stringify({userId:'u-" + role + "-1'}))")
        url = base + role + "/" + view
        page.goto(url)
        page.locator("main article").first.wait_for()
        page.evaluate("document.fonts.ready")
        check_layout(page, role)
        run(page, base)
        # Stress the real cards with an unbroken name in isolated browser storage.
        page.evaluate("""role => {
          const key = 'roomease.data.v3', data = JSON.parse(localStorage.getItem(key))
          data.listings.forEach(listing => { listing.name = 'BoardingHouse'.repeat(9) })
          const house = data.listings.find(l => l.id === 'sunrise')
          if (role === 'boarder') {
            data.favorites['u-boarder-1'] = ['sunrise', 'city-view']
            house.rooms.forEach(room => { room.isOpen = false })
            house.availableRooms = 0
            house.photos = ['/images/room-types/private-room.webp']
          } else {
            house.approval = 'Rejected'
            house.rejectionReason = 'Please update the address.'
            data.listings.find(l => l.id === 'city-view').removed = true
          }
          localStorage.setItem(key, JSON.stringify(data))
        }""", role)
        page.goto(url)
        page.locator("main article").first.wait_for()
        check_layout(page, role)
        if role == "boarder":
            first = page.locator(".workspace-room").first
            expect(first.locator(".workspace-status")).to_have_text("No open beds")
            expect(first.locator(".room-sample")).to_have_count(0)
            expect(first.locator("img")).to_have_attribute("src", "/images/room-types/private-room.webp")
        else:
            page.get_by_role("tab", name="Needs changes 1").click()
            expect(page.get_by_text("Please update the address.")).to_be_visible()
            expect(page.get_by_role("link", name="Edit and resubmit")).to_be_visible()
            page.get_by_role("tab", name="Removed 1").click()
            expect(page.locator(".workspace-delete")).to_have_count(0)
            expect(page.locator(".workspace-property a")).to_have_count(1)
        assert not errors, errors
        page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check(browser, sys.argv[1].rstrip("/") + "/")
        browser.close()
    print("Workspace page checks passed")
