"""Offline release checks. Run from the project root after npm run build."""
import runpy
import subprocess
from ftplib import error_perm
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import MagicMock, patch

release = runpy.run_path('.github/deploy.py')
manifest = release['manifest']
files = manifest('dist')
assert list(files)[-3:] == ['page-routes.json', 'dist/index.html', 'index.php']
assert {'backend/lib/listing-photo.php', 'backend/admin/listing-photo.php',
        'backend/admin/includes/session.php', 'backend/admin/includes/reauth.php',
        'backend/admin/plugins/jszip/jszip.min.js'} <= files.keys()
assert 'RewriteRule ^backend/uploads/listings' in Path('.htaccess').read_text()
assert {'dist/fonts/Cormorant-OFL.txt', 'backend/lib/status-page.php', *release['LICENSES']} <= files.keys()
for target in files:
    assert not set(Path(target).parts) & {'config', 'uploads', 'logs', 'tools', 'backups', '.env'}
    assert not target.endswith('.sql')

with TemporaryDirectory() as folder:
    Path(folder, 'index.html').touch()
    for name in ['unexpected.php', 'dump.sql', 'credentials.txt']:
        path = Path(folder, name)
        path.touch()
        try:
            manifest(folder)
        except ValueError as exc:
            assert 'Unexpected frontend file' in str(exc)
        else:
            raise AssertionError(name)
        path.unlink()


class Server:
    def __init__(self, rules=None):
        self.rules = rules
        self.uploads = []

    def cwd(self, folder):
        self.folder = folder

    def nlst(self):
        return ['index.html'] if self.folder == '/htdocs/dist' else ['index.php', 'backend', 'dist']

    def retrbinary(self, command, receive):
        assert self.folder == '/htdocs' and command == 'RETR .htaccess'
        if self.rules is None:
            raise error_perm('550 Unavailable')
        receive(self.rules)

    def storbinary(self, command, stream):
        assert self.folder == '/htdocs'
        self.uploads.append(command.removeprefix('STOR '))


old = subprocess.check_output(['git', 'show', '6328c958e66cb3617e87aa2b2e2c8c5942b6ad9e:.htaccess'])
server = Server(old)
release['deploy'](server, '/htdocs', files, False)
assert not server.uploads
release['deploy'](server, '/htdocs', files, True)
assert server.uploads == [*files, '.htaccess']
tailwind = subprocess.check_output(['git', 'show', 'e6d5ce99bbbf6141b1ac673149ca9cc58fd5909c:.htaccess'])
server = Server(tailwind)
server.cwd('/htdocs')
release['refresh_rules'](server)
assert server.uploads == ['.htaccess']
for rules in [None, old + b'# Customized', Path('.htaccess').read_bytes()]:
    server = Server(rules)
    server.cwd("/htdocs")
    release['refresh_rules'](server)
    assert not server.uploads
print('PASS release order, exclusions, dry run, stock rewrite upgrade and hosting overrides')

# Drops across several different files must not exhaust one file's retries.
def simulate(responses, expected, failure=None):
    session = MagicMock()
    session.__enter__.return_value = session
    session.nlst.side_effect = [['backend', 'dist', 'index.php'], ['index.html']] * len(responses)
    session.storbinary.side_effect = responses
    session.retrbinary.side_effect = error_perm('550 Unavailable')
    sample = dict(list(files.items())[:4])
    with patch.dict(release['publish'].__globals__, FTP_TLS=lambda **kwargs: session), \
            patch.dict('os.environ', HOST='test', USERNAME='test', PASSWORD='test'), patch('time.sleep'):
        try:
            release['publish']('/htdocs', sample, True)
        except Exception as exc:
            if type(exc) is not failure:
                raise
        else:
            assert failure is None
    calls = [call.args[0] for call in session.storbinary.call_args_list]
    assert calls == ['STOR ' + list(sample)[index] for index in expected]


simulate([None, ConnectionResetError()] * 3 + [None], [0, 1, 1, 2, 2, 3, 3])
simulate([ConnectionResetError()] * 4, [0] * 4, ConnectionResetError)
simulate([error_perm('550 Permission denied')], [0], error_perm)
print('PASS reconnect resumes at each interrupted file and stops on persistent or permanent errors')
