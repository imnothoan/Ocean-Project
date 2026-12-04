"""Prepare a real meeting and reviewed report in the disposable phone database."""
from datetime import datetime, timedelta, timezone
import os
import secrets

from api import call, job_env, login

member = login()['access_token']
host = call('POST', '/api/auth/signup', body={
    'email': 'organizer-' + secrets.token_hex(8) + '@example.invalid',
    'password': secrets.token_urlsafe(24),
})['session']['access_token']
call('PUT', '/api/profiles/me', host, {'display_name': 'Coast coordinator'})
event = call('POST', '/api/events', host, {
    'title': 'Coast survey practice', 'category': 'Cleanup', 'difficulty': 'Easy',
    'location': 'Mỹ Khê meeting point', 'description': 'Field exercise in the isolated simulator project.',
    'latitude': 16.06, 'longitude': 108.24, 'capacity': 12,
    'event_date': (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
})
path = '/api/events/' + event['id']
registration = call('POST', path + '/registrations', member, {
    'participant_name': 'Coast observer', 'participant_email': os.environ['QA_EMAIL'],
    'volunteer_role': 'Collect waste',
})
call('PATCH', '/api/events/registrations/' + registration['id'], host, {'status': 'approved'})
call('POST', path + '/messages', host, {'body': 'Tide markers are ready.'})
code = call('GET', path + '/checkin-code', host)['code']
report = call('POST', '/api/reports', member, {'category': 'pollution', 'title': 'Reviewed shoreline observation',
                                               'location': '16.06, 108.24'})
for current, target in [('submitted', 'reviewing'), ('reviewing', 'resolved')]:
    call('POST', '/api/reports/' + report['id'] + '/review', member,
         {'expected_status': current, 'next_status': target})
job_env(QA_EVENT_CODE=code)
print('Approved attendance, issued a check-in code and verified the reviewed report.')
