"""Read the native report and signed private photo back from the Express API."""
import argparse
from api import call, login, request

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--wildlife', action='store_true')
wildlife = parser.parse_args().wildlife
session = login()
token = session['access_token']
title = 'Blue whale' if wildlife else 'Shoreline field observation'
report = next(row for row in call('GET', '/api/reports', token)
              if row['owner_id'] == session['user']['id'] and row['title'] == title)
if wildlife:
    assert report['category'] == 'animal' and report['details']['species'] == title
    assert tuple(float(v) for v in report['location'].split(',')) == (16.05714, 108.24554)
    assert report['share_map_pin'] is False
    assert all(pin['id'] != report['id'] for pin in call('GET', '/api/map/pins'))
    print('The member read back the private wildlife sighting and its coordinates.')
else:
    photo, = report['report_evidence']
    signed = call('POST', '/api/storage/report-evidence/sign', token,
                  {'path': photo['storage_path'], 'expiresIn': 60})
    with request('GET', signed['signedUrl']) as response:
        assert response.headers.get_content_type().startswith('image/') and len(response.read()) > 100
    print('The member read back their submitted report and the stored private photograph.')
