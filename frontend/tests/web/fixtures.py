"""Set up phone-sized browser checks using the native suite's isolated API."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'ios' / 'backend'))
from api import call, login


def signup(credentials):
    return call('POST', '/api/auth/signup', body=credentials)['session']


def resolved_report(token, reviewer, title, location):
    row = call('POST', '/api/reports', token, {'category': 'pollution', 'title': title, 'location': location})
    for current, target in [('submitted', 'reviewing'), ('reviewing', 'resolved')]:
        call('POST', '/api/reports/' + row['id'] + '/review', reviewer,
             {'expected_status': current, 'next_status': target})
    return row
