"""Upload only RoomEase application files to an existing InfinityFree installation."""
import os
import ssl
from ftplib import FTP_TLS, error_perm
from pathlib import Path

STATIC = {'.css', '.js', '.woff', '.woff2', '.ttf', '.eot', '.webp', '.jpg',
          '.jpeg', '.png', '.svg', '.ico', '.gif', '.avif'}
BACKEND = ('backend/lib', 'backend/api', 'backend/admin')


def manifest():
    # Only use the freshly built artifact. The repository also has a WAMP dist/.
    files = {}
    for folder in ('built-frontend', *BACKEND):
        base = Path(folder)
        frontend = folder == 'built-frontend'
        dest = Path('dist') if frontend else base
        for path in sorted(base.rglob('*')):
            relative = path.relative_to(base)
            if any(part.startswith('.') or part.lower() == 'config' for part in relative.parts):
                continue
            if path.is_symlink() or any(ch in str(path) for ch in '\r\n\\'):
                raise ValueError(f'Invalid deployment path: {path}')
            if not path.is_file():
                continue
            if frontend:
                if path.suffix.lower() not in STATIC and relative != Path('index.html'):
                    raise ValueError(f'Unexpected frontend file: {path}')
            elif path.suffix != '.php' and not (folder == 'backend/admin' and path.suffix.lower() in STATIC):
                continue
            files[(dest / relative).as_posix()] = path

    for required in ('dist/index.html', 'backend/api/index.php', 'backend/admin/dashboard.php', 'backend/lib/runtime.php'):
        if required not in files:
            raise ValueError(f'Missing required file: {required}')
    # Publish the frontend entry point only after its assets and PHP are in place.
    files['dist/index.html'] = files.pop('dist/index.html')
    return files


def deploy(ftp, root, files, upload):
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

    # Make only missing subdirectories. Never mirror-delete or touch hosting settings.
    for target, source in files.items():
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
    print('Uploaded frontend, API, shared PHP libraries and admin dashboard.')


if __name__ == '__main__':
    root = os.environ['ROOT'].rstrip('/')
    if not root.startswith('/') or '..' in root:
        raise SystemExit('Check FTP_SITE_ROOT.')
    files = manifest()
    with FTP_TLS(context=ssl.create_default_context(), timeout=45) as ftp:
        ftp.connect(os.environ['HOST'], 21)
        ftp.login(os.environ['USERNAME'], os.environ['PASSWORD'])
        ftp.prot_p()
        deploy(ftp, root, files, os.environ['UPLOAD'] == 'true')
