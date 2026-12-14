"""Find the same first feed item the signed-in member sees in the simulator."""
from uuid import UUID
from api import call, login

feed = call('GET', '/api/community/feed', login()['access_token'])
print(UUID(feed[0]['post']['id']))
