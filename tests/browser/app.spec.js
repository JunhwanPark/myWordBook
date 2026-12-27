import {test,expect} from '@playwright/test';
test('mobile learning, persistence, search and offline restart',async({page,context})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await expect(page.locator('h1')).toHaveText('오늘의 5개');
 await expect(page.locator('.meaning')).toHaveCount(0);
 await page.locator('#card').click();await expect(page.locator('.meaning')).toBeVisible();
 const ids=await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('mywordbook.v1')).daily)[0]);
 await page.locator('#again').click();
 await page.reload();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mywordbook.v1')).history.length)).toBe(1);
 expect(await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('mywordbook.v1')).daily)[0])).toEqual(ids);
 await page.locator('[data-tab=words]').click();await expect(page.locator('.word')).toHaveCount(12);
 for(const query of ['완화','缓解','huanjie']){await page.locator('#search').fill(query);await expect(page.locator('.word')).toHaveCount(1);await expect(page.locator('.word .hanzi')).toHaveText('缓解');}
 await page.locator('#study-list').click();await expect(page.locator('h1')).toHaveText('자유 복습');
 await page.locator('#remember').click();await expect(page.locator('.complete')).toBeVisible();
 await page.locator('#back-today').click();expect(await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('mywordbook.v1')).daily)[0])).toEqual(ids);
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 await context.setOffline(true);await page.reload();await expect(page.locator('h1')).toHaveText('오늘의 5개');
 await page.locator('#card').click();await expect(page.locator('.meaning')).toBeVisible();
 await page.locator('[data-tab=settings]').click();await expect(page.locator('#cache-state')).toContainText('저장 완료');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:'tests/artifacts/settings-mobile.png',fullPage:true});
 await page.locator('[data-tab=review]').click();await page.screenshot({path:'tests/artifacts/review-mobile.png',fullPage:true});
 expect(await page.evaluate(async()=>!!(await caches.match(new URL('./assets/LXGWWenKai-Regular.ttf',location.href).href)))).toBe(true);
 const reopened=await context.newPage();await page.close();await reopened.goto('/');await expect(reopened.locator('h1')).toHaveText('오늘의 5개');
 await reopened.locator('#card').click();await expect(reopened.locator('.meaning')).toBeVisible();await reopened.close();
 expect(errors).toEqual([]);
});
test('hold, swipe and vertical movement do not reveal answer',async({page})=>{
 await page.goto('/');const card=page.locator('#card');const box=await card.boundingBox();const x=box.x+box.width/2,y=box.y+120;
 await page.mouse.move(x,y);await page.mouse.down();await page.waitForTimeout(600);await page.mouse.up();await expect(card).toHaveAttribute('aria-expanded','false');
 await expect(page.locator('#notice')).toContainText('보통화 음성');
 await page.waitForTimeout(850);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y+45,{steps:5});await page.waitForTimeout(550);await page.mouse.up();await expect(card).toHaveAttribute('aria-expanded','false');
 await page.waitForTimeout(850);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+90,y,{steps:5});await page.mouse.up();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mywordbook.v1')).history.at(-1).result)).toBe('remember');
});
