import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nextDelay,delays} from '../scripts/watch-scan-queue.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('watch interval backs off on empty queue and failures',()=>{
 assert.equal(nextDelay(0,'Scan batch finished. Cleared: 0 not cleared: 0 cleanup review: 0'),delays.idle);
 assert.equal(nextDelay(0,'Scan batch finished. Cleared: 2 not cleared: 0 cleanup review: 0'),delays.active);
 assert.equal(nextDelay(1,'Scan batch finished. Cleared: 0 not cleared: 1 cleanup review: 0'),delays.error);
 assert.equal(nextDelay(null,''),delays.error);
});
test('watch uses exact existing guarded worker; no public listener or bypass',()=>{
 const watch=read('scripts/watch-scan-queue.mjs');
 assert.match(watch,/scan-queue\.mjs/);assert.match(watch,/target,'--run'/);assert.match(watch,/failures>=5/);
 assert.doesNotMatch(watch,/createServer|listen\(/);
 const guard=read('scripts/scan-queue.mjs');
 assert.match(guard,/pg_try_advisory_lock/);assert.match(guard,/requireVerified:target==='production'/);
});
test('footer retains contact and social icons but no duplicate WhatsApp before legal links',()=>{
 const footer=read('src/components/layout/footer.jsx');
 const legal=footer.slice(footer.indexOf('className="footer-bottom"'),footer.indexOf('</footer>'));
 assert.doesNotMatch(legal,/WhatsApp|whatsappLabel|href=\{wa\}/);
 assert.match(legal,/s.footer.legal.map/);assert.match(footer,/WhatsApp us/);assert.match(footer,/<SocialLinks/);
});
test('live status uses bounded polling and separate rate budgets',()=>{
 const status=read('src/components/queued-uploads.jsx');
 assert.match(status,/12000:30000/);assert.match(status,/visibilityState==='hidden'/);assert.match(status,/controller\?\.abort/);
 assert.match(status,/items.some\(pending\)/);assert.match(status,/routerRef.current.refresh/);
 assert.match(read('src/app/api/talent-documents/route.js'),/v13-document-status:/);
 assert.match(read('src/app/api/demo-videos/route.js'),/v13-video-status:/);
});
test('new public design preserves CMS, recruitment photo, search and dashboard controls',()=>{
 const hero=read('src/components/home/recruitment-desk.jsx');
 assert.match(hero,/b\.image\|\|hero\.image/);assert.match(hero,/hero\.search/);assert.match(read('src/components/home/experience.jsx'),/home.sections.filter/);
 assert.match(read('src/components/layout/portal-shell.jsx'),/aria-controls="portal-sidebar"/);
 const css=read('src/styles/v14/home.css');assert.match(css,/@media\(max-width:760px\)/);assert.match(css,/@media\(max-width:360px\)/);
 const notification=read('src/styles/refresh/notifications.css');assert.match(notification,/prefers-reduced-motion/);assert.match(notification,/ic-attention-pulse 1.8s/);
});
