import csv
from pathlib import Path


def rows(name):
    with open(name, newline='', encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))


from audit import analyze, rules, read

for name, target in [('baseline', 34.45), ('lane', 3.76)]:
    result = analyze(read(name), rules())
    times = [r['flight_ps'] for r in result]
    assert len(times) == 11 and round(max(times)-min(times), 2) == target
    for a, b in zip(result, rows(f'reports/{name}.csv'), strict=True):
        assert a['net']==b['net'] and abs(a['flight_ps']-float(b['flight_ps'])) < 1e-6
    print(name, max(times)-min(times), 'ps')
assert sum(int(r['unconnected_items']) for r in rows('reports/opens.csv')) == 99
print('99 unconnected items in x16 snapshot')
