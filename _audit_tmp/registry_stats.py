import csv, collections
p=r'docs\governance\ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv'
rows=list(csv.DictReader(open(p,encoding='utf-8-sig')))
print('rows',len(rows))
print('fields',list(rows[0].keys())[:12])
for f in ('status','state','current_state'):
    if f in rows[0]:
        c=collections.Counter((r[f] or '').strip() for r in rows)
        print(f, c.most_common())
