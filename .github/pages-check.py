"""Compare every file GitHub Pages serves with the copy in the repository; ask for a fresh publish if any differ.

A browser asks for gzip, and that is the copy that has come back empty, so every request asks for gzip.
A random query string gets past the 10-minute cache, so this tests what Pages holds now.
"""
import concurrent.futures as cf
import hashlib
import os
import random
import subprocess
import sys
import time
from urllib.parse import quote

REPO = os.environ.get('GITHUB_REPOSITORY', 'coaponline/site-assets')
BASE = 'https://%s.github.io/%s/' % tuple(REPO.split('/'))
REBUILDS = 3


def sh(*a):
    return subprocess.run(a, capture_output=True)


def tracked():
    out = sh('git', 'ls-files', '-z').stdout.decode().split('\0')
    return [f for f in out if f and not f.startswith('.')]


def one(f):
    want = hashlib.sha256(open(f, 'rb').read()).hexdigest()
    for attempt in range(3):
        r = sh('curl', '-s', '--compressed', '--max-time', '60', '-H', 'Accept-Encoding: gzip, deflate, br, zstd',
               '-w', '\n%{http_code}', BASE + quote(f) + '?cb=%d' % random.randrange(10 ** 9)).stdout
        body, _, code = r.rpartition(b'\n')
        if code == b'200' and hashlib.sha256(body).hexdigest() == want:
            return None
        why = 'empty' if code == b'200' and not body else 'http %s, %d bytes' % (code.decode() or '?', len(body))
        time.sleep(2)
    return f, why


def wrong():
    sh('git', 'pull', '-q', '--ff-only')          # a newer push may have been published since this run began
    with cf.ThreadPoolExecutor(8) as ex:
        bad = [b for b in ex.map(one, tracked()) if b]
    for f, why in bad[:60]:
        print('  wrong: %s (%s)' % (f, why))
    return bad


def rebuild():
    r = sh('gh', 'api', '-X', 'POST', 'repos/%s/pages/builds' % REPO, '--jq', '.status')
    print('asked for a fresh publish:', (r.stdout or r.stderr).decode().strip())
    if r.returncode:
        return False
    time.sleep(15)
    for _ in range(40):
        s = sh('gh', 'api', 'repos/%s/pages/builds/latest' % REPO, '--jq', '.status').stdout.decode().strip()
        if s in ('built', 'errored'):
            print('publish', s)
            break
        time.sleep(10)
    time.sleep(30)
    return True


def main():
    time.sleep(20)                                 # let a publish that just finished reach the servers
    bad = wrong()
    if bad:
        print('%d wrong, checking again in a minute' % len(bad))
        time.sleep(60)
        bad = wrong()
    if os.environ.get('FORCE_REBUILD') == 'true' and not bad:
        ok = rebuild()
        bad = wrong()
        if not ok:
            sys.exit('could not ask for a publish')
    n = 0
    while bad and n < REBUILDS:
        n += 1
        if not rebuild():
            break
        bad = wrong()
    if bad:
        sys.exit('%d published files are still wrong after %d fresh publishes' % (len(bad), n))
    print('every published file matches the repository' + (' (after %d fresh publishes)' % n if n else ''))


main()
