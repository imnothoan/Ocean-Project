"""HTTP helpers for the disposable Express/PostgreSQL phone suite."""
import json
import os
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


def request(method, path, token=None, body=None):
    base = os.environ['EXPO_PUBLIC_API_URL'].rstrip('/')
    if urlsplit(base).hostname not in ('127.0.0.1', 'localhost') or not path.startswith('/') or path.startswith('//'):
        raise ValueError('Phone fixtures require a loopback test API.')
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    data = json.dumps(body).encode() if body is not None else None
    try:
        return urlopen(Request(base + path, method=method, headers=headers, data=data), timeout=20)
    except HTTPError as error:
        raise RuntimeError(f"{method} {path.split('?')[0]} returned HTTP {error.code}") from error


def call(method, path, token=None, body=None):
    with request(method, path, token, body) as response:
        data = response.read()
        return json.loads(data) if data else None


def login(email=None):
    credentials = {'email': email or os.environ['QA_EMAIL'], 'password': os.environ['QA_PASSWORD']}
    return call('POST', '/api/auth/login', body=credentials)['session']


def job_env(**values):
    with Path(os.environ['GITHUB_ENV']).open('a') as output:
        for key, value in values.items():
            if key in ('QA_PASSWORD', 'QA_EVENT_CODE') and os.environ.get('GITHUB_ACTIONS'):
                print('::add-mask::' + value, flush=True)
            output.write(f'{key}={value}\n')
