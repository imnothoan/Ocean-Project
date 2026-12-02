"""Read the newly registered member's mobile form selections through their own session."""
import json
import os
from urllib.request import Request, urlopen

root = 'http://127.0.0.1:55321'
key = os.environ['EXPO_PUBLIC_SUPABASE_ANON_KEY']


def request(path, token, body=None):
    headers = {'apikey': key, 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'}
    payload = json.dumps(body).encode() if body is not None else None
    with urlopen(Request(root + path, headers=headers, data=payload), timeout=20) as response:
        return json.load(response)


session = request('/auth/v1/token?grant_type=password', key, {
    'email': os.environ['QA_NEW_EMAIL'], 'password': os.environ['QA_PASSWORD'],
})
token = session['access_token']
member = session['user']['id']
profile, = request('/rest/v1/ocean_profiles?select=display_name,interests&id=eq.' + member, token)
assert profile['display_name'] == 'Coastal volunteer'
assert set(profile['interests']) == {'Wildlife', 'Zero waste'}
post, = request('/rest/v1/community_posts?select=body,topic,location,mention&author_id=eq.' + member, token)
assert post == {
    'body': 'Wildlife notes from the coast', 'topic': 'Wildlife',
    'location': 'Coastal path', 'mention': 'Shoreline team',
}
print('The new member read back both saved interests and the chosen topic on their published post.')
