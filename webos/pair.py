#!/usr/bin/env python3
"""Pairs this computer with an LG TV's remote-control API (SSAP) for the Home helper, and saves the key the helper uses.

    python3 webos/pair.py 192.168.1.50

The TV shows a prompt: choose Allow with the remote. The key goes to webos-ssap.local (git-ignored); webos/build.py
packs it into the app, where the Home helper (webos/service/homewatch.js) uses it to see LG Home open and to bring the
home screen back. Run it again to check the key: a TV that already knows it doesn't ask.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'webos'))
import apps  # noqa: E402  (its Socket speaks the TV's websocket)

KEYFILE = os.path.join(ROOT, 'webos-ssap.local')
PERMS = ['LAUNCH', 'LAUNCH_WEBAPP', 'APP_TO_APP', 'CLOSE', 'READ_RUNNING_APPS', 'READ_INSTALLED_APPS',
         'READ_SETTINGS', 'READ_POWER_STATE', 'READ_INPUT_DEVICE_LIST', 'READ_TV_CHANNEL_LIST']


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    ip = sys.argv[1]
    try:
        ws = apps.Socket(ip)
    except OSError:
        ws = apps.Socket(ip, 3001)   # newer webOS: TLS only
    payload = {'forcePairing': False, 'pairingType': 'PROMPT',
               'manifest': {'manifestVersion': 1, 'appVersion': '1.0', 'permissions': PERMS}}
    if os.path.exists(KEYFILE):
        payload['client-key'] = open(KEYFILE).read().strip()
    ws.send({'type': 'register', 'id': 'register', 'payload': payload})
    print('If the TV asks, choose Allow with the remote (90 s)...', flush=True)
    while True:
        m = ws.receive(timeout=90)
        if m.get('type') == 'error':
            sys.exit('The TV refused: %s' % json.dumps(m.get('payload') or m)[:300])
        if m.get('type') == 'registered':
            with open(os.open(KEYFILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), 'w') as f:
                f.write(m['payload']['client-key'])
            print('Paired. The key is in webos-ssap.local (never commit it). Now build and install again.')
            break
    ws.close()


if __name__ == '__main__':
    main()
