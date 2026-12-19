import { test, expect, type Locator } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const widths=[375,390,768,1024,1440,1920];
async function enter(page, reduced=true) {
  if(reduced) await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  if(!reduced) await page.getByRole('button',{name:'Skip intro'}).click();
  await expect(page.locator('html')).toHaveAttribute('data-entrance','interactive');
}
async function accessible(page) {
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
 expect(result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
}
async function expectWordmark(image: Locator, filename: string) {
  await expect(image).toHaveAttribute('src', new RegExp(`/brand/${filename}\\.svg$`));
  await expect.poll(() => image.evaluate(node => {
    const element = node as HTMLImageElement;
    const { width, height } = element.getBoundingClientRect();
    return element.complete && element.naturalWidth > 0
      && Math.abs(height - width * element.naturalHeight / element.naturalWidth) < 1;
  })).toBe(true);
}

for(const width of widths) test(`journeys and layout at ${width}px`,async({page,browserName})=>{
 await page.setViewportSize({width,height:900});
 const errors:string[]=[]; const failures:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().startsWith('http://127.0.0.1')&&r.status()>=400)failures.push(`${r.status()} ${r.url()}`)});
 await enter(page);
 await expectWordmark(page.locator('.nav-brand img'), 'akshaj-amber-nav');
 await expect(page.getByRole('heading',{name:'Akshaj.',exact:true}).first()).toBeVisible();
 await expect(page.getByRole('button',{name:'Inspect gun',exact:true})).toBeEnabled();
 await page.screenshot({path:`verification/prelaunch/${browserName}-${width}-hero.png`});
 await accessible(page);
 await page.getByRole('button',{name:'Parts index',exact:true}).click();
 await expect(page.locator('.parts-dialog')).toBeVisible();
 await page.getByRole('button',{name:'Return to loadout',exact:true}).focus();
 await page.keyboard.press('Shift+Tab');
 expect(await page.evaluate(()=>!!document.activeElement?.closest('.parts-dialog'))).toBe(true);
 await page.getByRole('searchbox').fill('nonexistent'); await expect(page.getByText('No matching parts.')).toBeVisible();
 await page.getByRole('searchbox').fill('core');
 await page.locator('[data-part-id="core"]').click();
 await page.screenshot({path:`verification/prelaunch/${browserName}-${width}-parts.png`});
 await accessible(page);
 await page.getByRole('button',{name:'Inspect equipped project'}).click();
 await expect(page.locator('.core-dialog')).toBeVisible();
 for(const label of ['Interface','Logic','Data']) await page.locator('.inspect-hotspots').getByRole('button',{name:label}).click();
 await page.getByRole('button',{name:'Open project details'}).click();
 await expect(page.locator('.pd-dialog')).toBeVisible();await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Inspect gun',exact:true}).click();
 await expect(page.getByRole('region',{name:'Gun inspection view'})).toBeFocused();
 for(const key of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home']) await page.keyboard.press(key);
 const surface=page.locator('.gun-gesture-surface');const box=await surface.boundingBox();
 if(box){await page.mouse.move(box.x+box.width*.4,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.6,box.y+box.height*.6,{steps:5});await page.mouse.up();}
 await page.getByRole('button',{name:'Reset view',exact:true}).click();
 await page.getByRole('button',{name:'Parts index',exact:true}).click();
 await expect(page.getByRole('searchbox')).toBeFocused();await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 await expect(page.getByRole('button',{name:'Inspect gun',exact:true})).toBeFocused();
 if(width<=760){await page.getByRole('button',{name:'Menu',exact:true}).click();await expect(page.locator('#site-navigation')).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Menu',exact:true})).toBeFocused();}
 await page.getByRole('link',{name:'Explore projects',exact:true}).click();
 await expect(page).toHaveURL(/#projects$/);
 await page.screenshot({path:`verification/prelaunch/${browserName}-${width}-projects.png`});
 for(const project of ['exHacker','Qravikon','SynchroRAG']){
   await page.getByRole('button',{name:`Equip ${project} core`,exact:true}).click();
   await expect(page.locator('.equipped-copy h3')).toHaveText(project);
   const trigger=page.getByRole('button',{name:`Inspect ${project}`,exact:true});await trigger.click();
   await expect(page.locator('.pd-dialog h2')).toHaveText(project);
   const tabs=page.locator('.pd-tabs [role=tab]');
   for(let i=0;i<3;i++){await tabs.nth(i).click();await expect(tabs.nth(i)).toHaveAttribute('aria-selected','true');}
   await tabs.nth(2).press('Home');await expect(tabs.first()).toHaveAttribute('aria-selected','true');
   await tabs.first().press('End');await expect(tabs.last()).toBeFocused();
   const stage=page.locator('.pd-stage');await stage.scrollIntoViewIfNeeded();await stage.focus();
   for(const key of ['ArrowLeft','ArrowUp','1','2','3','Home'])await stage.press(key);
   await page.getByRole('button',{name:'Reset project model view'}).click();
   if(project==='Qravikon') {await page.locator('.pd-dialog').evaluate(n=>n.scrollTop=0);await page.screenshot({path:`verification/prelaunch/${browserName}-${width}-dialog.png`});await accessible(page);}
   await page.keyboard.press('Escape');await expect(trigger).toBeFocused();
 }
 await page.locator('#about').scrollIntoViewIfNeeded();
 for(const tab of ['Background','Build Philosophy','Journey']) {await page.getByRole('tab',{name:tab,exact:true}).click();await expect(page.getByRole('tab',{name:tab,exact:true})).toHaveAttribute('aria-selected','true');}
 await page.getByRole('tab',{name:'Journey',exact:true}).press('Home');await expect(page.getByRole('tab',{name:'Background',exact:true})).toBeFocused();
 await page.getByRole('button',{name:/Copy Discord/}).click();await expect(page.locator('.profile-copy-status')).toHaveText(/Username copied|Username: n0tsync/);
 await page.screenshot({path:`verification/prelaunch/${browserName}-${width}-about.png`});await accessible(page);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await expectWordmark(page.locator('.footer-brand img'), 'akshaj-amber');
 await page.getByRole('link',{name:'Akshaj, back to top'}).click();await expect(page).toHaveURL(/#loadout$/);
 expect(errors).toEqual([]);expect(failures).toEqual([]);
});
test('blocked storage, fragment landing and motion controls',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError')}}));
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/#about');
 await expect(page.locator('html')).toHaveAttribute('data-entrance','interactive');await expect(page.getByRole('tab',{name:'Background',exact:true})).toBeInViewport();
 await page.getByRole('link',{name:'Akshaj, back to top'}).click();await page.getByRole('button',{name:'Enable motion',exact:true}).click();await expect(page.locator('html')).toHaveAttribute('data-motion','on');
 await page.getByRole('button',{name:'Pause motion',exact:true}).click();await expect(page.locator('html')).toHaveAttribute('data-motion','off');
});
test('normal entrance, animation and drag preview',async({page})=>{
 await page.goto('/');
 const loaderMark = page.locator('.entrance-wordmark');
 await expectWordmark(loaderMark.locator('img'), 'akshaj-amber');
 await expect(loaderMark).toHaveCSS('opacity', '1');
 await expect(page.locator('html')).toHaveAttribute('data-entrance','interactive',{timeout:30000});
 const nav = page.getByRole('link', { name: 'Akshaj, home' });
 const navBefore = await nav.boundingBox();
 await page.evaluate(() => scrollTo({ top: innerHeight * .65, behavior: 'instant' }));
 await expect(nav).toBeInViewport({ ratio: 1 });
 await expect(page.locator('.site-header')).toHaveCSS('opacity', '1');
 expect(await nav.boundingBox()).toEqual(navBefore);
 await page.getByRole('link',{name:'Explore projects',exact:true}).click();
 const preview=page.locator('.core-preview').nth(1);await expect(preview).toHaveAttribute('data-live','true');
 const b=(await preview.boundingBox())!;await page.mouse.move(b.x+b.width*.3,b.y+b.height*.5);await page.mouse.down();await page.mouse.move(b.x+b.width*.7,b.y+b.height*.5,{steps:10});await page.mouse.up();
 await expect(preview).toHaveAttribute('aria-pressed','false');await preview.press('Enter');await expect(preview).toHaveAttribute('aria-pressed','true');
 await expectWordmark(nav.locator('img'), 'akshaj-violet-nav');
 await page.getByRole('button',{name:'Inspect Qravikon',exact:true}).click();await page.locator('.pd-stage').focus();await page.keyboard.press('ArrowRight');await expect(page.getByRole('button',{name:'Resume motion',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Resume motion',exact:true}).click();await expect(page.locator('.pd-dialog').getByRole('button',{name:'Pause motion',exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
 await page.locator('.site-footer').scrollIntoViewIfNeeded();
 await expectWordmark(page.locator('.profile-wordmark'), 'ak-violet');
 await expectWordmark(page.locator('.footer-brand img'), 'akshaj-violet');
});
test('WebGL unavailable keeps portfolio usable',async({page})=>{
 await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(String(type).startsWith('webgl'))return null;return get.call(this,type,...args)} as typeof get;});
 await page.goto('/');await expect(page.getByRole('button',{name:'Artwork preview'})).toBeVisible({timeout:30000});await page.getByRole('button',{name:'Artwork preview'}).click();
 await expect(page.locator('html')).toHaveAttribute('data-entrance','interactive');await page.getByRole('link',{name:'Explore projects',exact:true}).click();await page.getByRole('button',{name:'Inspect exHacker',exact:true}).click();await expect(page.locator('.pd-dialog h2')).toHaveText('exHacker');await expect(page.locator('.pd-poster')).toBeVisible();
});
test('production CSP permits local scenes and dialogs',async({page})=>{
 const config=JSON.parse(await (await import('node:fs/promises')).readFile('vercel.json','utf8'));
 const policy=config.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
 await page.route('**/*',async route=>{const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'content-security-policy':policy}})});
 await page.addInitScript(()=>{window['cspViolations']=[];document.addEventListener('securitypolicyviolation',e=>window['cspViolations'].push(e.violatedDirective))});
 await enter(page);await expect(page.getByRole('button',{name:'Inspect gun',exact:true})).toBeEnabled();await page.getByRole('link',{name:'Explore projects',exact:true}).click();await page.getByRole('button',{name:'Inspect Qravikon',exact:true}).click();await expect(page.locator('.pd-dialog h2')).toHaveText('Qravikon');
 expect(await page.evaluate(()=>window['cspViolations'])).toEqual([]);
});
test('failed optional chunks preserve the portfolio',async({page})=>{
 await page.route('**/assets/CardCoreCanvas-*.js',r=>r.abort());
 await page.route('**/assets/ProjectDetails-*.js',r=>r.abort());
 await enter(page);await page.getByRole('link',{name:'Explore projects',exact:true}).click();
 await page.getByRole('button',{name:'Equip Qravikon core',exact:true}).click();await expect(page.locator('.equipped-copy h3')).toHaveText('Qravikon');
 await page.getByRole('button',{name:'Inspect Qravikon',exact:true}).click();await expect(page.getByRole('heading',{name:'Project details couldn’t load'})).toBeVisible();await page.getByRole('button',{name:'Return to projects',exact:true}).click();await expect(page.getByRole('button',{name:'Inspect Qravikon',exact:true})).toBeFocused();
});
test('all collectible parts remain selectable',async({page})=>{
 await enter(page);await page.getByRole('button',{name:'Parts index',exact:true}).click();
 const assemblies=await page.locator('.part-rows button').allTextContents();let count=0;
 for(const name of assemblies){
   await page.locator('.part-rows button').filter({hasText:name.replace(/\s+/g,' ').trim()}).first().click();
   const ids=await page.locator('[data-part-id]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-part-id')));
   for(const id of ids){const button=page.locator(`[data-part-id="${id}"]`);await button.click();await expect(button).toHaveAttribute('aria-pressed','true');count++;}
   await page.getByRole('button',{name:'Assemblies',exact:true}).click();
 }
 expect(count).toBe(324);
});
test('context loss switches to artwork',async({page})=>{
 await enter(page);await expect(page.getByRole('button',{name:'Inspect gun',exact:true})).toBeEnabled();
 await page.locator('.scene canvas').evaluate((canvas:HTMLCanvasElement)=>canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext());
 await expect(page.locator('.scene-poster')).toBeVisible();await expect(page.getByRole('button',{name:'Inspect gun',exact:true})).toBeDisabled();
 await page.getByRole('link',{name:'Explore projects',exact:true}).click();await page.getByRole('button',{name:'Inspect exHacker',exact:true}).click();await expect(page.locator('.pd-dialog h2')).toHaveText('exHacker');
});
test('320px reflow and short landscape dialogs',async({page})=>{
 for(const viewport of [{width:320,height:640},{width:667,height:375}]) {
   await page.setViewportSize(viewport);await enter(page);
   await page.getByRole('button',{name:'Parts index',exact:true}).click();await expect(page.getByRole('searchbox')).toBeVisible();await page.keyboard.press('Escape');
   await page.getByRole('link',{name:'Explore projects',exact:true}).click();await page.getByRole('button',{name:'Inspect Qravikon',exact:true}).click();
   expect(await page.locator('.pd-dialog').evaluate(n=>n.scrollWidth<=n.clientWidth+1)).toBe(true);
   await page.getByRole('button',{name:'Close',exact:true}).click();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
test('touch scroll, rotation and pinch keep controls usable',async({browser,browserName})=>{
 test.skip(browserName!=='chromium','Real touch sequence uses Chromium CDP; touch hardware is not available.');
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const page=await context.newPage();await enter(page);await page.getByRole('link',{name:'Explore projects',exact:true}).tap();
 await page.locator('.core-preview').nth(1).tap();await expect(page.locator('.equipped-copy h3')).toHaveText('Qravikon');
 await page.getByRole('link',{name:'Akshaj, home',exact:true}).tap();await page.getByRole('button',{name:'Inspect gun',exact:true}).tap();
 const session=await context.newCDPSession(page);const area=(await page.locator('.gun-gesture-surface').boundingBox())!;
 const x=area.x+area.width/2,y=area.y+area.height/2;
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x-30,y,id:0},{x:x+30,y,id:1}]});
 await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-60,y,id:0},{x:x+60,y,id:1}]});
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.getByRole('button',{name:'Reset view',exact:true}).tap();await page.getByRole('button',{name:'Exit inspection',exact:true}).tap();
 await expect(page.getByRole('button',{name:'Inspect gun',exact:true})).toBeVisible();await context.close();
});

