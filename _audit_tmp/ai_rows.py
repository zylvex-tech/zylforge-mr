import csv, collections
p=r'docs\governance\ZYLFORGE_PRODUCTION_CAPABILITY_REGISTRY_V1.csv'
rows=list(csv.DictReader(open(p,encoding='utf-8-sig')))
for r in rows:
    if r['DOMAIN']=='AI':
        print(r['ID'],'|',r['CAPABILITY'],'|',r['CURRENT_STATUS'],'|',r['TARGET_WAVE'],'|',r['RUNTIME_EVIDENCE'][:80])
print('\n== wave/status ==')
w=collections.defaultdict(collections.Counter)
for r in rows: w[(r['TARGET_WAVE'] or '').strip()][(r['CURRENT_STATUS'] or '').strip()]+=1
for k in sorted(w): print(k, dict(w[k]))
