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
for rules in [None, old + b'# Customized', Path('.htaccess').read_bytes()]:
    server = Server(rules)
    server.cwd("/htdocs")
    release['refresh_rules'](server)
    assert not server.uploads
print('PASS release order, exclusions, dry run, stock rewrite upgrade and hosting overrides')

# A broken data channel should retry the unconfirmed file only.

session = MagicMock()
session.__enter__.return_value = session
session.nlst.side_effect = [['backend', 'dist', 'index.php'], ['index.html']] * 2
session.storbinary.side_effect = [None, ConnectionResetError(), None]
session.retrbinary.side_effect = error_perm('550 Unavailable')
pair = dict(list(files.items())[:2])
with patch.dict(release['publish'].__globals__, FTP_TLS=lambda **kwargs: session), \
        patch.dict('os.environ', HOST='test', USERNAME='test', PASSWORD='test'), patch('time.sleep'):
    release['publish']('/htdocs', pair, True)
first, second = pair
assert [call.args[0] for call in session.storbinary.call_args_list] == ['STOR ' + name for name in (first, second, second)]
assert session.connect.call_count == 2
print('PASS reconnect resumes at the interrupted file')
