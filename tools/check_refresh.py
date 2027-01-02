"""Stop unattended publication if the rebuild loses existing routes or coverage."""
import json
from pathlib import Path
import subprocess


def verify(name, old, new):
    if name.startswith('criticism-'):
        pairs = [(old, new, 0)]
    elif name.startswith('supplement-'):
        pairs = [(old['docs'], new['docs'], 2)]
        if len(new['terms']) < .95 * len(old['terms']):
            raise ValueError(f'{name}: vocabulary loss exceeds 5%')
    else:
        pairs = [(old['sections'], new['sections'], 2), (old['faq'], new['faq'], 1)]
    for before, after, key in pairs:
        missing = {x[key] for x in before} - {x[key] for x in after}
        if missing or len(after) < len(before):
            raise ValueError(f'{name}: review removed entries {sorted(missing)[:10]}')


if __name__ == '__main__':
    for lang in ('ru', 'en'):
        for prefix in ('', 'supplement-', 'criticism-'):
            name = prefix + lang + '.json'
            path = 'data/' + name
            verify(name, json.loads(subprocess.check_output(['git', 'show', 'HEAD:' + path])),
                   json.loads(Path(path).read_text()))
