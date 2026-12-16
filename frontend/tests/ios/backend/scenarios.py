"""Prepare a real meeting and reviewed report in the disposable phone database."""
from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from api import call, job_env, login

account = login()
member = account['access_token']
# Only the disposable simulator API. Retain and check the original while
# testing the one-request preview on a cold launch with this member.
base = os.environ['EXPO_PUBLIC_API_URL'].rstrip('/')
assert urlsplit(base).hostname in ('localhost', '127.0.0.1')
owner = account['user']['id']
photo = (Path(__file__).resolve().parents[3] / 'assets/community/green-turtle.jpg').read_bytes()
upload = Request(base + '/api/storage/profile-photos/object?upsert=true&path=' + owner + '/avatar',
                 data=photo, headers={'Authorization': 'Bearer ' + member, 'Content-Type': 'image/jpeg'})
with urlopen(upload, timeout=20) as response:
    assert response.status == 201
preview = call('GET', '/api/profiles/' + owner + '/avatar', member)['uri']
assert preview.startswith('data:image/webp;base64,') and 100 < len(preview) < len(photo)
host = login(os.environ['QA_ORGANIZER_EMAIL'])['access_token']
assert not call('GET', '/api/profiles/' + owner + '/avatar', host)['uri']
call('PUT', '/api/profiles/me', host, {'display_name': 'Coast coordinator'})
event = call('POST', '/api/events', host, {
    'title': 'Coast survey practice', 'category': 'Cleanup', 'difficulty': 'Easy',
    'location': 'Mỹ Khê meeting point', 'description': 'Field exercise in the isolated simulator project.',
    'latitude': 16.06, 'longitude': 108.24, 'capacity': 12,
    'event_date': (datetime.now(timezone.utc) + timedelta(minutes=45)).isoformat(),
})
path = '/api/events/' + event['id']
registration = call('POST', path + '/registrations', member, {
    'participant_name': 'Coast observer', 'participant_email': os.environ['QA_EMAIL'],
    'volunteer_role': 'Collect waste',
})
call('PATCH', '/api/events/registrations/' + registration['id'], host, {'status': 'approved'})
assert call('GET', '/api/profiles/' + owner + '/avatar', host)['uri'] == preview
call('POST', path + '/messages', host, {'body': 'Tide markers are ready.'})
code = call('GET', path + '/checkin-code', host)['code']
report = call('POST', '/api/reports', member, {'category': 'pollution', 'title': 'Reviewed shoreline observation',
                                               'location': '16.06, 108.24'})
for current, target in [('submitted', 'reviewing'), ('reviewing', 'resolved')]:
    call('POST', '/api/reports/' + report['id'] + '/review', member,
         {'expected_status': current, 'next_status': target})
job_env(QA_EVENT_CODE=code)
print('Approved attendance, issued a check-in code and verified the reviewed report.')
