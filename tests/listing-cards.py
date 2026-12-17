"""Q1. Pass the URL of a local Vite server with VITE_USE_API=false."""
import shutil
import sys
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright


def query(page):
    return parse_qs(urlparse(page.url).query)


def check_cards(page, base):
    page.set_default_timeout(45000)
    expect.set_options(timeout=30000)
    page.route("https://**/*", lambda route: route.abort())
    page.goto(base, wait_until="domcontentloaded")
    page.locator(".featured-card").first.wait_for()
    # Only touch an isolated demo catalog. Simulate a long name, missing art and a
    # cheaper sold-out room in the same house as the advertised open room.
    page.evaluate("""() => {
        const data = JSON.parse(localStorage.getItem('roomease.data.v3'))
        const house = data.listings.find(item => item.id === 'sunrise')
        house.name = 'The Courtyard Student Residence by the East Market and University Gardens'
        house.photos = []
        house.price = 2000
        house.rooms = [
          { id: 'sold', name: 'South', type: 'Single Room', rent: 2000, capacity: 1, slotsTaken: 1, isOpen: true },
          { id: 'open', name: 'North', type: 'Single Room', rent: 3000, capacity: 1, slotsTaken: 0, isOpen: true },
        ]
        localStorage.setItem('roomease.data.v3', JSON.stringify(data))
    }""")
    page.reload(wait_until="domcontentloaded")
    page.get_by_role("link", name="Up to ₱3,000", exact=True).click()
    cards = page.locator(".list-card")
    match = cards.filter(has_text="Courtyard")
    expect(match.locator(".list-card-price")).to_have_text("₱3,000")
    expect(match.locator(".list-card-photo > a > svg")).to_be_visible()
    for boarder in (False, True):
        if boarder:
            page.goto(base + "login", wait_until="domcontentloaded")
            page.get_by_role("button", name="Use", exact=True).first.click()
            page.locator("form button[type=submit]").first.click()
            page.wait_for_url("**/boarder")
            page.goto(base + "boarder/browse", wait_until="domcontentloaded")
            page.get_by_role("button", name="Filters", exact=True).click()
            page.get_by_label("Max Rent").first.fill("3000")
            page.keyboard.press("Escape")
            cards = page.locator(".workspace-room")
            match = cards.filter(has_text="Courtyard")
        price = ".workspace-rent strong" if boarder else ".list-card-price"
        expect(match.locator(price)).to_have_text("₱3,000")
        print("Boarder" if boarder else "Guest", "price filter passed", flush=True)
        photo = match.locator("h2 a" if boarder else ".list-card-photo > a")
        href = photo.get_attribute("href")
        assert href.endswith("/rooms/sunrise?room=open"), href
        assert href == match.locator("footer a" if boarder else ".list-card-footer a").get_attribute("href")
        page.evaluate("document.fonts.ready")
        for width in (320, 390, 768, 1024, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            # Responsive controls change their layout on the next frame.
            page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            assert cards.evaluate_all("""cards => {
                const rows = new Map()
                return cards.every(card => {
                    const row = card.offsetTop
                    const y = card.querySelector('.list-card-price, .workspace-rent strong').getBoundingClientRect().top
                    if (!rows.has(row)) rows.set(row, y)
                    return Math.abs(rows.get(row) - y) < 1 &&
                        card.querySelector('h3, h2').getBoundingClientRect().top >=
                        card.querySelector('.list-card-photo, .workspace-cover').getBoundingClientRect().bottom
                })
            }"""), width
        print("Five widths and row alignment passed", flush=True)
        page.set_viewport_size({"width": 390, "height": 900})
        page.get_by_role("button", name="Map", exact=True).click()
        map_list = page.locator(".discovery-map" if boarder else ".map-list")
        map_list.wait_for()
        assert query(page)["max"] == ["3000"]
        assert map_list.locator("a").filter(has_text="Courtyard").get_attribute("href") == href
        page.get_by_role("button", name="Grid" if boarder else "List", exact=True).click()
        match.locator(".compare-pick").click()
        cards.nth(1).locator(".compare-pick").click()
        page.locator(".compare-bar a").click()
        compared_photo = page.locator(".compare-table a.compare-cover" if boarder else ".compare-table a.ui-media").first
        expect(compared_photo).to_have_attribute("href", href)
        compared_photo.click()
        page.locator(".room-details-back").wait_for()
        assert query(page)["room"] == ["open"]
        expect(page.locator(".compare-bar")).to_have_count(0)
        print("Map, comparison and photo links passed", flush=True)
        page.go_back()
        expect(compared_photo).to_have_attribute("href", href)
        page.go_back()
        expect(match.locator(".compare-pick")).to_have_attribute("aria-pressed", "true")
        assert query(page)["max"] == ["3000"]
        photo.click()
        page.wait_for_url("**/rooms/sunrise?room=open")
        page.locator(".room-details-back").click()
        page.wait_for_url("**/browse?*" if boarder else "**/rooms?*")
        expect(match.locator(price)).to_have_text("₱3,000")
        assert query(page)["max"] == ["3000"]
        if not boarder:
            page.goto(base + "rooms?max=2000", wait_until="domcontentloaded")
            expect(match.locator(price)).to_have_text("₱2,000")
            expect(match).to_contain_text("No open beds")
            expect(photo).to_have_attribute("href", href.replace("room=open", "room=sold"))
        page.goto(base + ("boarder/browse" if boarder else "rooms") + "?max=1", wait_until="domcontentloaded")
        page.get_by_text("No boarding houses match your filters").wait_for()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        page = browser.new_page(has_touch=True, reduced_motion="reduce")
        check_cards(page, sys.argv[1].rstrip("/") + "/")
        browser.close()
        print("Listing cards, comparisons and back navigation passed")
