"""Start a new loopback PostgreSQL cluster and the same Express API used by the phone."""
import argparse
import os
from pathlib import Path
import secrets
import subprocess
import time
from uuid import UUID

from api import call, job_env

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('directory', type=Path)
work = parser.parse_args().directory.resolve()
work.mkdir(mode=0o700, parents=True, exist_ok=True)
backend = Path(__file__).resolve().parents[4] / 'backend'
pg_port = int(os.environ.get('OCEAN_QA_PG_PORT', '55432'))
api_port = int(os.environ.get('OCEAN_QA_API_PORT', '4000'))
os.environ['EXPO_PUBLIC_API_URL'] = f'http://127.0.0.1:{api_port}'
pg = work / 'pg'
subprocess.run(['initdb', '-D', pg, '-U', 'postgres', '-A', 'trust', '--no-locale', '-E', 'UTF8'],
               check=True, stdout=subprocess.DEVNULL)
subprocess.run(['pg_ctl', '-D', pg, '-l', work / 'postgres.log', '-w', '-o',
                f"-h 127.0.0.1 -p {pg_port} -c unix_socket_directories=''", 'start'], check=True)
connection = ['-h', '127.0.0.1', '-p', str(pg_port), '-U', 'postgres']
subprocess.run(['createdb', *connection, 'ocean_phone'], check=True)
env = {**os.environ, 'NODE_ENV': 'test', 'OCEAN_BACKEND': 'postgres', 'PORT': str(api_port), 'UPLOAD_DIR': str(work / 'uploads'),
       'DATABASE_URL': f'postgres://postgres@127.0.0.1:{pg_port}/ocean_phone',
       'JWT_SECRET': secrets.token_urlsafe(48)}
env.pop('TEST_DATABASE_URL', None)
subprocess.run(['npm', 'run', 'db:migrate'], cwd=backend, env=env, check=True)
with (work / 'api.log').open('w') as log:
    server = subprocess.Popen(['node', 'node_modules/tsx/dist/cli.mjs', 'src/server.ts'],
                              cwd=backend, env=env, stdin=subprocess.DEVNULL,
                              stdout=log, stderr=log, start_new_session=True)
deadline = time.monotonic() + 30
while time.monotonic() < deadline and server.poll() is None:
    try:
        health = call('GET', '/api/health')
        if health.get('service') == 'bluecitizen-api' and health.get('database') == 'up':
            break
    except OSError:
        pass
    time.sleep(0.25)
else:
    raise RuntimeError('The test API did not start. See ' + str(work / 'api.log'))

address = 'phone-' + secrets.token_hex(8) + '@example.invalid'
password = secrets.token_urlsafe(24)
organizer = 'organizer-' + secrets.token_hex(8) + '@example.invalid'
# Provision both roles only in the isolated cluster created by this job.
for email, role in ((address, 'admin'), (organizer, 'ctv')):
    member = call('POST', '/api/auth/signup', body={'email': email, 'password': password})['session']['user']
    member_id = UUID(member['id'])
    subprocess.run(['psql', *connection, '-d', 'ocean_phone', '-v', 'ON_ERROR_STOP=1', '-c',
                    "UPDATE auth.users SET raw_app_meta_data = raw_app_meta_data || "
                    f"jsonb_build_object('role', '{role}') WHERE id = '{member_id}'"], check=True)
job_env(EXPO_PUBLIC_AUTH_SCOPE='ocean-api-session', EXPO_PUBLIC_API_URL=os.environ['EXPO_PUBLIC_API_URL'], QA_EMAIL=address, QA_ORGANIZER_EMAIL=organizer, QA_PASSWORD=password)
print('The isolated phone API and PostgreSQL database are ready.')
