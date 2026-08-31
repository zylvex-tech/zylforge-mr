import json
data = json.load(open('.lint-output.json'))
for f in data:
    for r in f['messages']:
        if r['severity'] == 2:
            path = f['filePath'].replace('C:\\Projects\\zylforge-mr\\apps\\desktop\\', '')
            print(f"{path}:{r['line']}:{r['column']} {r['ruleId']}: {r['message']}")
