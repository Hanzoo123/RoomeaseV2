"""Run with bash tests/run-account-security.sh --signup-ui on a disposable database."""
from contextlib import contextmanager
import json
import os
import re
import secrets
import shutil
import subprocess
import sys

from playwright.sync_api import expect, sync_playwright


@contextmanager
def vite(use_api):
    env = dict(os.environ, VITE_USE_API="true" if use_api else "false")
    start = """
      import { createServer } from 'vite'
      const server = await createServer({
        logLevel: 'error',
        server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
      })
      await server.listen()
      console.log(server.resolvedUrls.local[0])
    """
    with subprocess.Popen(["node", "--input-type=module", "-e", start], env=env,
                          stdout=subprocess.PIPE, text=True) as process:
        try:
            url = process.stdout.readline().strip()
            assert re.fullmatch(r"http://127\.0\.0\.1:\d+/", url), "Expected local Vite URL"
            yield url
        finally:
            process.terminate()


def mailbox_code(address):
    messages = subprocess.check_output(["docker", "exec", sys.argv[1], "cat", "/tmp/qa-mail"], text=True)
    for line in reversed(messages.splitlines()):
        to, subject, text = json.loads(line)
        if to == address and subject == "Confirm your RoomEase signup":
            return re.search(r"\b\d{6}\b", text).group()
    raise AssertionError("Missing signup mail")


def signup(browser, base, role, width, use_api=True):
    errors = []
    page = browser.new_page(viewport={"width": width, "height": 844}, reduced_motion="reduce")
    page.set_default_timeout(15000)
    page.route("https://**", lambda route: route.abort())
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "signup")
    page.get_by_role("tab", name=role.title()).click()
    email = f"signup-{role}@example.test"
    password = "Example#2" + secrets.token_hex(16)
    for key, value in {"name": "Signup Test", "email": email, "phone": "09171234567",
                       "password": password, "confirm": password}.items():
        page.locator("#" + key).fill(value)
    page.locator("#agree").check()
    submit = page.get_by_role("button", name=f"Create {role.title()} account")
    if use_api:
        with page.expect_response("**/auth/register-code") as sent:
            page.get_by_role("button", name="Email me a sign-up code").click()
        assert sent.value.json() == {"ok": True, "data": None}
        expect(page.get_by_text("Resend code in", exact=False)).to_be_disabled()
        expect(page.locator("#signup-instructions")).to_contain_text(email)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        code = page.locator("#signup-code")
        expect(code).to_be_focused()
        page.locator("#email").fill("new@example.test")
        expect(code).to_have_count(0)
        page.locator("#email").fill(email)
        code.fill("000000")
        submit.click()
        expect(page.get_by_text("Incorrect sign-up code.", exact=False)).to_be_visible()
        if role == "boarder":
            # Let the server's real one-minute resend cooldown elapse.
            resend = page.get_by_role("button", name="Send a new code")
            expect(resend).to_be_enabled(timeout=75000)
            with page.expect_response("**/auth/register-code") as resent:
                resend.click()
            assert resent.value.status == 200
            expect(code).to_have_value("")
            expect(page.locator("#password")).to_have_value(password)
        code.fill(mailbox_code(email))
        with page.expect_response("**/auth/register") as saved:
            submit.click()
        assert saved.value.status == 201 and saved.value.json()["data"]["user"]["role"] == role
    else:
        expect(page.locator("#signup-code")).to_have_count(0)
        submit.click()
    expect(page).to_have_url(base + role)
    expect(page.locator(".overview h1")).to_be_visible(timeout=15000)
    assert not errors, errors
    page.close()
    print("PASS", role, "verified signup" if use_api else "offline demo signup", width)


if __name__ == "__main__":
    assert re.fullmatch(r"[0-9a-f]{64}", sys.argv[1])
    assert re.fullmatch(r"http://127\.0\.0\.1:\d+/", os.environ["ROOMEASE_WAMP_URL"])
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        with vite(True) as base:
            signup(browser, base, "boarder", 390)
            signup(browser, base, "landlord", 1440)
        with vite(False) as base:
            signup(browser, base, "boarder", 390, use_api=False)
        browser.close()
