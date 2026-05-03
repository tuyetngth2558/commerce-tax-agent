import urllib.request
import json
import sys

req = urllib.request.Request(
    'http://127.0.0.1:8000/api/auth/login', 
    data=json.dumps({'identifier': 'testne234@gmail.com', 'password': 'Testne.234'}).encode('utf-8'), 
    headers={'Content-Type': 'application/json'}
)

try:
    res = urllib.request.urlopen(req)
    data = res.read()
    with open('out.txt', 'wb') as f:
        f.write(data)
except Exception as e:
    with open('out.txt', 'w', encoding='utf-8') as f:
        f.write(str(e))
        if hasattr(e, 'read'):
            f.write("\n" + e.read().decode('utf-8', errors='ignore'))
