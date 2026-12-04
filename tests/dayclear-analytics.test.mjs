import test from 'node:test';
import assert from 'node:assert/strict';
import { ATTRIBUTION_TTL_MS, captureDayclearAttribution, safeDayclearAttribution, dayclearGoal, dayclearAccepted } from '../src/lib/dayclear-analytics.mjs';
import { validateDayclearLead, emailForDayclearLead, PRIVACY_VERSION } from '../src/lib/dayclear-mail.mjs';

const tags = { utm_source:'youtube', utm_medium:'organic_social', utm_campaign:'dayclear_7d_20261119', utm_content:'profile' };
test('video attribution survives navigation in the tab, expires, and cannot break forms when storage is blocked', () => {
  const values = new Map();
  const storage = { setItem:(k,v)=>values.set(k,v), getItem:k=>values.get(k), removeItem:k=>values.delete(k) };
  const search = '?' + new URLSearchParams(tags);
  assert.deepEqual(captureDayclearAttribution({search,storage,now:10}),tags);
  assert.deepEqual(captureDayclearAttribution({search:'',storage,now:11}),tags);
  assert.deepEqual(captureDayclearAttribution({search:'',storage,now:10+ATTRIBUTION_TTL_MS}),{});
  const blocked = { setItem(){throw Error('blocked');},getItem(){throw Error('blocked');} };
  assert.deepEqual(captureDayclearAttribution({search,storage:blocked}),tags);
  assert.deepEqual(captureDayclearAttribution({search:'',storage:blocked}),{});
  assert.deepEqual(captureDayclearAttribution({search:'?'+new URLSearchParams({...tags,utm_source:'instagram'}),storage}),{...tags,utm_source:'instagram'});
});
test('only campaign labels pass to the existing lead mail; contact values and arbitrary query parameters are excluded', () => {
  assert.deepEqual(safeDayclearAttribution({...tags,utm_term:'qa@example.invalid',contact:'+79999999999',client_id:'123'}),tags);
  assert.deepEqual(safeDayclearAttribution({...tags,utm_campaign:'qa@example.invalid',utm_content:'+79999999999'}),{utm_source:'youtube',utm_medium:'organic_social'});
  assert.deepEqual(safeDayclearAttribution({...tags,utm_source:'qa@example.invalid'}),{});
  const now=Date.now();
  const lead=validateDayclearLead({contact:'qa@example.invalid',consent:true,policy_version:PRIVACY_VERSION,attempt_started_at:now,attribution:{...tags,contact:'PRIVATE'}},now);
  const text=emailForDayclearLead(lead,'local-test','test@example.invalid').text;
  assert.match(text,/utm_source: youtube/);
  assert.match(text,/utm_campaign: dayclear_7d_20261119/);
  assert.doesNotMatch(text,/PRIVATE/);
});
test('goals contain only counter and fixed event; accepted receipt is deduplicated and never transmitted', () => {
  const calls=[]; const ym=(...args)=>calls.push(args);
  assert.equal(dayclearGoal('arbitrary',ym),false);
  assert.equal(dayclearAccepted('invalid',ym),false);
  assert.equal(dayclearGoal('dayclear_telegram_click',ym),true);
  const receipt='019a546a-d180-7d31-8c1a-61fe7cf89371';
  assert.equal(dayclearAccepted(receipt,ym),true);
  assert.equal(dayclearAccepted(receipt,ym),false);
  assert.deepEqual(calls,[[109643428,'reachGoal','dayclear_telegram_click'],[109643428,'reachGoal','dayclear_lead_accepted']]);
  assert.equal(dayclearGoal('dayclear_sample_open',()=>{throw Error('blocked');}),false);
});
test('approved referral and search labels reach the email with only allowed data', () => {
  const cases = [
    {utm_source:'agency_brief',utm_medium:'referral',utm_campaign:'dayclear_setup'},
    {utm_source:'yandex',utm_medium:'cpc',utm_campaign:'dayclear_search_20261203',utm_content:'agency_123'},
    {utm_source:'yandex',utm_medium:'cpc',utm_campaign:'dayclear_search_20261203',utm_content:'direct_metrika_456'},
    {utm_source:'yandex',utm_medium:'cpc',utm_campaign:'dayclear_search_20261203'},
  ];
  for (const tags of cases) {
    const input={...tags,utm_term:'PRIVATE_TERM',yclid:'PRIVATE_CLICK'};
    assert.deepEqual(captureDayclearAttribution({search:'?'+new URLSearchParams(input),storage:null}),tags);
    const now=Date.now();
    const lead=validateDayclearLead({contact:'qa@example.invalid',consent:true,policy_version:PRIVACY_VERSION,attempt_started_at:now,attribution:input},now);
    assert.deepEqual(lead.attribution,tags);
    const text=emailForDayclearLead(lead,'local-test','test@example.invalid').text;
    const parsed=Object.fromEntries([...text.matchAll(/^(utm_source|utm_medium|utm_campaign|utm_content|utm_term|client_id|yclid|match_type|phrase_id|region_id): (.{1,500})$/gm)].map(m=>[m[1],m[2]]));
    assert.deepEqual(parsed,tags);
    assert.doesNotMatch(text,/PRIVATE_TERM|PRIVATE_CLICK/);
  }
  for (const bad of [
    {utm_source:'agency_brief',utm_medium:'cpc',utm_campaign:'dayclear_setup'},
    {utm_source:'yandex',utm_medium:'cpc',utm_campaign:'dayclear_search_20261203x'},
    {utm_source:'yandex',utm_medium:'referral',utm_campaign:'dayclear_search_20261203'},
  ]) assert.deepEqual(safeDayclearAttribution(bad),{});
  const search={utm_source:'yandex',utm_medium:'cpc',utm_campaign:'dayclear_search_20261203'};
  for (const bad of ['agency_abc','agency_12_private','direct_metrika_4x','private@example.invalid','agency_'+'1'.repeat(501)]) assert.deepEqual(safeDayclearAttribution({...search,utm_content:bad}),search);
  assert.deepEqual(safeDayclearAttribution({...cases[0],utm_content:'agency_123'}),cases[0]);
});
test('a newly labelled unknown visit clears an older saved channel', () => {
  const values=new Map(); const storage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k),removeItem:k=>values.delete(k)};
  for (const search of ['?utm_source=other','?utm_medium=other','?yclid=123']) {
    captureDayclearAttribution({search:'?'+new URLSearchParams(tags),storage,now:1});
    assert.deepEqual(captureDayclearAttribution({search,storage,now:2}),{});
    assert.deepEqual(captureDayclearAttribution({search:'',storage,now:3}),{});
  }
});

test('weekly report attribution persists only for the exact referral labels', () => {
  const tags = {utm_source:'report_template',utm_medium:'referral',utm_campaign:'dayclear_weekly'};
  const values = new Map();
  const storage = {setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k),removeItem:k=>values.delete(k)};
  const search = '?' + new URLSearchParams(tags);
  const invalidSearches = [
    '?' + new URLSearchParams({...tags,utm_campaign:'dayclear_setup'}),
    '?' + new URLSearchParams({...tags,utm_source:'agency_brief'}),
    '?' + new URLSearchParams({...tags,utm_medium:'cpc'}),
    '?utm_source=report_template&utm_medium=referral',
    '?utm_source=agency_brief&' + search.slice(1),
    '?utm_medium=cpc&' + search.slice(1),
    '?utm_campaign=dayclear_setup&' + search.slice(1),
  ];
  for (const invalid of invalidSearches) {
    assert.deepEqual(captureDayclearAttribution({search,storage,now:1}),tags);
    assert.deepEqual(captureDayclearAttribution({search:'',storage,now:2}),tags);
    assert.deepEqual(captureDayclearAttribution({search:invalid,storage,now:3}),{});
    assert.deepEqual(captureDayclearAttribution({search:'',storage,now:4}),{});
  }
});
