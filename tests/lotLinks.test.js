import test from 'node:test';
import assert from 'node:assert/strict';
import { lotShareUrl, readLotLocation, writeLotLocation } from '../src/lib/lotLinks.js';

test('share links preserve the deployment path and exclude unrelated page settings', () => {
  const url = new URL(lotShareUrl('D1-03-04', 'https://example.com/gardens/?admin=1&capture=1&lot=A1-01-01#other'));
  assert.equal(url.pathname, '/gardens/');
  assert.deepEqual([...url.searchParams], [['lot', 'D1-03-04'], ['directions', '1']]);
  assert.equal(url.hash, '#directory');
});

test('links normalize lot IDs, handle details-only links, and identify missing or empty IDs', () => {
  assert.deepEqual(readLotLocation('https://example.com/?lot=%20n-01-05%20&directions=0'), {requested:true,id:'N-01-05',directions:false});
  assert.deepEqual(readLotLocation('https://example.com/?lot=D1-03-04'), {requested:true,id:'D1-03-04',directions:true});
  assert.equal(readLotLocation('https://example.com/').requested, false);
  assert.equal(readLotLocation('https://example.com/?lot=').requested, true);
  assert.equal(readLotLocation('https://example.com/?lot=').id, '');
});

test('local navigation changes history only for new destinations and can clear a shared lot', () => {
  const calls=[];
  globalThis.window={location:{href:'https://example.com/?view=directory#directory'},history:{
    pushState(_state,_title,href){calls.push(['push',href]);window.location.href=href;},
    replaceState(_state,_title,href){calls.push(['replace',href]);window.location.href=href;},
  }};
  try {
    writeLotLocation('A1-01-01');writeLotLocation('A1-01-01');
    assert.equal(calls.length,1);
    assert.equal(new URL(window.location.href).searchParams.get('directions'),'0');
    writeLotLocation('N-01-05',true);
    assert.equal(readLotLocation().id,'N-01-05');
    writeLotLocation(null,false,{replace:true});
    assert.equal(readLotLocation().requested,false);
    assert.equal(new URL(window.location.href).searchParams.get('view'),'directory');
    assert.equal(calls.at(-1)[0],'replace');
  } finally {delete globalThis.window;}
});
