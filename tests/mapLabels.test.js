import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutBlockLabels } from '../src/lib/mapLabels.js';
const label=(name,x,y,priority=1)=>({name,x,y,priority,width:36,height:32});
const view={width:400,height:300};

test('nearby labels do not overlap and the hovered or selected block wins',()=>{
  const visible=layoutBlockLabels([label('A1',100,100),label('A2',110,100,-3),label('B1',200,100)],view);
  assert.deepEqual([...visible],['A2','B1']);
});

test('labels stay clear of map controls and panel edges',()=>{
  const visible=layoutBlockLabels([label('A1',20,20),label('A2',200,100),label('B1',300,200),label('B2',390,290)],{
    ...view,exclusions:[{left:170,right:230,top:70,bottom:130}],
  });
  assert.deepEqual([...visible],['B1']);
});

test('a close view respects its label limit and has stable tie breaking',()=>{
  const candidates=[label('C1',100,200),label('A1',100,100),label('B1',200,100)];
  assert.deepEqual([...layoutBlockLabels(candidates,{...view,limit:2})],['A1','B1']);
});

test('screen padding separates labels even when their boxes only nearly touch',()=>{
  assert.equal(layoutBlockLabels([label('A1',100,100),label('A2',140,100)],view).size,1);
});
