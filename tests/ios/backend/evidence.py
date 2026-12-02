"""Read the member's submitted photo through Storage after the native report flow."""
import json
import os
from urllib.parse import quote
from urllib.request import Request, urlopen

root = 'http://127.0.0.1:55321'
key = os.environ['EXPO_PUBLIC_SUPABASE_ANON_KEY']

def request(path, token, body=None):
    headers = {'apikey': key, 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'}
    req = Request(root + path, data=json.dumps(body).encode() if body is not None else None, headers=headers)
    return urlopen(req, timeout=20)

with request('/auth/v1/token?grant_type=password', key, {
        'email': os.environ['QA_EMAIL'], 'password': os.environ['QA_PASSWORD']}) as response:
    session = json.load(response)
token = session['access_token']
with request('/rest/v1/reports?select=id,title,report_evidence(storage_path)&owner_id=eq.' +
             session['user']['id'] + '&order=created_at.desc&limit=1', token) as response:
    report, = json.load(response)
assert report['title'] == 'Shoreline field observation'
photo, = report['report_evidence']
with request('/storage/v1/object/authenticated/report-evidence/' + quote(photo['storage_path']), token) as response:
    stored = response.read()
    assert response.headers.get_content_type().startswith('image/') and len(stored) > 100
print('The submitted mobile report and its private image were read back as the member.')
