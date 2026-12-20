import re, shutil, sys, zipfile, csv, io
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright,expect
base=sys.argv[1]
assert re.fullmatch('http://127.0.0.1:[0-9]+',base)
url=base+'/backend/admin/'
def run(browser):
    for role in ('admin','superadmin'):
        page=browser.new_page(viewport={'width':1440,'height':940},accept_downloads=True)
        page.set_default_timeout(9000)
        page.route('https://**',lambda route: route.abort())
        login=page.goto(url,wait_until='domcontentloaded')
        assert login.headers.get('x-content-type-options')=='nosniff'
        assert login.headers.get('x-frame-options')=='SAMEORIGIN'
        assert login.headers.get('referrer-policy')=='same-origin'
        page.locator('[name="login_id"]').fill(role)
        page.locator('[name="password"]').fill(role.title()+'#2026')
        page.get_by_role("button", name="Sign In").click()
        expect(page.locator('.app-sidebar')).to_be_visible()
        activity='dashboard.php?page=activity'
        expect(page.locator('.app-sidebar a[href="'+activity+'"]')).to_have_count(int(role=='superadmin'))
        response=page.goto(url+activity, wait_until='domcontentloaded')
        assert response.status==(403 if role=='admin' else 200),response.status
        print('PASS',role,'Activity menu and documented access decision',response.status,flush=True)
        with page.expect_response(lambda result: result.url.endswith('/plugins/jszip/jszip.min.js?v=3.10.1')) as jszip:
            r=page.goto(url+'dashboard.php?page=reports',wait_until='domcontentloaded')
        assert jszip.value.ok
        assert page.evaluate("window.JSZip.version") == '3.10.1'
        assert r.status==200
        expect(page.locator('#example1 tbody tr').first).to_be_visible()
        if role=='admin':
            print('PASS admin session retained after role check and login response headers set',flush=True)
            for extension in ['excel','csv']:
                page.locator('.buttons-collection').filter(has_text='Export').first.click()
                with page.expect_download(timeout=12000) as dl:
                    page.locator('.buttons-'+extension).first.click()
                path=dl.value.path()
                if extension=='excel':
                    with zipfile.ZipFile(path) as z:
                        assert z.testzip() is None
                        ET.fromstring(z.read("xl/workbook.xml"))
                        sheet=ET.fromstring(z.read("xl/worksheets/sheet1.xml"))
                        assert len(sheet.findall('.//{*}row'))>2
                        assert 'Boarding house' in ''.join(sheet.itertext())
                        assert any("QA Export" in (el.text or '') for el in sheet.iter())
                        assert len(sheet.findall('.//{*}f'))==0
                        print('PASS XLSX archive, workbook, populated sheet, literal test marker and no formula cells',flush=True)
                else:
                    rows=list(csv.reader(io.StringIO(path.read_text(encoding='utf-8-sig'))))
                    assert any(cell.startswith("'+QA Export") for row in rows for cell in row)
                    print('PASS CSV text marker with leading plus is escaped',flush=True)
        page.close()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium'))
    run(b)
    b.close()
