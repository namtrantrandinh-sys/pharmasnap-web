const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const crypto = require('node:crypto');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
require('./emergency-copy.cjs').check(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
// Languages tile: all thirty of the app's languages, 24 read aloud and 6 on screen only,
// and the big numeral is the spoken count (app: src/lib/langCodes.ts + openaiVoice.ts).
{
  const page=fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/<!--[\s\S]*?-->/g,'');
  const list=name=>[...(page.match(new RegExp(`data-lang-list="${name}">([\\s\\S]*?)</ul>`))||[,''])[1].matchAll(/<li lang="([a-z]+)/g)].map(m=>m[1]);
  const spoken=list('spoken'),screen=list('screen');
  assert.deepEqual(spoken,['en','vi','zh','es','ko','hi','fil','it','ar','fr','de','el','pt','ru','ja','th','tr','ta','id','ne','ur','fa','pl','uk']);
  assert.deepEqual(screen,['pa','bn','km','my','si','sm']);
  assert.equal(new Set([...spoken,...screen]).size,30);
  assert.equal(Number(page.match(/id="languages">\s*<h2><span class="n">(\d+)/)[1]),spoken.length);
  assert(!/and \d+ more/.test(page),'No "and N more": every language is listed');
}
const output = process.env.PHARMASNAP_SCREENSHOTS_DIR;
if (output) fs.mkdirSync(output,{recursive:true});
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'demo-samples.js'),'utf8'),context);
const {samples,locales}=context.window.PharmaSnapSamples;
const languages=Object.keys(locales);
const manifest=JSON.parse(fs.readFileSync(path.join(root,'audio/manifest.json'),'utf8')).recordings;
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
for(const [mode,translations] of Object.entries(samples)) {
  assert.deepEqual(Object.keys(translations),languages,`Every ${mode} sample has every language`);
  for(const language of languages) {
    const name=`${mode}-${language}.mp3`,record=manifest[name];
    assert(record,`Audio manifest includes ${name}`);
    assert.equal(record.script_sha256,hash(translations[language].response),`Recording script matches text: ${name}`);
    assert.equal(record.audio_sha256,hash(fs.readFileSync(path.join(root,'audio',name))),`Recording bytes match manifest: ${name}`);
    assert.equal(record.voice,locales[language].voice);
  }
}
assert.equal(Object.keys(manifest).length,languages.length*Object.keys(samples).length);
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.mp4':'video/mp4','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const filename=path.join(root,pathname==='/'?'index.html':pathname);
  fs.readFile(filename,(error,data)=>{if(error){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'application/octet-stream','Content-Length':data.length});res.end(data);});
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}`;
  // The film button sits in the opening's button row with the App Store badge, as tall
  // as the badge: beside it, or under it where a narrow phone wraps the row.
  const playBesideBadge=async(page,size,when)=>{
    const play=await page.locator('.hero-copy .ctas .hero-play').boundingBox(),badge=await page.locator('.hero-copy .ctas .store-badge').boundingBox();
    assert(play&&badge,`Film button and badge in the opening${when} at ${size.width}`);
    assert(Math.abs(play.height-badge.height)<=1,`Film button as tall as the badge${when} at ${size.width} (${play.height}, ${badge.height})`);
    const beside=Math.abs((play.y+play.height/2)-(badge.y+badge.height/2))<=1&&play.x>=badge.x+badge.width;
    const under=play.y>=badge.y+badge.height&&Math.abs((play.x+play.width/2)-(badge.x+badge.width/2))<=1;
    assert(beside||under,`Film button beside or under the badge${when} at ${size.width}`);
    assert(play.x>=0&&play.x+play.width<=size.width&&play.y+play.height<=await page.evaluate(()=>scrollY+innerHeight),`Film button on the first screen${when} at ${size.width}`);
  };
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    for(const size of [{width:1440,height:1000},{width:820,height:1000},{width:390,height:844},{width:320,height:750}]) {
      await page.setViewportSize(size);await page.goto(base);await page.locator('.hero-screen > img').evaluate(img=>img.decode());
      assert.equal(await page.locator('.lede').textContent(),'Ask about any health concern, snap your medicines, sync your watch and keep a private journal. In your language.');
      const title=await page.evaluate(()=>['.hero-headline','.hero-answer'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.left,r.right]}));assert(title.every(([l,r])=>l>=0&&r<=size.width),`Both title lines fit at ${size.width}: ${title}`);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert.equal(await page.locator('.hero-screen > img').getAttribute('src'),'/img/app/01-home-pal-660.webp');
      const phone=await page.locator('.hero-phone').boundingBox(),copy=await page.locator('.hero-copy').boundingBox();assert(phone.x>=0&&phone.x+phone.width<=size.width,`The app preview fits at ${size.width}`);assert(phone.y>=copy.y+copy.height-1,`The app preview sits under the words at ${size.width}`);assert(Math.abs(phone.x+phone.width/2-size.width/2)<=2,`The app preview is centred at ${size.width}`);
      assert((await page.locator('#ingredients').textContent()).includes('do not prove absence or allergy suitability'));
      assert((await page.locator('#ingredients').textContent()).includes('If you have a severe allergy or are at risk of anaphylaxis, speak with your pharmacist or doctor before using the product.'));
      assert((await page.locator('#health-details').textContent()).includes('can use the medicines, allergies and conditions you saved'));
      assert((await page.locator('#health').textContent()).includes('not a complete check of every interaction'));
      assert((await page.locator('#health').textContent()).includes('with your permission'));
      assert((await page.locator('#medicine-reminders').textContent()).includes('your own directions'));
      assert.equal(await page.locator('#pharmacy-search').count(),0,'Old Google pharmacy search is removed');
      assert((await page.locator('#pharmacies').textContent()).includes('Across Australia'));
      // Stock and prices: one plain line by the map, never a card, a heading or the page's description.
      const line=await page.locator('#pharmacies #nearby-products').textContent();
      assert(line.includes('some pharmacies’ online stock and prices')&&line.includes('Many are not covered')&&line.includes('stock is not guaranteed'),line);
      assert.equal((await page.locator('main').innerText()).match(/\bprices?\b/gi).length,1,'Prices are mentioned once');
      assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('h1,h2,h3,title,meta[content]')].map(e=>e.content||e.textContent).filter(t=>/price|compare|stock/i.test(t))),[],'No heading or description leads with them');
      assert.equal(await page.locator('.pfs-preview').count(),0,'The design previews have their own page');
      // App Store: every store link is the one listing, and the hero badge shows.
      const storeLinks=await page.locator('a[href*="apps.apple.com"]').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
      assert(storeLinks.length>=4,'Header, hero, closing and end-card store links');
      assert(storeLinks.every(href=>href==='https://apps.apple.com/app/id6800983602'),storeLinks.join());
      assert(await page.locator('.hero-copy .store-badge img').isVisible());
      assert(await page.locator('.bar-get').isVisible(),`Get the app visible at ${size.width}`);
      // The button tells the film's true length (read from the file's own header).
      const film=fs.readFileSync(path.join(root,'media/pharmasnap-promo.mp4')),at=film.indexOf('mvhd')+4,long=film[at]?0:film.readUInt32BE(at+16)/film.readUInt32BE(at+12);
      assert.equal(await page.locator('.hero-play-time').textContent(),`${Math.floor(long/60)}:${String(Math.floor(long%60)).padStart(2,'0')}`,'The length on the film button');
      // The film button sits with the badge, it is glass, and nothing of the film loads before a press.
      await playBesideBadge(page,size,'');
      assert.notEqual(await page.locator('.hero-play').evaluate(a=>getComputedStyle(a).backdropFilter),'none',`The film button is glass at ${size.width}`);
      assert.equal(await page.locator('.promo-video').getAttribute('src'),null);
      assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(entry=>entry.name.includes('/media/'))),false);
      if(output) await page.screenshot({path:path.join(output,`homepage-v2-${size.width}.png`)});
    }
    // Reduce Motion: none of the round-2 motion runs (this page was opened with reducedMotion 'reduce').
    assert.equal(await page.evaluate(()=>document.getAnimations().some(a=>/^m2-/.test(a.animationName))),false,'No motion under Reduce Motion');
    // Motion on: the hero opening finishes fully visible, with no sideways scroll, at phone and desktop width.
    {
      const moving=await browser.newPage({reducedMotion:'no-preference'});
      for(const size of [{width:390,height:844},{width:1440,height:1000}]) {
        await moving.setViewportSize(size);await moving.goto(base);
        assert(await moving.evaluate(()=>document.getAnimations().some(a=>a.animationName==='m2-enter')),'Hero opening runs');
        await moving.waitForFunction(()=>document.getAnimations().filter(a=>['m2-enter','m2-pop','m2-art'].includes(a.animationName)).every(a=>a.playState==='finished'),null,{timeout:5000});
        assert.equal(await moving.locator('.hero--illustrated .lede').evaluate(el=>getComputedStyle(el).opacity),'1');
        await playBesideBadge(moving,size,' after the opening');
        for(const sel of ['.mix','.lang-lists','.service-card','.t-lineup','.docs-lens-host','.t-map','.closing']) {
          await moving.locator(sel).first().scrollIntoViewIfNeeded();
          assert.equal(await moving.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`No sideways scroll with motion at ${sel} ${size.width}`);
        }
      }
      // Lower page, interactive (motion.js): language buttons, spotlight, magnifier, sparks.
      const pageErrors=[];moving.on('pageerror',e=>pageErrors.push(String(e)));
      await moving.goto(base);
      await moving.locator('.t-lineup').scrollIntoViewIfNeeded();
      const lineupBox=await moving.locator('.t-lineup').boundingBox();
      await moving.mouse.move(lineupBox.x+lineupBox.width*.62,lineupBox.y+lineupBox.height*.5,{steps:5});
      await moving.waitForFunction(()=>document.querySelector('.labels li:nth-child(3)').classList.contains('is-on'),null,{timeout:3000});
      await moving.locator('.docs-lens-host').scrollIntoViewIfNeeded();
      const docsBox=await moving.locator('.docs-lens-host img').boundingBox();
      await moving.mouse.move(docsBox.x+docsBox.width*.4,docsBox.y+docsBox.height*.4,{steps:5});
      await moving.waitForTimeout(1500);
      const lens=await moving.locator('.lens').boundingBox();
      assert(Math.abs(lens.x+lens.width/2-(docsBox.x+docsBox.width*.4))<12&&Math.abs(lens.y+lens.height/2-(docsBox.y+docsBox.height*.4))<12,'Magnifier stays under the mouse');
      await moving.locator('.lang-lists').scrollIntoViewIfNeeded();
      await moving.getByRole('button',{name:'Tiếng Việt'}).click();
      assert.equal(await moving.locator('.lang-say-text').textContent(),'Xin chào');
      assert.equal(await moving.getByRole('button',{name:'Tiếng Việt'}).getAttribute('aria-pressed'),'true');
      assert(await moving.locator('#languages').evaluate(el=>el.classList.contains('is-talking')),'Waveform talks for a spoken language');
      await moving.getByRole('button',{name:'Gagana Samoa'}).click();
      assert.equal(await moving.locator('.lang-say-note').textContent(),'On screen only');
      assert(await moving.locator('#languages').evaluate(el=>el.classList.contains('is-silent')),'Waveform lies flat for an on-screen-only language');
      // The film plays over a page that holds still (founder: the video was "lagging a bit"):
      // no animation runs behind it, no blur under it, and motion.js loops stop
      // (the magnifier stays put). All of it carries on once the film closes.
      // CSS animations only: a short transition from the last click may still be finishing.
      const behind=()=>moving.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&!a.effect.target.closest('.promo')).map(a=>`${a.constructor.name}:${a.animationName||a.transitionProperty}`));
      const animating=async()=>(await behind()).filter(name=>name.startsWith('CSSAnimation')).length;
      const lensAt=()=>moving.locator('.lens').evaluate(el=>el.style.translate);
      await moving.mouse.move(2,2);
      await moving.locator('.docs-lens-host').scrollIntoViewIfNeeded();
      await moving.evaluate(()=>document.querySelector('[data-promo-open]').click());
      assert(await moving.locator('#promo').evaluate(dialog=>dialog.open));
      assert.equal(await animating(),0,'Nothing animates behind the film');
      assert.equal(await moving.locator('#promo').evaluate(dialog=>getComputedStyle(dialog,'::backdrop').backdropFilter),'none','No blur under the film');
      const held=await lensAt();await moving.waitForTimeout(500);
      assert.equal(await lensAt(),held,'Magnifier holds still behind the film');
      await moving.keyboard.press('Escape');
      await moving.waitForFunction(()=>!document.documentElement.classList.contains('is-promo'),null,{timeout:3000});
      assert(await animating()>0,'Page motion carries on after the film');
      const resumed=await lensAt();await moving.waitForTimeout(500);
      assert.notEqual(await lensAt(),resumed,'Magnifier moves again after the film');
      assert.deepEqual(pageErrors,[]);
      await moving.close();
    }
    // Reduce Motion: the language chips still work as buttons; nothing else is added.
    await page.locator('.lang-lists').scrollIntoViewIfNeeded();
    await page.getByRole('button',{name:'Español'}).click();
    assert.equal(await page.locator('.lang-say-text').textContent(),'Hola');
    assert.equal(await page.locator('.spark, .glare, .spot, .ripple, .closing h2 .w').count(),0,'No interactive motion under Reduce Motion');
    // The opening stays simple (round 6): the title, one line, two buttons and the app.
    assert.equal(await page.locator('.hero-highlights, .hero-kicker, .hero-methods, .hero-explore, .hero-scroll-hint').count(),0,'Nothing else in the opening');
    assert.equal(await page.locator('.hero-copy .ctas > a').count(),2,'Two buttons in the opening');
    assert.equal(await page.locator('.hero-copy p').count(),1,'One line under the title');
    // Pressing play opens the film over the page; Escape closes and pauses it.
    await page.setViewportSize({width:1440,height:1000});await page.goto(base);
    await page.locator('.hero-play').click();
    assert(await page.locator('#promo').evaluate(dialog=>dialog.open));
    assert((await page.locator('.promo-video').evaluate(video=>video.currentSrc)).endsWith('/media/pharmasnap-promo.mp4'));
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#promo').evaluate(dialog=>dialog.open),false);
    // The dialog's close event is queued, so wait for its handler to run.
    await page.waitForFunction(()=>document.querySelector('.promo-video').paused&&document.activeElement.classList.contains('hero-play'),null,{timeout:5000});
    // Regression from the owner UI review: decorative artwork must never cover
    // sign-in copy on a small screen. No account request is allowed in this check.
    await page.route('https://rcsuzwkivqejkxdjbhks.supabase.co/**', route=>route.abort());
    for(const colorScheme of ['light','dark']) for(const width of [375,768,1440]) {
      await page.emulateMedia({colorScheme});
      await page.setViewportSize({width,height:1000});
      await page.goto(`${base}/admin/index.html`);
      assert(await page.locator('#login').isVisible());
      assert(await page.locator('#tools').isHidden());
      assert(await page.locator('.sidebar').evaluate(el=>getComputedStyle(el).display==='none'));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      assert(await page.locator('.auth-intro').evaluate(el=>{
        const art=el.querySelector('.auth-illustration').getBoundingClientRect();
        return !art.width||!art.height||Array.from(el.querySelectorAll('h1,p')).every(t=>{
          const r=t.getBoundingClientRect();
          return !(art.left<r.right&&art.right>r.left&&art.top<r.bottom&&art.bottom>r.top);
        });
      }),`Owner sign-in artwork must not cover copy: ${width}/${colorScheme}`);
      assert(await page.locator('#password').evaluate(el=>el.getBoundingClientRect().height>=48));
    }
    await page.emulateMedia({colorScheme:'light'});
    // The current public preview is intentionally silent and has two sample
    // screens. Retired recordings above remain integrity-checked assets, not
    // evidence of audio playback or features in the current preview.
    await page.setViewportSize({width:1050,height:1100});
    const requests=[];
    page.on('request',r=>requests.push(r.url()));
    await page.goto(`${base}/preview.html#conversation`);
    assert.equal(await page.locator('#answer-language option').count(),2);
    assert.equal(await page.locator('#voice-language option').count(),2);
    assert.equal(await page.locator('audio, video, input[type="file"]').count(),0);
    assert((await page.locator('.demo-intro').textContent()).includes('Sample screens only'));
    for(const language of ['en','vi']) {
      await page.selectOption('#answer-language',language);
      await page.click('#play-conversation');
      assert(await page.locator('#play-conversation').isDisabled());
      assert(await page.locator('#stop-conversation').isVisible());
      await page.waitForFunction(expected=>document.querySelector('#conversation-title').textContent===expected,language==='vi'?'Đang nghe…':'Listening…');
      await page.waitForFunction(expected=>document.querySelector('#conversation-title').textContent===expected,language==='vi'?'Đang suy nghĩ…':'Thinking…');
      await page.waitForFunction(expected=>document.querySelector('#conversation-title').textContent===expected,language==='vi'?'Đang nói…':'Speaking…');
      assert((await page.locator('.demo-orbit').getAttribute('class')).includes('is-active'));
      await page.waitForFunction(()=>document.querySelector('#conversation-title').textContent==='Preview complete');
      assert(await page.locator('#stop-conversation').isHidden());
      assert(await page.locator('#play-conversation').isEnabled());
    }
    await page.selectOption('#voice-language','vi');
    assert((await page.locator('#language-note').textContent()).includes('No speech is generated'));
    await page.click('#play-conversation');await page.click('#stop-conversation');
    assert.equal(await page.locator('#conversation-title').textContent(),'Preview stopped');
    await page.click('#play-conversation');await page.selectOption('#answer-language','en');
    assert(await page.locator('#stop-conversation').isHidden());
    await page.click('#play-conversation');await page.locator('.demo-tabs a[href="#documents"]').click();
    await page.waitForFunction(()=>!document.querySelector('#documents').hidden);
    assert(await page.locator('#documents').isVisible());
    assert(await page.locator('#conversation').isHidden());
    assert.equal(await page.locator('.demo-orbit.is-active').count(),0);
    for(const name of ['Medicine pack','Blood test']) await page.uncheck(`input[value="${name}"]`);
    assert(await page.locator('#ask-documents').isDisabled());
    assert.equal(await page.locator('#document-count').textContent(),'0 sample items selected');
    await page.check('input[value="Hospital report"]');
    assert(await page.locator('#ask-documents').isEnabled());
    assert.equal(await page.locator('#document-count').textContent(),'1 sample item selected');
    await page.click('#ask-documents');
    await page.waitForFunction(()=>!document.querySelector('#conversation').hidden);
    assert((await page.locator('.demo-transcript').textContent()).includes('Hospital report'));
    assert((await page.locator('.demo-transcript').textContent()).includes('not your health records'));
    await page.goto(`${base}/preview.html#unknown`);assert(await page.locator('#conversation').isVisible());
    await page.click('#play-conversation');
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
    assert.equal(await page.locator('#conversation-title').textContent(),'Preview paused');
    assert(await page.locator('#stop-conversation').isHidden());
    for(const mode of ['conversation','documents']) for(const width of [1440,820,390,320]) {
      await page.setViewportSize({width,height:844});await page.goto(`${base}/preview.html#${mode}`);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`No preview overflow: ${mode}/${width}`);
    }
    assert.equal(requests.some(url=>!url.startsWith(base)),false,'Preview uses no external AI or upload requests');
    assert.equal(requests.some(url=>/\/audio\//.test(url)),false,'Silent design preview requests no speech asset');
    assert.deepEqual(errors,[]);
    console.log(`PASS: ${Object.keys(manifest).length} retired recording/script hashes; current homepage claims and four viewports; owner sign-in geometry/light/dark; silent EN/VI preview states, completion/cancellation, selected documents, privacy and routing.`);
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
