"""Run with Python Playwright against VITE_USE_API=false npm run dev.

python3 tests/dashboard-overview.py http://localhost:5173
"""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def sign_in(context, base, role, name, errors):
    # Two tabs share the browser-only demo listings and keep independent sessions.
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(12000)
    page.goto(base + "login")
    page.locator("li").filter(has_text=name).get_by_role("button", name="Use").click()
    page.locator("#remember").uncheck()
    page.get_by_role("button", name="Sign in as " + role.title()).click()
    expect(page).to_have_url(base + role)
    expect(page.locator(".overview h1")).to_contain_text(name.split()[0])
    page.evaluate("document.fonts.ready")
    return page


def check_mobile_shortcuts(page, role):
    section, label, choice = (
        ("Discover", "Filter rooms", "Saved") if role == "boarder"
        else ("Requests", "Filter recent requests", "Pending")
    )
    group = page.get_by_role("group", name=label)
    for motion in ("no-preference", "reduce"):
        page.emulate_media(reduced_motion=motion)
        page.evaluate("window.scrollTo({top: 0, behavior: 'instant'})")
        page.locator(".overview-jumps").get_by_role("button", name=section).click()
        target = page.locator("#" + section.lower())
        expect(target).to_be_focused()
        page.wait_for_function("""id => {
            const y = document.getElementById(id).getBoundingClientRect().top
            return y >= document.querySelector('.topbar').getBoundingClientRect().bottom && y < 105
        }""", arg=section.lower())
        expect(group).to_have_attribute("data-slider-ready", "")
        animated = group.evaluate("""el => getComputedStyle(el, '::before')
            .transitionProperty.includes('transform')""")
        assert animated == (motion == "no-preference")
        for name in (choice, "All"):
            button = group.get_by_role("button", name=name, exact=True)
            button.click()
            expect(button).to_have_attribute("aria-pressed", "true")
            expect(group.locator('[aria-pressed="true"]')).to_have_count(1)
            page.wait_for_function("""label => {
                const group = document.querySelector('[aria-label="' + label + '"]')
                const active = group.querySelector('[aria-pressed=true]')
                const x = new DOMMatrix(getComputedStyle(group, '::before').transform).m41
                return Math.abs(x - active.offsetLeft) < 2
            }""", arg=label)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_layout(page, base, role, action, path):
    metrics = page.locator(".overview-metrics > *")
    expect(metrics).to_have_count(4)
    expect(metrics.first).to_have_css("background-color", "rgb(255, 255, 255)")
    expect(page.locator(".overview-split").first).to_be_visible()
    topbar = page.locator(".topbar")
    expect(topbar.get_by_role("link", name=action)).to_have_attribute("href", f"/{role}/{path}")
    expect(page.locator(".overview h1")).to_have_css("color", "rgb(23, 32, 51)")

    for width in (320, 390, 575, 768, 920, 921, 991, 992, 1200, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        expect(page.locator(".app-sidebar:visible")).to_have_count(int(width >= 992))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (role, width)

    page.get_by_role("button", name="Switch to dark mode").click()
    expect(page.locator("html")).to_have_attribute("data-mode", "dark")
    expect(metrics.first).not_to_have_css("background-color", "rgb(255, 255, 255)")
    page.get_by_role("button", name="Switch to light mode").click()
    expect(metrics.first).to_have_css("background-color", "rgb(255, 255, 255)")

    page.set_viewport_size({"width": 390, "height": 844})
    check_mobile_shortcuts(page, role)
    account = page.locator('button[aria-label^="Account menu"]')
    account.click()
    expect(page.get_by_role("menuitem", name="Log out")).to_be_visible()
    page.keyboard.press("Escape")
    expect(account).to_have_attribute("aria-expanded", "false")
    expect(account).to_be_focused()
    page.get_by_role("button", name="Open menu").click()
    drawer = page.locator(".app-drawer")
    expect(drawer.locator('.workspace-account, .sidebar-etch, a[href$="/settings"]')).to_have_count(0)
    expect(drawer.locator(".sidebar-link.active")).to_have_attribute("href", "/" + role)
    drawer.locator(f'a[href="/{role}/messages"]').click()
    expect(page).to_have_url(base + role + "/messages")
    expect(drawer).not_to_be_visible()
    expect(page.locator(".conversation-item").first).to_be_visible()
    page.evaluate("document.activeViewTransition?.finished")
    page.go_back()
    expect(metrics.first).to_be_visible()


def check_search(landlord, base):
    search = landlord.locator(".topbar input[type=search]")
    landlord.keyboard.press("Control+k")
    expect(search).to_be_focused()
    search.fill("Sunrise")
    search.press("Enter")
    expect(landlord).to_have_url(base + "landlord/listings?q=Sunrise")
    names = landlord.locator("main article h3")
    expect(names).to_have_text(["Sunrise Boarding House"])
    landlord.get_by_role("link", name="Clear search").click()
    expect(landlord).to_have_url(base + "landlord/listings")
    expect(search).to_have_value("")
    expect(names).to_have_count(3)
    landlord.goto(base + "landlord")
    expect(landlord.locator(".overview")).to_be_visible()


def check_reservation(boarder, landlord):
    # Maria's pending request should turn into a move-in without reloading her tab.
    expect(boarder.get_by_role("link", name="View reservation", exact=True)).to_be_visible()
    boarder.get_by_role("button", name="Show evening").click()
    expect(boarder.get_by_role("button", name="Show daytime")).to_have_attribute("aria-pressed", "true")
    boarder.get_by_role("button", name="Saved", exact=True).click()
    expect(boarder.get_by_role("button", name="Saved", exact=True)).to_have_attribute("aria-pressed", "true")
    period = landlord.get_by_role("button", name="30D", exact=True)
    period.click()
    expect(period).to_have_attribute("aria-pressed", "true")
    with landlord.expect_download() as export:
        landlord.get_by_role("link", name="Export CSV").click()
    rows = export.value.path().read_text(encoding="utf-8-sig").splitlines()
    assert len(rows) == 31 and rows[0] == "Period,Requests"
    assert sum(int(row.split(",")[1]) for row in rows[1:]) > 0
    landlord.get_by_role("button", name="Pending", exact=True).click()
    request = landlord.get_by_role("button", name="View request from Maria Santos")
    request.click()
    dialog = landlord.get_by_role("dialog")
    expect(dialog).to_contain_text("Sunrise Boarding House")
    dialog.get_by_role("button", name="Approve", exact=True).click()
    expect(dialog).not_to_be_visible()
    expect(request).to_have_count(0)
    landlord.get_by_role("button", name="Approved", exact=True).click()
    expect(request).to_be_visible()
    landlord.get_by_label("Stay status").select_option("reserved")
    landlord.get_by_text("View breakdown").click()
    expect(landlord.locator(".lo-rent details")).to_contain_text("Maria Santos")
    expect(boarder.locator(".overview-metrics")).to_contain_text("₱3,000")
    task = boarder.get_by_role("button", name="Pack a valid ID")
    task.click()
    expect(task).to_have_attribute("aria-pressed", "true")
    expect(boarder.locator(".workspace-summary").first).to_contain_text("25%")
    boarder.reload()
    expect(task).to_have_attribute("aria-pressed", "true")


def check_listing_spacing(page):
    # Reproduce the empty queue after the reservation flow in this isolated demo.
    page.evaluate("""() => {
        const key = 'roomease.data.v3', data = JSON.parse(localStorage.getItem(key))
        data.reservations = data.reservations.filter(item => item.status !== 'Pending')
        data.conversations = []
        data.listings = data.listings.filter(item => item.approval === 'Approved')
        localStorage.setItem(key, JSON.stringify(data))
    }""")
    page.reload(wait_until="domcontentloaded")
    expect(page.locator(".lo-clear")).to_be_visible()
    expect(page.locator(".lo-property")).to_have_count(2)
    for width in (320, 390, 768, 992, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        gap = page.evaluate("""() => document.querySelector('#updates + section').getBoundingClientRect().top
            - document.querySelector('.lo-clear').getBoundingClientRect().bottom""")
        assert gap >= 12, (width, gap)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_dashboards(browser, base):
    errors = []
    context = browser.new_context(viewport={"width": 1440, "height": 900},
                                  color_scheme="light", reduced_motion="reduce")
    # This test approves a request locally. Never send decisions to a PHP server.
    context.route("**/backend/**", lambda route: route.abort())
    boarder = sign_in(context, base, "boarder", "Maria Santos", errors)
    check_layout(boarder, base, "boarder", "Find rooms", "browse")
    landlord = sign_in(context, base, "landlord", "Juan Dela Cruz", errors)
    check_layout(landlord, base, "landlord", "Add listing", "add-listing")
    check_search(landlord, base)
    picker = landlord.get_by_role("combobox", name="Room status by property", exact=True)
    picker.press("Enter")
    picker.press("End")
    picker.press("Escape")
    expect(picker).to_have_attribute("aria-expanded", "false")
    expect(picker).to_contain_text("Sunrise Boarding House")
    picker.click()
    landlord.get_by_role("option", name="City View Boarding House", exact=True).click()
    expect(landlord.locator(".room-map a")).to_have_count(4)
    landlord.get_by_label("Search reservation requests").fill("Maria")
    expect(landlord.locator("button.lo-row")).to_have_count(1)
    landlord.locator(".room-map a").nth(1).click()
    expect(landlord.locator(".room-box[aria-current=location]")).to_have_id("inventory-city-view-r2")
    landlord.goto(base + "landlord")
    check_reservation(boarder, landlord)
    check_listing_spacing(landlord)
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check_dashboards(chromium, sys.argv[1].rstrip("/") + "/")
        chromium.close()
        print("Dashboard overview checks passed")
