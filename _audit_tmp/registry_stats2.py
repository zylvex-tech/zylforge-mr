import csv, collections
p=r'docs\governance\ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv'
rows=list(csv.DictReader(open(p,encoding='utf-8-sig')))
print('rows',len(rows))
print(collections.Counter((r['CURRENT_STATUS'] or '').strip() for r in rows).most_common())
print(collections.Counter((r['DOMAIN'] or '').strip() for r in rows).most_common())
for r in rows:
    blob=' '.join((r.get(k) or '') for k in ('ID','CAPABILITY','DESCRIPTION')).lower()
    if any(w in blob for w in ('voice','speech','transcri','audio')):
        print('---',r['ID'],'|',r['CAPABILITY'],'|',r['CURRENT_STATUS'],'|',r['DOMAIN'])
        print('   ',r['DESCRIPTION'][:200])
