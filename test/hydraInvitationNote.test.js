import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const site=read('src/PublicSite.jsx');
const css=read('src/hydra-public-home.css');

test('anonymous Hydra invitation is a physical note with current household language',()=>{
 for(const phrase of ['A note delivered without a name','To whoever this reaches,','Far from the roads of Doma','its doors open to more than those who share its blood','A friend of the house']){
  assert.ok(site.includes(phrase),phrase);
 }
 assert.doesNotMatch(site,/A LETTER WITHOUT A SIGNATURE|Beneath the Eclipse|Rumors have a way of reaching/);
 assert.match(site,/public-letter-paper/);
 assert.match(site,/public-letter-wax/);
 assert.match(css,/\.order-public \.public-letter-paper/);
 assert.match(css,/\.order-public \.public-letter-wax/);
 assert.match(css,/clip-path:none!important/);
});
test('invitation preserves dismissal, keyboard Escape, overlay click and story navigation',()=>{
 assert.match(site,/aria-label="Close invitation"/);
 assert.match(site,/aria-modal="true" aria-labelledby="invitation-title"/);
 assert.match(site,/e\.key==='Escape'/);
 assert.match(site,/e\.target===e\.currentTarget\)setLetterOpen\(false\)/);
 assert.match(site,/document\.querySelector\('#about'\)\?\.scrollIntoView/);
 assert.match(css,/\.public-letter-close:focus-visible/);
});
