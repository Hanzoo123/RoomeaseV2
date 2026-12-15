"""Playwright fixture for API-enabled Vite. No live data needed or changed.

Run VITE_USE_API=true npm run dev -- --port 5233
Then python3 tests/interaction-feedback.py http://127.0.0.1:5233/
"""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def catalog_item(number, name):
    room = dict(id=number + 40, name="Room A", rent=3000, freeSlots=1, type="Single Room", isOpen=True)
    return dict(id=number, name=name, roomTypes=[room["type"]], roomOptions=[room],
                roomCounts=dict(open=1, total=1, freeSlots=1), rent=dict(min=3000, max=3000),
                landlord=dict(id=711, name="Demo Owner"), area="Poblacion", city="Baybay City",
                photos=[], amenities=["Wi-Fi"], houseRules=[], utilities=[], rating=dict(average=4.5, count=2))


def mock_favorites(page):
    """Hold all writes until a test explicitly releases them."""
    writes = []
    user = dict(id=710, name="Demo Boarder", firstName="Demo", role="boarder")
    data = {
        "auth/me": dict(user=user, csrfToken="demo"),
        "listings/catalog": dict(listings=[catalog_item(101, "Fern House"), catalog_item(102, "Palm House")]),
        "favorites": dict(ids=[]),
        "notifications": dict(notifications=[], unread=0),
        "reservations": dict(reservations=[]),
        "conversations": dict(conversations=[]),
    }

    def respond(route):
        endpoint = route.request.url.split("/backend/api/")[1]
        if endpoint.startswith("favorites/"):
            writes.append(route)
        elif endpoint in data:
            route.fulfill(json=dict(ok=True, data=data[endpoint]))
        else:
            route.abort()

    page.route("**/backend/api/**", respond)
    return writes


def check_favorites(page, base):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    writes = mock_favorites(page)
    reads = []
    page.route("**/backend/api/favorites", lambda route: reads.append(route))
    page.goto(base + "rooms", wait_until="domcontentloaded")
    heart = page.locator(".fav-btn").first
    expect(heart).to_have_accessible_name("Loading favorites")
    reads[0].fulfill(status=503, json=dict(ok=False, error="Load failed."))
    expect(heart).to_have_accessible_name("Retry loading favorites")
    with page.expect_request("**/backend/api/favorites"):
        heart.evaluate("el => { el.click(); el.click() }")
    expect(heart).to_have_accessible_name("Loading favorites")
    assert len(reads) == 2 and not writes
    page.unroute("**/backend/api/favorites")
    reads[1].fulfill(json=dict(ok=True, data=dict(ids=[])))
    expect(heart).to_have_accessible_name("Save Fern House to favorites")
    page.locator(".ui-toast .ui-dismiss").evaluate_all("buttons => buttons.forEach(button => button.click())")
    expect(page.locator(".ui-toast")).to_have_count(0)
    heart.focus()
    page.keyboard.press("Shift+Tab")
    page.keyboard.press("Tab")
    expect(heart).to_be_focused()
    assert heart.evaluate("e => getComputedStyle(e).outlineStyle !== 'none'")

    with page.expect_request("**/favorites/101"):
        page.keyboard.press("Enter")
    expect(heart).to_have_attribute("aria-busy", "true")
    expect(heart).to_be_disabled()
    expect(heart).to_be_focused()
    page.keyboard.press("Space")
    heart.evaluate("el => el.click()")
    expect(page.locator(".ui-toast")).to_have_count(0)
    assert len(writes) == 1 and writes[0].request.method == "PUT"
    writes[0].fulfill(status=503, json=dict(ok=False, error="Save failed. Please try again."))
    expect(page.get_by_role("alert")).to_have_text("Save failed. Please try again.")
    expect(heart).to_have_attribute("aria-pressed", "false")
    expect(heart).to_be_enabled()

    with page.expect_request("**/favorites/101"):
        heart.tap()
    expect(heart).to_have_attribute("aria-busy", "true")
    second = page.locator(".fav-btn").nth(1)
    with page.expect_request("**/favorites/102"):
        second.tap()
    expect(second).to_have_attribute("aria-busy", "true")
    # Two different listings can finish in reverse order.
    writes[2].fulfill(json=dict(ok=True, data=dict(ids=[102, 101])))
    expect(second).to_have_attribute("aria-pressed", "true")
    expect(heart).to_have_attribute("aria-pressed", "false")
    writes[1].fulfill(json=dict(ok=True, data=dict(ids=[101])))
    expect(heart).to_have_accessible_name("Remove Fern House from favorites")
    expect(second).to_have_attribute("aria-pressed", "true")
    expect(page.get_by_text("Fern House saved to favorites.", exact=True)).to_have_count(1)
    assert heart.locator("svg").evaluate("e => getComputedStyle(e).animationName") == "none"

    with page.expect_request("**/favorites/101"):
        heart.tap()
    expect(heart).to_have_attribute("aria-busy", "true")
    assert len(writes) == 4 and writes[3].request.method == "DELETE"
    writes[3].fulfill(json=dict(ok=True, data=dict(ids=[102])))
    expect(heart).to_have_attribute("aria-pressed", "false")
    expect(heart).to_be_enabled()
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True, reduced_motion="reduce")
        expect.set_options(timeout=45000)
        check_favorites(page, sys.argv[1].rstrip("/") + "/")
        browser.close()
        print("Favorites interaction checks passed")
