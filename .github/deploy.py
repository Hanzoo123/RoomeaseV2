"""Upload only RoomEase application files to an existing InfinityFree installation."""
import hashlib
import json
import os
import ssl
import time
from ftplib import FTP_TLS, error_perm, error_temp
from pathlib import Path

STATIC = {'.css', '.js', '.woff', '.woff2', '.ttf', '.eot', '.webp', '.jpg',
          '.jpeg', '.png', '.svg', '.ico', '.gif', '.avif'}
BACKEND = ('backend/lib', 'backend/api', 'backend/admin')
LICENSES = {
    'backend/admin/dist/AdminLTE-LICENSE.txt',
    'backend/admin/plugins/bootstrap/LICENSE.txt',
    'backend/admin/plugins/datatables/LICENSE.txt',
}
# Only replace known stock rules from the two prior releases.
TAILWIND_RULES = 'b84b9c3f4edc0512e3d74951e9cd70032dc473007309c2012398028f53a61231'
OLD_RULES = '61b246ce808c967f716fdcc7f3395418de3177cb76b734222973e0328b644f36'


def manifest(frontend_dir='built-frontend'):
    # Only use the freshly built artifact. The repository also has a WAMP dist/.
    files = {}
    for folder in (frontend_dir, *BACKEND):
        base = Path(folder)
        frontend = folder == frontend_dir
        dest = Path('dist') if frontend else base
        for path in sorted(base.rglob('*')):
            relative = path.relative_to(base)
            if any(part.startswith('.') or part.lower() in ('config', 'logs', 'backups', 'uploads', 'tools') for part in relative.parts):
                continue
            if path.is_symlink() or any(ch in str(path) for ch in '\r\n\\'):
                raise ValueError(f'Invalid deployment path: {path}')
            if not path.is_file():
                continue
            if frontend:
                if path.suffix.lower() not in STATIC and relative.as_posix() not in ('index.html', 'fonts/Cormorant-OFL.txt'):
                    raise ValueError(f'Unexpected frontend file: {path}')
            elif path.suffix != '.php' and path.as_posix() not in LICENSES and not (folder == 'backend/admin' and path.suffix.lower() in STATIC):
                continue
            files[(dest / relative).as_posix()] = path

    for required in ('dist/index.html', 'backend/api/index.php', 'backend/admin/dashboard.php', 'backend/lib/runtime.php',
                     'backend/lib/status-page.php'):
        if required not in files:
            raise ValueError(f'Missing required file: {required}')
    for name in ('page-routes.json', 'index.php', '.htaccess'):
        if Path(name).is_symlink() or not Path(name).is_file():
            raise ValueError(f'Missing or invalid release file: {name}')
    routes = json.loads(Path('page-routes.json').read_text(encoding='utf-8'))
    if not isinstance(routes, list) or not routes or not all(isinstance(r, str) and r.startswith('/') for r in routes):
        raise ValueError('Invalid page route manifest.')
    # Both entry points depend on the new assets, PHP and routes.
    files['page-routes.json'] = Path('page-routes.json')
    files['dist/index.html'] = files.pop('dist/index.html')
    files['index.php'] = Path('index.php')
    return files


def refresh_rules(ftp):
    current = bytearray()
    try:
        ftp.retrbinary('RETR .htaccess', current.extend)
    except error_perm:
        print('::warning::Cannot verify .htaccess. Preserved hosting rules. Check private listing photo rules and dotted URLs manually.')
        return
    rules = Path('.htaccess').read_bytes()
    normalized = current.replace(b'\r\n', b'\n')
    if normalized == rules.replace(b'\r\n', b'\n'):
        return
    if hashlib.sha256(normalized).hexdigest() not in (OLD_RULES, TAILWIND_RULES):
        print('::warning::Preserved custom .htaccess. Check private listing photo rules and dotted URLs manually.')
        return
    with Path('.htaccess').open('rb') as stream:
        ftp.storbinary('STOR .htaccess', stream)
    print('Updated stock RoomEase rewrite rules.')


def deploy(ftp, root, files, upload, completed=None):
    ftp.cwd(root)
    if not {'index.php', 'backend', 'dist'} <= {Path(s).name for s in ftp.nlst()}:
        raise ValueError('Expected RoomEase in FTP_SITE_ROOT.')
    existing = {'dist', *BACKEND}
    for folder in sorted(existing):
        ftp.cwd(f'{root}/{folder}')
        if folder == 'dist' and 'index.html' not in {Path(s).name for s in ftp.nlst()}:
            raise ValueError('Expected dist/index.html.')
    ftp.cwd(root)
    print(f'Checked RoomEase folders. Release contains {len(files)} files.', flush=True)
    if not upload:
        print('Check only. Nothing uploaded.')
        return

    # Make only missing subdirectories. Never mirror-delete or upload private config.
    if completed is None:
        completed = set()
    for target, source in files.items():
        if target in completed:
            continue
        for parent in reversed(Path(target).parents):
            folder = parent.as_posix()
            if folder in existing or folder in ('.', 'backend'):
                continue
            try:
                ftp.cwd(folder)
            except error_perm as exc:
                if not str(exc).startswith('550'):
                    raise
                ftp.mkd(folder)
            else:
                ftp.cwd(root)
            existing.add(folder)
        with source.open('rb') as stream:
            ftp.storbinary('STOR ' + target, stream)
        completed.add(target)
    refresh_rules(ftp)
    print('Uploaded frontend, PHP entry point, routes, API, shared libraries and admin dashboard.')


def publish(root, files, upload):
    # A lost FTPS connection can leave a partial file. Start that file from byte
    # zero on a new, verified connection and keep already completed transfers.
    completed = set()
    targets = list(files) + ['rewrite rules']
    # Limit consecutive failures per file separately from the overall budget.
    retries_left = 24
    failures = 0
    while True:
        start = len(completed)
        stage = 'connection'
        try:
            with FTP_TLS(context=ssl.create_default_context(), timeout=45) as ftp:
                ftp.connect(os.environ['HOST'], 21)
                stage = 'authentication'
                ftp.login(os.environ['USERNAME'], os.environ['PASSWORD'])
                stage = 'data channel'
                ftp.prot_p()
                stage = 'site checks or upload'
                deploy(ftp, root, files, upload, completed)
            return
        except Exception as exc:
            # Never send host names, login details or raw FTP replies to annotations.
            detail = type(exc).__name__
            if isinstance(exc, (error_perm, error_temp)) and str(exc)[:3].isdigit():
                detail += ' FTP ' + str(exc)[:3]
            elif isinstance(exc, OSError) and exc.errno:
                detail += f' errno {exc.errno}'
            message = f'{stage} failed ({detail}). Completed {len(completed)} files. Next: {targets[len(completed)]}'
            failures = 1 if len(completed) > start else failures + 1
            transient = isinstance(exc, (error_temp, ConnectionError, EOFError, TimeoutError, ssl.SSLEOFError))
            if transient and failures < 4 and retries_left:
                retries_left -= 1
                print(f'::warning::{message}. Reconnecting.', flush=True)
                time.sleep(5 * failures)
                continue
            print(f'::error::{message}', flush=True)
            raise


if __name__ == '__main__':
    root = os.environ['ROOT'].rstrip('/')
    if not root.startswith('/') or '..' in root:
        raise SystemExit('Check FTP_SITE_ROOT.')
    publish(root, manifest(), os.environ['UPLOAD'] == 'true')
