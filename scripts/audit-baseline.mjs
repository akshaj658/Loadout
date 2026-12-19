import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
const browser = await chromium.launch({channel:'chrome'});
const results=[];
for(const width of [375,390,768,1024,1440,1920]) {
 const context=await browser.newContext({viewport:{width,height:900}}); const page=await context.newPage();
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173');
 await page.waitForFunction(()=>document.documentElement.dataset.entrance==='interactive');
 await page.screenshot({path:`verification/prelaunch/before-${width}.png`});
 const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
 await page.getByRole('button',{name:'Parts index',exact:true}).click();
 await page.keyboard.press('Shift+Tab');
 const escaped=await page.evaluate(()=>!document.querySelector('.parts-panel').contains(document.activeElement));
 await page.keyboard.press('Escape');
 await page.locator('#projects').scrollIntoViewIfNeeded();
 await page.screenshot({path:`verification/prelaunch/before-projects-${width}.png`});
 await page.getByRole('button',{name:'Inspect Qravikon',exact:true}).click();
 await page.waitForTimeout(400);
 await page.screenshot({path:`verification/prelaunch/before-dialog-${width}.png`});
 results.push({width,errors,partsFocusEscaped:escaped,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),violations:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
 await context.close();
}
const p=await browser.newPage(); await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError')}})); const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto('http://127.0.0.1:4173');await p.waitForTimeout(1500);results.push({blockedStorageErrors:errors,rootEmpty:await p.locator('#root').evaluate(n=>!n.children.length)});
await fs.writeFile('verification/prelaunch/baseline.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));await browser.close();
