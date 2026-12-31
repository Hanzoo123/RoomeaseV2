"""Verify public site motion choreography, gliding nav, spotlight cards, review reel, and reduced-motion fallbacks."""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def check_animated(browser, base):
    page = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(15000)
    page.route("https://*.tile.openstreetmap.org/**", lambda route: route.abort())

    page.goto(base, wait_until="domcontentloaded")
    hero_line = page.locator(".home-hero h1 .line-rise").first
    hero_image = page.locator(".home-hero .hero-image")
    expect(hero_line).to_be_visible()
    expect(page.locator(".home-pulse dd").first).to_be_visible()
    expect(hero_line).to_have_css("animation-name", "line-mask-rise")
    expect(hero_image).to_have_css("animation-name", "hero-lens-settle")
    page.evaluate("""() => Promise.all(
        document.querySelector('.home-hero h1 .line-rise').getAnimations().map(a => a.finished)
    )""")
    expect(hero_line).to_have_css("transform", "none")
    expect(hero_line).to_have_css("opacity", "1")

    # Gliding navigation highlight tracks pointer across desktop nav links.
    nav = page.locator("ul.site-nav")
    home_link = nav.get_by_role("link", name="Home", exact=True)
    about_link = nav.get_by_role("link", name="About Us", exact=True)
    home_link.hover()
    x1 = nav.evaluate("el => parseFloat(el.style.getPropertyValue('--nav-pill-x'))")
    assert nav.evaluate("el => el.style.getPropertyValue('--nav-pill-o')") == "1"
    about_link.hover()
    x2 = nav.evaluate("el => parseFloat(el.style.getPropertyValue('--nav-pill-x'))")
    assert x2 > x1, (x1, x2)

    # Fine-pointer card spotlight writes coordinates onto hovered cards.
    card = page.locator(".featured-card").first
    card.scroll_into_view_if_needed()
    box = card.bounding_box()
    page.mouse.move(box["x"] + 60, box["y"] + 50)
    page.wait_for_function("() => document.querySelector('.featured-card').style.getPropertyValue('--spot-x') !== ''")

    step_card = page.locator(".home-step-card").first
    step_card.scroll_into_view_if_needed()
    step_box = step_card.bounding_box()
    page.mouse.move(step_box["x"] + 60, step_box["y"] + 50)
    page.wait_for_function("() => document.querySelector('.home-step-card').style.getPropertyValue('--spot-x') !== ''")

    benefit_card = page.locator(".home-benefit-card").first
    benefit_card.scroll_into_view_if_needed()
    benefit_box = benefit_card.bounding_box()
    page.mouse.move(benefit_box["x"] + 50, benefit_box["y"] + 40)
    page.wait_for_function("() => document.querySelector('.home-benefit-card').style.getPropertyValue('--spot-x') !== ''")

    # Scroll through the page and verify below-the-fold reveals fire and leave zero pending items.
    for step in range(1, 13):
        page.evaluate(f"window.scrollTo(0, document.body.scrollHeight * {step} / 12)")
        page.wait_for_timeout(120)
    assert page.locator(".is-pending").count() == 0
    assert page.locator(".is-in").count() > 0
    expect(page.locator("#why-roomease")).to_be_visible()
    expect(page.locator("#reinforce")).to_be_visible()
    expect(page.locator("#boarder-reviews .home-story-card").first).to_be_visible()
    expect(page.locator("#for-landlords")).to_be_visible()

    # Landing FAQ accordion toggles aria-expanded and reveals answer cleanly.
    faq_buttons = page.locator("#home-faq .home-faq-item button")
    expect(faq_buttons.nth(0)).to_have_attribute("aria-expanded", "true")
    expect(faq_buttons.nth(1)).to_have_attribute("aria-expanded", "false")
    faq_buttons.nth(1).click()
    expect(faq_buttons.nth(1)).to_have_attribute("aria-expanded", "true")
    expect(faq_buttons.nth(0)).to_have_attribute("aria-expanded", "false")

    # ReviewSpotlight directional controls and WCAG 2.2.2 pause toggle.
    reviews = page.locator("#reviews")
    reviews.scroll_into_view_if_needed()
    pause_btn = reviews.get_by_role("button", name="Pause review rotation")
    if pause_btn.count():
        # Move pointer away from the review panel so hover-hold doesn't pause it first.
        page.mouse.move(10, 10)
        expect(reviews.locator(".featured-review-track > span")).to_have_class("is-running")
        pause_btn.click()
        resume_btn = reviews.get_by_role("button", name="Resume review rotation")
        expect(resume_btn).to_have_attribute("aria-pressed", "true")
        expect(reviews.locator(".featured-review-track > span")).not_to_have_class("is-running")
        reviews.get_by_role("button", name="Previous review").click()
        expect(reviews.locator(".featured-quotes")).to_have_attribute("data-dir", "-1")

    # Inner pages: architectural photo curtain reveals and About role-tab step animation.
    page.goto(base + "about", wait_until="domcontentloaded")
    expect(page.locator(".site-banner h1 .line-rise")).to_be_visible()
    page.get_by_role("tab", name="For landlords").click()
    expect(page.locator("#steps-landlord")).to_be_visible()
    for step in range(1, 5):
        page.evaluate(f"window.scrollTo(0, document.body.scrollHeight * {step} / 4)")
        page.wait_for_timeout(100)
    assert page.locator(".is-pending").count() == 0
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    page.close()


def check_reduced(browser, base):
    page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    page.goto(base, wait_until="domcontentloaded")
    expect(page.locator(".home-hero h1")).to_be_visible()
    assert page.locator(".is-pending").count() == 0
    reviews = page.locator("#reviews")
    if reviews.locator(".featured-review-track > span").count():
        expect(reviews.locator(".featured-review-track > span")).not_to_have_class("is-running")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.close()


if __name__ == "__main__":
    target = sys.argv[1].rstrip("/") + "/"
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which("chromium"))
        check_animated(chromium, target)
        check_reduced(chromium, target)
        chromium.close()
        print("PASS site motion choreography and reduced-motion checks")
