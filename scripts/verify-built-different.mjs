import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const base=process.env.PREVIEW_URL || 'http://127.0.0.1:3101';
for(const file of ['black-owls-hero.webp','black-owls-mobile.webp','black-owls-master.png']) assert(existsSync('apps/website/public/built-different/'+file),'Missing approved artwork: '+file);
const page=await fetch(base+'/builtdifferent');
assert.equal(page.status,200);
const html=await page.text();
for(const marker of ['BUILT','DIFFERENT','Black Owls','pocket-voice']) assert(html.includes(marker),marker);
for(const file of ['black-owls-hero.webp','black-owls-mobile.webp']) {const r=await fetch(base+'/built-different/'+file);assert.equal(r.status,200);assert(r.headers.get('content-type')?.startsWith('image/'));}
const old=await fetch(base+'/dogandpony',{redirect:'manual'});assert([301,302,307,308].includes(old.status));assert(old.headers.get('location')?.endsWith('/builtdifferent'));
const investor=await fetch(base+'/builtdifferent/intelligence',{redirect:'manual'});assert([401,403,302,303,307,308].includes(investor.status),'Investor dashboard missing or not protected');
console.log('PASS: presentation, artwork, redirect and unauthenticated access gate. Authenticated QA still required.');
