"""Run against the Vite demo with python3 tests/workspace-reports.py http://localhost:3000."""
import csv
import shutil
import sys
from collections import Counter
from datetime import date, timedelta

from playwright.sync_api import expect, sync_playwright


def expected_periods(today, label):
    if label == '30D':
        return [(today - timedelta(days=i)).isoformat() for i in reversed(range(30))]
    months = today.year * 12 + today.month - 1
    return [f'{i // 12}-{i % 12 + 1:02d}' for i in range(months - int(label[:-1]) + 1, months + 1)]


def check_downloads(page, requests, by_status):
    today = date.fromisoformat(page.evaluate("new Date().toLocaleDateString('en-CA')"))
    for label in ('12M', '6M', '30D'):
        button = page.get_by_role('button', name=label, exact=True)
        button.click()
        expect(button).to_have_attribute('aria-pressed', 'true')
        with page.expect_download() as download:
            page.get_by_role('link', name='Export CSV').click()
        keys = expected_periods(today, label)
        assert download.value.suggested_filename == f'requests-{keys[0]}-to-{keys[-1]}.csv'
        with download.value.path().open(encoding='utf-8-sig') as file:
            rows = list(csv.reader(file))
        statuses = ['Approved', 'Pending', 'Declined', 'Cancelled'] if by_status else []
        assert rows[0] == ['Period', 'Requests', *statuses]
        assert [row[0] for row in rows[1:]] == keys
        for key, *counts in rows[1:]:
            expected = Counter(r['status'] for r in requests if r['date'].startswith(key))
            assert list(map(int, counts)) == [sum(expected.values()), *(expected[s] for s in statuses)]
        total = sum(int(row[1]) for row in rows[1:])
        expect(page.locator('.report-total strong' if by_status else '.lo-plot .lo-value')).to_have_text(str(total))


def check_reports(browser, base):
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, color_scheme='light', reduced_motion='reduce')
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/backend/**', lambda route: route.abort())
    page.add_init_script("sessionStorage.setItem('roomease.session', JSON.stringify({userId:'u-landlord-1'}))")
    page.goto(base + 'landlord')
    page.locator('.lo-plot').wait_for()
    data = page.evaluate("JSON.parse(localStorage.getItem('roomease.data.v3'))")
    ids = [listing['id'] for listing in data['listings'] if listing['ownerId'] == 'u-landlord-1']
    requests = [r for r in data['reservations'] if r['listingId'] in ids]
    check_downloads(page, requests, False)
    page.goto(base + 'landlord/analytics')
    page.locator('.report-total').wait_for()
    expect(page.locator('.overview-metric').last).to_contain_text('₱9,000')
    check_downloads(page, requests, True)
    for mode in ('light', 'dark'):
        if mode == 'dark':
            page.get_by_role('button', name='Switch to dark mode').click()
        for width in (320, 390, 768, 991, 992, 1440):
            page.set_viewport_size({'width': width, 'height': 850})
            page.wait_for_function('document.documentElement.scrollWidth <= innerWidth', timeout=3000)
            expect(page.locator('.report-performance tbody tr')).to_have_count(3)
    page.set_viewport_size({'width': 320, 'height': 850})
    page.get_by_role("combobox", name="Filter analytics by property", exact=True).click()
    page.get_by_role("option", name="Sunrise Boarding House", exact=True).click()
    expect(page.locator('.overview-metric').last).to_contain_text('₱3,000')
    expect(page.locator('.report-performance tbody tr')).to_have_count(1)
    check_downloads(page, [r for r in requests if r['listingId'] == 'sunrise'], True)
    for chart in page.locator('.report-card').all():
        chart.get_by_role('button', name='Show table').click()
        expect(chart.locator('tbody tr').first).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        chart.get_by_role('button', name='Show chart').click()
    page.evaluate("""() => {
      const key = 'roomease.data.v3', state = JSON.parse(localStorage.getItem(key))
      state.reservations = []
      state.listings[0].name = 'BoardingHouse'.repeat(12)
      localStorage.setItem(key, JSON.stringify(state))
    }""")
    page.reload()
    expect(page.get_by_text('No requests in this period.')).to_be_visible()
    expect(page.get_by_text('No tracked rent yet')).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        chromium = pw.chromium.launch(executable_path=shutil.which('chromium'))
        check_reports(chromium, sys.argv[1].rstrip('/') + '/')
        chromium.close()
    print('Report checks passed')
