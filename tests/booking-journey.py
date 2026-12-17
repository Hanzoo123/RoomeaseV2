"""Q2. Run against VITE_USE_API=false npm run dev via python3 tests/booking-journey.py http://127.0.0.1:5233/."""
from datetime import date, timedelta
from pathlib import Path
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def check_journey(browser, base, width, output=None):
    # Two demo tabs share a fresh catalog but log in separately. No PHP calls.
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  has_touch=width < 768, reduced_motion="reduce")
    context.route("**/backend/**", lambda route: route.abort())
    context.route("https://*.tile.openstreetmap.org/**", lambda route: route.abort())
    context.set_default_timeout(60000)
    expect.set_options(timeout=30000)
    errors = []

    def demo_tab(role):
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(base + "login", wait_until="domcontentloaded")
        page.locator(".dashed-box li").filter(has_text=role).get_by_role("button", name="Use").click()
        page.locator("#remember").uncheck()
        page.locator("form button[type=submit]").click()
        page.wait_for_url(base + role.lower())
        return page

    print(width, "Checking full and closed rooms", flush=True)
    boarder = demo_tab("Boarder")
    boarder.evaluate("""() => {
      const data = JSON.parse(localStorage.getItem('roomease.data.v3'))
      const sample = data.listings.find(item => item.id === 'sunrise')
      const baseRoom = {type: 'Single Room', capacity: 1, slotsTaken: 0, isOpen: true, rent: 3200}
      const rooms = [
        {...baseRoom, id: 'garden', name: 'Garden Room', moveInCosts: {advance: 3200, deposit: 1500, fees: 250.5}},
        {...baseRoom, id: 'full', name: 'Full Room', slotsTaken: 1, rent: 2000},
        {...baseRoom, id: 'closed', name: 'Closed Room', isOpen: false, rent: 1500},
      ]
      data.listings = [{...sample, id: 'demo-stay', name: 'Demo Stay', rooms, price: 1500, priceMax: 3200,
                        totalRooms: 3, availableRooms: 1, availableSlots: 1}]
      data.reservations = []
      localStorage.setItem('roomease.data.v3', JSON.stringify(data))
    }""")
    house = base + "boarder/rooms/demo-stay"
    card = boarder.locator("#reservation")
    for path, reason in [("/full", "All beds in this room are taken"), ("/closed", "paused requests"),
                         ("?room=full", "All beds in this room are taken")]:
        boarder.goto(house + path)
        expect(card).to_contain_text(reason)
        expect(card.locator(".cost-lines dd").last).to_have_text("Ask landlord")
        expect(card.locator('button[type="submit"]:enabled')).to_have_count(0)

    # Only in this disposable Vite page, delay the first create and let it fail.
    # The normal DataContext handles retry, storage synchronization and all other calls.
    def with_delayed_request(route):
        response = route.fetch()
        source = response.text()
        call = "requestReservation(user, details)"
        assert call in source, "Check Vite demo reservation adapter"
        route.fulfill(response=response, body=source.replace(call, f"window.delayRequest?.() ?? {call}", 1))

    boarder.route("**/src/context/DataContext.jsx*", with_delayed_request)
    landlord = demo_tab("Landlord")
    landlord.goto(base + "landlord/reservations")
    rows = landlord.locator(".request-list article")
    reason = "The room needs repairs before move-in."
    for attempt, decision in enumerate(("Declined", "Approved"), 1):
        print(width, "Checking", decision, flush=True)
        boarder.goto(house + "?room=garden")
        expect(card.locator(".cost-lines dd").last).to_have_text("₱4,950.50")
        if width < 768:
            boarder.locator(".mobile-reservation-bar a").tap()
            expect(boarder.locator("#booking-heading")).to_be_focused()
            expect(boarder.locator(".mobile-reservation-bar")).to_be_hidden()
        card.evaluate("el => el.scrollIntoView()")
        field = boarder.locator("#move-in")
        today = date.fromisoformat(field.get_attribute("min"))
        target = today + timedelta(days=attempt * 7)
        display_date = target.strftime("%b %-d, %Y")
        submit = card.locator("button[type=submit]")
        field.fill((today - timedelta(days=1)).isoformat())
        submit.click()
        expect(field).to_be_focused()
        expect(field).to_have_attribute("aria-invalid", "true")
        expect(boarder.locator("#move-in-error")).to_contain_text("past")
        expect(rows).to_have_count(0)
        field.fill(target.isoformat())
        expect(field).to_have_attribute("aria-invalid", "false")
        if output and attempt == 1:
            boarder.evaluate("document.fonts.ready")
            card.evaluate("el => { el.scrollTop = 0; el.scrollIntoView() }")
            boarder.screenshot(path=output / f"booking-{width}.png")
        # Two same-turn submits must still produce a single request.
        if attempt == 1:
            boarder.evaluate("""() => {
                window.sends = 0
                window.delayRequest = () => new Promise(resolve => {
                    window.sends++
                    window.failRequest = () => resolve({ok: false, error: 'Demo save failed. Try again.'})
                })
            }""")
            submit.evaluate("button => { const form = button.form; form.requestSubmit(); form.requestSubmit() }")
            expect(submit).to_have_attribute("aria-busy", "true")
            expect(submit).to_be_disabled()
            assert boarder.evaluate("window.sends") == 1
            boarder.evaluate("() => { delete window.delayRequest; window.failRequest() }")
            expect(card).to_contain_text("Demo save failed")
            expect(field).to_have_value(target.isoformat())
            expect(submit).to_be_enabled()
            expect(rows).to_have_count(0)
        submit.click()
        expect(rows).to_have_count(1)
        rows.get_by_role("button", name="View request", exact=False).click()
        dialog = landlord.get_by_role("dialog")
        for detail in ("Garden Room", display_date, "₱3,200", "₱4,950.50"):
            expect(card).to_contain_text(detail)
            expect(dialog).to_contain_text(detail)
        if decision == "Declined":
            dialog.get_by_role("button", name="Decline", exact=True).click()
            dialog.locator("#decline-note").fill(reason)
            dialog.get_by_role("button", name="Decline request", exact=True).click()
        else:
            dialog.get_by_role("button", name="Approve", exact=True).click()
        expect(dialog).to_have_count(0)
        expect(rows).to_have_count(0)
        boarder.goto(base + "boarder/reservations")
        records = boarder.locator(".reservation-record")
        expect(records).to_have_count(attempt)
        receipt = records.filter(has_text=display_date)
        expect(receipt).to_have_count(1)
        for detail in (decision, "Garden Room", "₱3,200", "₱4,950.50"):
            expect(receipt).to_contain_text(detail)
        if decision == "Declined":
            expect(receipt).to_contain_text(reason)
        print(width, decision, display_date, "Garden Room, ₱3,200/month, ₱4,950.50 due", flush=True)
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    output = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    if output:
        output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        for width in (390, 1440):
            check_journey(browser, sys.argv[1].rstrip("/") + "/", width, output)
        browser.close()
