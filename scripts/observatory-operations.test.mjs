import test from 'node:test';
import assert from 'node:assert/strict';
import { operations } from '../apps/docs/portals/operations.mjs';
import { publicProperties } from '../apps/docs/observatory/properties.mjs';

const start = Date.UTC(2026,11,15), hour = 3600000;
const point = (property,metric,value,slot=0,dimensions={}) => ({
  property,metric,value,dimensions,start:start+slot*hour,end:start+(slot+1)*hour,availability:'available',
});
const data = {
  start,end:start+3*hour,period:'7d',properties:publicProperties,
  rows:[
    point('network','network_ready',2),point('network','network_nodes',2),
    point('dottape','network_availability',100),point('dottape','network_availability',50,2),
    point('github','provider_status',0),point('github','provider_status',4,2),
    point('service-docs','worker_invocations',20),point('service-docs','worker_invocations',7,1),
    point('service-docs','worker_invocations',17,0,{outcome:'ok'}),
    point('service-docs','worker_errors',0), point('service-studio','worker_errors',3),
  ],
  uptime:[{property:'dottape',percent:75,availability:'partial'}],
};
const render = (section,lang='en',snapshot=data) => operations(snapshot,lang,new URL('https://stats.dottape.dev/?section='+section));

test('network plots observed spans only and uses the weighted check percentage',()=>{
  const html = render('network');
  assert.match(html,/2 \/ 2/);
  assert.match(html,/75% · Partial/);
  assert.match(html,/property=dottape&amp;metric=network_availability&amp;period=7d/);
  assert.equal(html.match(/<rect /g).length,2);
  assert.match(html,/<rect x="400"/);
  assert.match(html,/No observations/);
  assert.doesNotMatch(render('network&property=unstream'),/75%|2 \/ 2/);
});

test('worker bars exclude outcome breakdowns and keep observed zeros distinct from gaps',()=>{
  const html = render('infrastructure');
  assert.match(html,/Maintenance/);
  assert.match(html,/<b>27<\/b>/);
  assert.match(html,/<b>0<\/b>/);
  assert.match(html,/<b>—<\/b>/);
  assert.match(html,/property=service-docs&amp;metric=worker_errors&amp;period=7d/);
  assert.doesNotMatch(render('infrastructure&property=service-docs'),/Maintenance|studio.dottape.dev/);
  assert.equal(render('infrastructure&metric=worker_errors'),'');
  assert.equal(render('github'),'');
});

test('all four locales support missing and partial series without manufacturing a status',()=>{
  for (const section of ['network','infrastructure']) for (const lang of ['en','it','fr','es']) {
    assert.doesNotMatch(render(section,lang),/undefined|NaN|Infinity/);
    const empty = render(section,lang,{...data,rows:[],uptime:[],start:0});
    assert.doesNotMatch(empty,/<rect |undefined|NaN|Infinity|1970/);
    assert.match(empty,/—/);
  }
});
