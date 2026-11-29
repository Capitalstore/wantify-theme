"""Check all JSON templates, Wantify schemas and exact root-level install ZIP contents."""
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIRECTORIES = {'assets', 'config', 'layout', 'locales', 'sections', 'snippets', 'templates'}


def load(path):
    return json.loads(path.read_text())


def schema(path):
    match = re.search(r'{%[- ]*schema[- ]*%}(.*?){%[- ]*endschema[- ]*%}', path.read_text(), re.S)
    return json.loads(match[1]) if match else None


def check_order(items, order):
    assert len(order) == len(set(order))
    assert set(order) == set(items), (tuple(items), tuple(order))


def validate(archive):
    schemas = {path.stem: schema(path) for path in (ROOT / 'sections').glob('*.liquid')}
    for name, info in schemas.items():
        if not name.startswith('wantify-'):
            continue
        assert len(info['name']) <= 25
        for owner in [info, *info.get('blocks', [])]:
            fields = [s for s in owner.get('settings', []) if 'id' in s]
            assert len(fields) == len({s['id'] for s in fields}), name
            for field in fields:
                if field['type'] == 'range':
                    assert field['min'] <= field['default'] <= field['max']
                    assert (field['default'] - field['min']) % field['step'] == 0
                if field['type'] == 'select':
                    assert field['default'] in {o['value'] for o in field['options']}
        assert len(info.get('blocks', [])) <= 50
    paths = [*(ROOT / 'templates').rglob('*.json'), *(ROOT / 'sections').glob('*.json')]
    for path in paths:
        template = load(path)
        check_order(template['sections'], template['order'])
        assert len(template['sections']) <= 25
        if template.get('layout'):
            assert (ROOT / 'layout' / (template['layout'] + '.liquid')).is_file()
        for section in template['sections'].values():
            info = schemas[section['type']]
            if 'blocks' in section:
                check_order(section['blocks'], section['block_order'])
            if section['type'].startswith('wantify-'):
                assert set(section.get('settings', {})) <= {s.get('id') for s in info['settings']}
                for block in section.get('blocks', {}).values():
                    spec = next(b for b in info['blocks'] if b['type'] == block['type'])
                    assert set(block.get('settings', {})) <= {s.get('id') for s in spec['settings']}
    for folder in ['config', 'locales']:
        for path in (ROOT / folder).glob('*.json'):
            load(path)
    expected = {p.relative_to(ROOT).as_posix() for folder in DIRECTORIES for p in (ROOT / folder).rglob('*') if p.is_file()}
    expected.add('release-notes.md')  # Shopify CLI includes its recognised root release notes.
    with zipfile.ZipFile(archive) as pkg:
        assert pkg.testzip() is None
        files = [f.filename for f in pkg.infolist() if not f.is_dir()]
        assert len(files) == len(set(files))
        assert set(files) == expected, sorted(set(files) ^ expected)
        for name in files:
            assert pkg.read(name) == (ROOT / name).read_bytes(), name
        assert pkg.read('assets/wantify-dawn-license.txt') == (ROOT / 'LICENSE.md').read_bytes()
    print(f'PASS: {len(paths)} templates/groups, {sum(n.startswith("wantify-") for n in schemas)} Wantify schemas and {len(expected)} byte-matched files, seven theme directories and root release notes')


if __name__ == '__main__':
    validate(Path(sys.argv[1]))
