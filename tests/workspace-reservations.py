"""Run against VITE_USE_API=false with python3 tests/workspace-reservations.py http://localhost:3000."""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def session(context, base, role, errors):
    page = context.new_page()
    page.set_default_timeout(12000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("sessionStorage.setItem('roomease.session', JSON.stringify({userId:'u-" + role + "-1'}))")
    page.goto(base + role + "/reservations")
    page.locator("main article").first.wait_for()
    return page


def check_widths(page):
    page.evaluate("document.fonts.ready")
    for width in (1440, 992, 991, 768, 390, 320):
        page.set_viewport_size({"width": width, "height": 844})
        page.wait_for_function("w => innerWidth === w && document.documentElement.scrollWidth <= w", arg=width, timeout=2500)


def check(browser, base):
    errors = []
    for action in ("Approve", "Decline", "Cancel"):
        context = browser.new_context(color_scheme="light" if action == "Approve" else "dark", reduced_motion="reduce")
        context.route("**/backend/**", lambda route: route.abort())
        boarder = session(context, base, "boarder", errors)
        # Use an exact recorded total and a changed current price in both sessions.
        boarder.evaluate("""() => {
            const key = 'roomease.data.v3', data = JSON.parse(localStorage.getItem(key))
            Object.assign(data.reservations.find(r => r.id === 'r-105'), {
                hasSnapshot: true, currentRent: 3850, moveInCosts: {advance: 3000, deposit: 2500, fees: 50}
            })
            localStorage.setItem(key, JSON.stringify(data))
        }""")
        boarder.reload()
        landlord = session(context, base, "landlord", errors)
        pending = boarder.locator("#reservation-r-105")
        expect(pending).to_contain_text("Requested move-in")
        expect(boarder.locator("#reservation-r-090")).to_contain_text("Stay completed")
        check_widths(boarder)
        check_widths(landlord)
        landlord.get_by_role("combobox", name="Property", exact=True).click()
        landlord.get_by_role("option", name="Sunrise Boarding House", exact=True).click()
        expect(landlord.locator(".request-list article")).to_have_count(1)
        review = landlord.get_by_role("button", name="View request from Maria Santos")
        review.click()
        dialog = landlord.get_by_role("dialog")
        for view in (pending, dialog):
            for text in ("Sunrise Boarding House", "Room 1", "₱3,000", "₱3,850", "₱5,550"):
                expect(view).to_contain_text(text)
        assert dialog.evaluate("el => el.scrollWidth <= el.clientWidth")
        if action == "Cancel":
            landlord.keyboard.press("Escape")
            expect(review).to_be_focused()
            cancel = pending.get_by_role("button", name="Cancel request")
            cancel.click()
            boarder.get_by_role("button", name="Keep request").click()
            expect(cancel).to_be_focused()
            cancel.click()
            boarder.get_by_role("dialog").get_by_role("button", name="Cancel request").click()
            expect(pending).to_contain_text("Cancelled")
            expect(review).to_have_count(0)
        elif action == "Decline":
            dialog.get_by_role("button", name="Decline", exact=True).click()
            dialog.get_by_label("Reason shown to the boarder").fill("Please arrange a visit.")
            dialog.get_by_role("button", name="Decline request").click()
            expect(pending).to_contain_text("Please arrange a visit.")
            expect(pending).to_contain_text("Declined")
        else:
            dialog.get_by_role("button", name="Approve", exact=True).click()
            expect(pending).to_contain_text("Bed reserved")
            expect(pending).to_contain_text("Planned move-in")
            pending.get_by_role("link", name="My Room").click()
            room = boarder.locator(".assignment")
            expect(room).to_contain_text("₱5,550")
            expect(room).to_contain_text("₱3,000")
            check_widths(boarder)
            step = room.get_by_role("button", name="Pack a valid ID")
            step.click()
            expect(step).to_have_attribute("aria-pressed", "true")
            boarder.goto(base + "boarder")
            expect(boarder.get_by_role("button", name="Pack a valid ID")).to_have_attribute("aria-pressed", "true")
        if action == "Approve":
            # A legacy approval without a recorded bed hold ages out of the active stay.
            boarder.evaluate("""() => {
                const key = 'roomease.data.v3', data = JSON.parse(localStorage.getItem(key))
                Object.assign(data.reservations.find(r => r.id === 'r-105'), {stayStatus: null, moveIn: '2020-01-01'})
                localStorage.setItem(key, JSON.stringify(data))
            }""")
            boarder.goto(base + "boarder/reservations")
            expect(pending).to_contain_text("This approval is in your reservation history.")
            expect(pending.get_by_role("link", name="My Room")).to_have_count(0)
        assert not errors, errors
        context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check(chromium, sys.argv[1].rstrip("/") + "/")
        chromium.close()
        print("Reservation and stay checks passed")
