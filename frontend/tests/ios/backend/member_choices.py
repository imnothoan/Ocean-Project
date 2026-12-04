"""Read the new member's profile and published post through their own session."""
import os
from api import call, login

session = login(os.environ['QA_NEW_EMAIL'])
token = session['access_token']
member = session['user']['id']
profile = call('GET', '/api/profiles/me', token)
assert profile['display_name'] == 'Coastal volunteer'
assert set(profile['interests']) == {'Wildlife', 'Zero waste'}
post, = [row['post'] for row in call('GET', '/api/community/feed', token) if row['post']['author_id'] == member]
assert post['body'] == 'Wildlife notes from the coast' and post['topic'] == 'Wildlife'
assert post['location'] == 'Coastal path' and post['mention'] == 'Shoreline team'
print('Read back the saved interests and the member’s selected post details.')
