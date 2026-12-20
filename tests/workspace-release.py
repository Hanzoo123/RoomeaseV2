"""Run only via run-workspace-release.sh against a fresh disposable database."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from urllib.parse import urlsplit
import re
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def sign_in(browser, base, role, errors):
    page = browser.new_page(viewport={"width": 1440, "height": 960}, reduced_motion="reduce")
    page.set_default_timeout(12000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("https://**", lambda route: route.abort())
    page.goto(base + "login")
    page.get_by_role("tab", name=role.title()).click()
    page.locator("#email").fill(("maria" if role == "boarder" else "juan") + "@roomease.ph")
    page.locator("#password").fill(role.title() + "#2026")
    page.locator('button[type="submit"]').first.click()
    expect(page.locator(".overview h1")).to_be_visible(timeout=12000)
    return page


def check_admin(browser, base):
    for name in ("admin", "superadmin"):
        page = browser.new_page()
        page.route("https://**", lambda route: route.abort())
        page.goto(base + "backend/admin/", wait_until="domcontentloaded")
        page.locator('[name="login_id"]').fill(name)
        page.locator('[name="password"]').fill(name.title() + "#2026")
        page.get_by_role("button", name="Sign In").click()
        expect(page).to_have_url(re.compile("/backend/admin/dashboard.php"))
        expect(page.locator(".app-sidebar")).to_be_visible()
        expect(page.locator(".app-site")).to_have_count(0)
        page.close()
    print("PASS Admin and Super Admin sign-in and separate AdminLTE shell")


def check_feedback(page, base):
    def unavailable(route):
        route.fulfill(status=503, json={"ok": False, "error": "Temporary failure"})
    page.route("**/backend/api/favorites", unavailable)
    page.goto(base + "boarder/favorites")
    retry = page.get_by_role("button", name="Try again")
    expect(retry).to_be_visible()
    expect(page.get_by_text("No saved rooms yet")).to_have_count(0)
    page.unroute("**/backend/api/favorites", unavailable)
    retry.click()
    expect(page.locator(".workspace-room").first).to_be_visible()
    print("PASS failed favorites request, retry and recovery")


def check_booking(guest, host, base):
    # Seeded City View Room 1 has one open bed, no existing request from Maria.
    def free_beds():
        result = guest.request.get(base + "backend/api/listings/3").json()["data"]["listing"]
        return next(r["freeSlots"] for r in result["rooms"] if r["id"] == 14)

    assert free_beds() == 1
    guest.goto(base + "boarder/rooms/city-view/14")
    move_in = (datetime.now(ZoneInfo("Asia/Manila")).date() + timedelta(days=5)).isoformat()
    guest.locator("#move-in").fill(move_in)
    guest.locator("#message").fill("Please confirm the room and arrival time.")
    with guest.expect_response(lambda r: r.url.endswith("/api/reservations") and r.request.method == "POST") as sent:
        guest.get_by_role("button", name="Request reservation", exact=True).click()
    booking = sent.value.json()["data"]["reservation"]
    assert booking["moveIn"] == move_in and booking["room"]["id"] == 14 and booking["room"]["rent"] == 3500
    assert booking["status"] == "pending" and free_beds() == 1
    host.set_viewport_size({"width": 390, "height": 844})
    host.goto(base + "landlord/reservations")
    row = host.locator("main article").filter(has_text="City View Boarding House").filter(has_text="Maria Santos")
    row.get_by_role("button", name="View request from Maria Santos").click()
    dialog = host.get_by_role("dialog")
    expect(dialog).to_contain_text("Room 1")
    expect(dialog).to_contain_text("₱3,500")
    with host.expect_response(lambda r: r.url.endswith(f"/{booking['id']}/decide")) as decision:
        dialog.get_by_role("button", name="Approve", exact=True).click()
    approved = decision.value.json()["data"]["reservation"]
    assert approved["stayStatus"] == "reserved" and approved["moveIn"] == move_in
    assert approved["room"]["moveInCosts"] == booking["room"]["moveInCosts"]
    assert free_beds() == 0
    guest.goto(base + "boarder/my-room")
    expect(guest.locator("main")).to_contain_text("City View Boarding House")
    expect(guest.locator("main")).to_contain_text("₱3,500")
    task = guest.get_by_role("button", name="Pack a valid ID")
    task.click()
    guest.reload()
    expect(task).to_have_attribute("aria-pressed", "true")
    guest.goto(base + "boarder/notifications")
    expect(guest.locator("main")).to_contain_text(re.compile("approved", re.I))
    print("PASS request, approval, exact bed hold, planned date, agreed rent, checklist and notification")
    host.goto(base + "landlord/listings/city-view/rooms/14")
    host.on("dialog", lambda dialog: dialog.accept())
    for action, status, slots in [("Mark moved in", "moved_in", 0), ("Mark moved out", "moved_out", 1)]:
        person = host.locator(".room-people strong").filter(has_text="Maria Santos").locator("../..")
        with host.expect_response(lambda r: r.url.endswith(f"/{booking['id']}/stay")) as result:
            person.get_by_role("button", name=action, exact=True).click()
        assert result.value.json()["data"]["reservation"]["stayStatus"] == status
        assert free_beds() == slots
    print("PASS move-in and checkout release exactly one bed")


def check_messages(guest, host, base):
    phrase = "I can arrive after lunch on Friday."
    guest.goto(base + "boarder/messages/1")
    guest.locator("#message-input").fill(phrase)
    with guest.expect_response(lambda r: r.url.endswith("/messages") and r.request.method == "POST") as message:
        guest.get_by_role("button", name="Send message").click()
    assert message.value.ok
    host.goto(base + "landlord/messages/1")
    expect(host.locator("main")).to_contain_text(phrase)
    print("PASS chat delivery between independent sessions")


def check_appearance(browser, guest, host, base, errors):
    guest.goto(base + "boarder/settings")
    panel = guest.locator(".appearance")
    save = panel.get_by_role("button", name="Save preferences")
    expect(guest.locator(".app-site")).to_have_attribute("data-palette", "blue")
    for choice in ("Dark", "Teal", "Large", "Compact", "Collapsed", "Reduced motion"):
        panel.get_by_text(choice, exact=True).click()
    expect(guest.locator("html")).to_have_attribute("data-mode", "dark")
    expect(guest.locator(".app-site")).to_have_attribute("data-palette", "teal")
    guest.set_viewport_size({"width": 320, "height": 840})
    expect(guest.locator(".workspace-bar")).to_have_css("height", "62px")
    assert guest.evaluate("document.documentElement.scrollWidth <= innerWidth")
    guest.set_viewport_size({"width": 1440, "height": 960})
    with guest.expect_response(lambda r: r.url.endswith("/me/preferences")) as response:
        save.click()
    assert response.value.ok
    expect(save).to_be_disabled()
    other = sign_in(browser, base, "boarder", errors)
    for key, value in [("palette", "teal"), ("density", "compact"), ("sidebar", "collapsed")]:
        expect(other.locator(".app-site")).to_have_attribute("data-" + key, value)
    for key, value in [("mode", "dark"), ("motion", "reduced"), ("font-size", "large")]:
        expect(other.locator("html")).to_have_attribute("data-" + key, value)
    expect(host.locator(".app-site")).to_have_attribute("data-palette", "blue")
    with other.expect_response(lambda r: r.url.endswith("/me/preferences")) as response:
        other.get_by_role("button", name="Switch to light mode").click()
    assert response.value.ok
    guest.reload()
    expect(guest.locator("html")).to_have_attribute("data-mode", "light")
    expect(guest.locator(".app-site")).to_have_attribute("data-palette", "teal")
    panel.get_by_role("button", name="Reset to default").click()
    with guest.expect_response(lambda r: r.url.endswith("/me/preferences")) as response:
        save.click()
    assert response.value.ok
    other.reload()
    expect(other.locator(".app-site")).to_have_attribute("data-palette", "blue")
    expect(other.locator(".app-site")).to_have_attribute("data-sidebar", "expanded")
    other.close()
    print("PASS appearance preview, account isolation, cross-device save, quick toggle and reset")


def check_listing(host, base):
    host.goto(base + 'landlord/add-listing')
    forward = host.get_by_role('button', name='Continue', exact=True)
    host.locator('#name').fill('Garden House')
    host.locator('#address').fill('12 Rizal Street')
    forward.click()
    host.locator('input[id$="-rent"]').fill('3200')
    host.locator('input[id$="-slotsTaken"]').fill('1')
    host.locator('.use-rent').first.click()
    host.get_by_role('button', name='Duplicate room').click()
    expect(host.locator('input[id$="-rent"]').last).to_have_value('3200')
    expect(host.locator('input[id$="-slotsTaken"]').last).to_have_value('0')
    expect(host.locator('input[id$="-advance"]').last).to_have_value('3200')
    forward.click()
    host.get_by_label('Wi-Fi', exact=True).check()
    host.locator('#cookingAllowed').select_option('true')
    host.locator('#petsAllowed').select_option('false')
    forward.click()
    expect(host.locator('.listing-room-summary')).to_have_count(2)
    expect(host.get_by_text('Draft saved in this browser')).to_be_visible()
    host.reload()
    expect(host.locator('.listing-room-summary')).to_have_count(2)
    with host.expect_response(lambda r: r.request.method == 'POST' and r.url.endswith('/landlord/listings')) as sent:
        host.get_by_role('button', name='Submit for review').click()
    assert sent.value.ok, sent.value.text()[:300]
    data = sent.value.json()['data']['listing']
    assert data['status'] == 'pending' and data['stayTerms']['cookingAllowed'] is True
    assert data['stayTerms']['petsAllowed'] is False and data['stayTerms']['visitorsAllowed'] is None
    expect(host.locator('main h1')).to_have_text('Garden House')
    host.goto(base + 'landlord/listings')
    card = host.locator('.workspace-property').filter(has_text='Garden House')
    expect(card).to_contain_text('In review')
    card.get_by_role('link', name='Manage rooms').click()
    expect(host.locator('.room-box')).to_have_count(2)
    host.get_by_label('Search rooms').fill('Room 2')
    expect(host.locator('.room-box')).to_have_count(1)
    host.locator('.room-box').click()
    host.get_by_role('dialog').get_by_role('link', name='Edit Room 2').click()
    host.get_by_label('Room name', exact=True).fill('Sunset')
    host.get_by_role('button', name='Save room changes').click()
    expect(host.get_by_label('Search rooms')).to_have_value('Room 2')
    host.get_by_role('button', name='Clear filters').click()
    expect(host.locator('#property-rooms')).to_contain_text('Sunset')
    host.get_by_role('link', name='Add room', exact=True).click()
    host.locator('#room-template').select_option(index=1)
    expect(host.locator('input[id$="-rent"]')).to_have_value('3200')
    expect(host.locator('input[id$="-slotsTaken"]')).to_have_value('0')
    host.get_by_role('button', name='Add room', exact=True).click()
    expect(host.locator('.room-box[aria-current=location]')).to_contain_text('Room 3')
    print("PASS landlord draft, duplicate room, policies, submission, portfolio, search and room update")


def check_map_privacy(browser, base):
    page = browser.new_page(permissions=['geolocation'], geolocation={'latitude': 11.1284, 'longitude': 124.8788})
    tiles = []
    def intercept(route):
        if 'tile.openstreetmap.org/' in route.request.url:
            tiles.append(route.request.url)
            route.fulfill(content_type='image/png', path='node_modules/leaflet/dist/images/marker-icon.png')
        else:
            route.abort()
    page.route(re.compile(r'^https://'), intercept)
    page.goto(base + 'rooms/city-view')
    locate = page.get_by_role('button', name='Show my location')
    locate.scroll_into_view_if_needed()
    expect(page.locator('img.leaflet-tile').first).to_be_attached(timeout=12000)
    page.wait_for_load_state('networkidle')
    def viewport_tiles():
        return set(page.locator('img.leaflet-tile').evaluate_all('imgs => imgs.map(img => img.src)'))
    before = viewport_tiles()
    assert before and all('tile.openstreetmap.org/' in url for url in before)
    initial = set(tiles)
    locate.click()
    expect(page.get_by_role('button', name='Hide my location')).to_be_visible()
    page.wait_for_load_state('networkidle')
    assert viewport_tiles() == before and set(tiles) == initial, 'Private dot changed the tile area'
    page.close()
    print(f'PASS location dot leaves {len(before)} map tile URLs unchanged ({len(initial)} intercepted requests)')


def run(browser, base):
    errors = []
    check_admin(browser, base)
    check_map_privacy(browser, base)
    guest = sign_in(browser, base, "boarder", errors)
    host = sign_in(browser, base, "landlord", errors)
    check_appearance(browser, guest, host, base, errors)
    for page, role, forbidden in [(guest, "boarder", "landlord"), (host, "landlord", "boarder")]:
        assert page.goto(base + forbidden).status == 403
        expect(page.locator("h1")).to_contain_text("This page is private")
        assert page.goto(base + role + "/unknown").status == 404
        expect(page.locator("main h1")).to_contain_text("Page not found")
        expect(page.locator(f'main a[href="/{role}"]').first).to_be_visible()
    print("PASS protected roles, embedded 404 and return links")
    check_feedback(guest, base)
    check_messages(guest, host, base)
    check_booking(guest, host, base)
    check_listing(host, base)
    assert not errors, errors


if __name__ == "__main__":
    url = sys.argv[1].rstrip("/") + "/"
    if urlsplit(url).hostname != "127.0.0.1":
        raise SystemExit("Use run-workspace-release.sh and its disposable local database.")
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        run(chromium, url)
        chromium.close()
