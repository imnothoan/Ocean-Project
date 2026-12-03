"""Prepare a meeting and reviewed report through the disposable simulator APIs."""
import json
import os
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen

# This gateway is started by start.py for one simulator job.
gateway = 'http://127.0.0.1:55321'
key = os.environ['EXPO_PUBLIC_SUPABASE_ANON_KEY']


def call(path, bearer, body=None, method=None):
    req = Request(gateway + path, method=method,
                  data=json.dumps(body).encode() if body is not None else None,
                  headers={'apikey': key, 'Authorization':'Bearer ' + bearer,
                           'Content-Type':'application/json', 'Prefer':'return=representation'})
    with urlopen(req, timeout=20) as response:
        raw = response.read()
        return json.loads(raw) if raw else None


member = call('/auth/v1/token?grant_type=password', key,
              {'email': os.environ['QA_EMAIL'], 'password': os.environ['QA_PASSWORD']})
organizer = call('/auth/v1/signup', key,
                 {'email':'organizer-' + secrets.token_hex(6) + '@example.com', 'password':secrets.token_urlsafe(22)})
token = member['access_token']
host = organizer['access_token']
activity, = call('/rest/v1/events', host, {
    'owner_id': organizer['user']['id'], 'title': 'Coast survey practice', 'category': 'Cleanup', 'difficulty': 'Easy',
    'location': 'Mỹ Khê meeting point', 'description': 'Field exercise in the isolated simulator project.',
    'latitude':16.06, 'longitude':108.24, 'event_date':(datetime.now(timezone.utc)+timedelta(days=1)).isoformat(),
    'capacity':12})
registration, = call('/rest/v1/event_registrations', token, {
    'owner_id':member['user']['id'], 'event_id':activity['id'], 'participant_name':'Coast observer',
    'participant_email':os.environ['QA_EMAIL'], 'volunteer_role':'Collect waste'})
call('/rest/v1/event_registrations?id=eq.'+registration['id'],host,{'status':'approved'},'PATCH')
call('/rest/v1/ocean_profiles',host,{'id':organizer['user']['id'],'display_name':'Coast coordinator'})
call('/rest/v1/event_messages',host,{'event_id':activity['id'],'user_id':organizer['user']['id'],'body':'Tide markers are ready.'})
code = call('/rest/v1/rpc/get_event_checkin_code',host,{'target':activity['id']})
report, = call('/rest/v1/reports', token, {
    'owner_id':member['user']['id'], 'category':'pollution','title':'Reviewed shoreline observation',
    'location':'16.06, 108.24', 'status':'submitted'})
call('/rest/v1/rpc/moderate_report',token,{'target':report['id'],'next_status':'resolved'})
with Path(os.environ['GITHUB_ENV']).open('a') as env:
    env.write('QA_EVENT_CODE='+code+'\n')
print('::add-mask::'+code, flush=True)
print('Simulator organizer approved attendance, issued a code, and a reviewer resolved the test report.')