test('Into the Core stays pinned and reversible through the project reveal',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  await page.setViewportSize({width:1024,height:768});
  await enter(page,false);
  const stage=page.locator('#loadout-scene');
  await expect(stage.locator('.scene')).toHaveAttribute('data-mode','live');
  const caption=stage.locator('.artifact-caption .micro');
  const deck=page.locator('.project-loadout');
  const header=await page.locator('.site-header').evaluate(el=>el.getBoundingClientRect().height);
  const length=await page.locator('#projects').evaluate(el=>el.getBoundingClientRect().top+scrollY)-header;
  const seek=(fraction:number)=>page.evaluate(top=>scrollTo({top,behavior:'instant'}),Math.round(fraction*length));
  const beats=[
    [.1,'Equipped collectible'],[.3,'Chamber alignment'],[.5,'Containment release'],
    [.7,'Event horizon'],[.9,'Project loadout'],
  ] as const;
  for(const reverse of [false,true]){
    for(const [fraction,name] of reverse?[...beats].reverse():beats){
      await seek(fraction);
      await expect(caption).toHaveText(name);
      await expect(stage).toHaveJSProperty('inert',fraction>=.2);
      expect((await stage.boundingBox())!.y).toBeCloseTo(header,0);
      if(fraction===.9){
        await expect(deck).toHaveCSS('clip-path',/^circle/);
        await expect(page.locator('.project-exit-rim')).toHaveCSS('opacity','1');
        const offset=await deck.evaluate(element=>{
          const rim=element.parentElement!.querySelector<HTMLElement>('.project-exit-rim')!;
          const center=element.querySelectorAll('.core-preview')[1].getBoundingClientRect();
          const bounds=element.getBoundingClientRect();
          return Math.hypot(
            bounds.left+parseFloat(rim.style.getPropertyValue('--rim-x'))-center.left-center.width/2,
            bounds.top+parseFloat(rim.style.getPropertyValue('--rim-y'))-center.top-center.height/2,
          );
        });
        expect(offset).toBeLessThan(1);
      }
    }
    if(!reverse){
      await seek(1);
      await expect(deck).toHaveCSS('clip-path','none');
      await expect(page.locator('.project-exit-rim')).toHaveCSS('opacity','0');
      await expect(page.locator('.core-preview').first()).toHaveAttribute('data-live','true');
    }
  }
  await seek(1);
  await seek(.55);
  await seek(0);
  await expect(stage.locator('.identity')).toHaveCSS('opacity','1');
  await page.getByRole('button',{name:'Inspect energy core'}).press('Enter');
  await expect(page.locator('.core-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(errors).toEqual([]);
});
