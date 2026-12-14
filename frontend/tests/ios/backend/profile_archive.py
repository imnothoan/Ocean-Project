"""Publish a real member timeline in the simulator's disposable Supabase project."""
import secrets
from api import call, login

session = call('POST', '/api/auth/signup', body={
    'email': 'archive-' + secrets.token_hex(8) + '@example.invalid',
    'password': secrets.token_urlsafe(24),
})['session']
token = session['access_token']
call('PUT', '/api/profiles/me', token, {'display_name': 'Coastal archive surveyor'})
first = call('POST', '/api/community/posts', token, {'body': 'First shoreline survey from the archive'})
for visit in range(2, 15):
    call('POST', '/api/community/posts', token, {'body': f'Shoreline survey visit {visit}'})
viewer = login()['access_token']
directory = call('GET', '/api/community/directory', viewer)
assert any(p['id'] == session['user']['id'] and p['display_name'] == 'Coastal archive surveyor'
           for p in directory['profiles']), 'The new public profile is missing from the member directory'
print(first['id'])
