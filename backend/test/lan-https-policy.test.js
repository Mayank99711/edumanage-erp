import test from 'node:test';
import assert from 'node:assert/strict';
import { mobileSettings, isPrivateLanIPv4 } from '../src/hosting/mobile-policy.js';
import { isAllowedLanRequest, assertLocalLanAddress } from '../src/hosting/lan-https.js';
const lan = { ERP_MOBILE_ACCESS:'lan', ERP_MOBILE_ORIGIN:'https://192.168.1.9:4173', ERP_MOBILE_LAN_CLIENT_IP:'192.168.1.10', ERP_MOBILE_DATABASE_URL:'postgresql://test:example-only@127.0.0.1:5432/education_erp_test_mobile_01?schema=public', ERP_MOBILE_SYNTHETIC_ONLY:'YES' };
test('explicit LAN settings bind a private IPv4 address and exact HTTPS origin',()=>{
  const c=mobileSettings(lan);
  assert.equal(c.mode,'lan'); assert.equal(c.host,'192.168.1.9'); assert.equal(c.clientIp,'192.168.1.10'); assert.equal(c.databaseName,'education_erp_test_mobile_01');
});
test('LAN mode refuses public addresses, wildcard, loopback, HTTP, malformed and wrong ports',()=>{
  for(const origin of ['http://192.168.1.9:4173','https://0.0.0.0:4173','https://127.0.0.1:4173','https://8.8.8.8:4173','https://100.64.0.1:4173','https://192.168.1.9','https://192.168.1.9:4443','https://192.168.1.9:4173/path','https://192.168.001.009:4173','https://example.com:4173']) assert.throws(()=>mobileSettings({...lan,ERP_MOBILE_ORIGIN:origin}),origin);
  for(const ip of ['','192.168.1.9','192.168.1.999','8.8.8.8','127.0.0.1']) assert.throws(()=>mobileSettings({...lan,ERP_MOBILE_LAN_CLIENT_IP:ip}),ip);
});
test('LAN preserves isolated DB and explicit synthetic consent checks',()=>{
  for(const changes of [{ERP_MOBILE_DATABASE_URL:lan.ERP_MOBILE_DATABASE_URL.replace('education_erp_test_mobile_01','education_erp')},{ERP_MOBILE_DATABASE_URL:lan.ERP_MOBILE_DATABASE_URL.replace('127.0.0.1','192.168.1.9')},{ERP_MOBILE_SYNTHETIC_ONLY:'NO'},{ERP_MOBILE_ACCESS:'invalid'}]) assert.throws(()=>mobileSettings({...lan,...changes}));
});
test('only configured phone and laptop can request the exact Host',()=>{
  const c=mobileSettings(lan);
  for(const ip of [c.host,c.clientIp]) assert.equal(isAllowedLanRequest(c,ip,'192.168.1.9:4173'),true);
  for(const ip of ['192.168.1.11','127.0.0.1','8.8.8.8',undefined]) assert.equal(isAllowedLanRequest(c,ip,'192.168.1.9:4173'),false);
  for(const host of ['localhost:4173','192.168.1.9','example.com',undefined]) assert.equal(isAllowedLanRequest(c,c.clientIp,host),false);
});
test('private IP validation does not accept non-RFC1918 ranges or noncanonical IPs',()=>{
  for(const ip of ['10.0.0.1','172.16.0.1','172.31.255.254','192.168.1.9']) assert.equal(isPrivateLanIPv4(ip),true);
  for(const ip of ['172.15.0.1','172.32.0.1','169.254.0.1','127.0.0.1','192.168.01.9','192.168.1.256','::1','0.0.0.0']) assert.equal(isPrivateLanIPv4(ip),false);
});
test('listener refuses IP not assigned to a real local IPv4 interface',()=>{
  const mock={WiFi:[{internal:false,family:'IPv4',address:'192.168.1.9'}],Loopback:[{internal:true,family:'IPv4',address:'127.0.0.1'}]};
  assert.doesNotThrow(()=>assertLocalLanAddress('192.168.1.9',mock));
  for(const ip of ['192.168.1.10','0.0.0.0','127.0.0.1']) assert.throws(()=>assertLocalLanAddress(ip,mock));
});
