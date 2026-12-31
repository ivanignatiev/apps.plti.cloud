// Run against dist/index.html with Playwright as a test-only dependency.
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {readFile} = require('node:fs/promises');
const playwright = require('playwright');

async function test(engine) {
  const browser = await playwright[engine].launch();
  try {
    const page = await browser.newPage({viewport:{width:1366,height:840}});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', req => {
      if (/^https?:/.test(req.url())) errors.push('External resource '+req.url());
    });
    // Speed up the wall clock while keeping browser event processing real.
    await page.addInitScript(() => {
      let now = Date.now();
      Date.now = () => now;
      window.advanceTime = ms => { now += ms; document.dispatchEvent(new Event('visibilitychange')) };
    });
    const advance = ms => page.evaluate(ms => window.advanceTime(ms),ms);
    const el = q => page.locator(q);
    const click = q => el(q).click();
    const text = q => el(q).textContent();
    const fill = (q,value) => el(q).fill(value);
    const menu = async (q,label) => {
      await click(q);
      await el('#popup button').filter({hasText:label}).first().click();
    };
    const exportMeeting = async () => {
      // Exercise the picker contract without opening an OS dialog in headless mode.
      await page.evaluate(() => {
        window.showSaveFilePicker = async options => {
          window.pickerOptions = options;
          return {
            name:'Chosen.jmeeting',
            createWritable: async () => ({
              write: async text => { window.savedJSON = JSON.parse(text) },
              close: async () => { window.closedFile = true }
            })
          };
        };
      });
      await menu('#files','Save as…');
      await el('#toast').filter({hasText:'Saved Chosen.jmeeting'}).waitFor();
      const {pickerOptions,savedJSON,closedFile} = await page.evaluate(() => ({
        pickerOptions, savedJSON, closedFile
      }));
      assert.equal(closedFile,true);
      assert.equal(pickerOptions.suggestedName,'Planning-'+savedJSON.date+'.jmeeting');
      assert.deepEqual(pickerOptions.types[0].accept,{'application/json':['.jmeeting']});

      // Cancelling Save As must not trigger a download.
      const downloads = [];
      page.on('download',d=>downloads.push(d.suggestedFilename()));
      await page.evaluate(() => {
        window.showSaveFilePicker = async () => {
          window.cancelled = true;
          throw new DOMException('Cancelled','AbortError');
        };
      });
      await press('Control+s');
      assert(await page.evaluate(()=>window.cancelled));
      assert(!await el('dialog[open]').isVisible());

      await page.evaluate(() => {
        window.showSaveFilePicker = async () => ({
          createWritable: async () => ({
            write: async () => { throw new DOMException('Write failed','NotAllowedError') }
          })
        });
      });
      await menu('#files','Save as…');
      await el('dialog[open]').waitFor();
      assert.equal(await text('#dialogTitle'),'Could not save meeting');
      assert.deepEqual(downloads,[]);
      const [recovery] = await Promise.all([page.waitForEvent('download'),click('#dialog .primary')]);
      assert.equal(JSON.parse(await readFile(await recovery.path(),'utf8')).date,savedJSON.date);
      downloads.length = 0;

      await page.evaluate(() => { window.showSaveFilePicker = undefined });
      const [download] = await Promise.all([page.waitForEvent('download'),menu('#files','Save as…')]);
      const fallback = JSON.parse(await readFile(await download.path(),'utf8'));
      assert.deepEqual(downloads,[pickerOptions.suggestedName]);
      assert.deepEqual({...fallback,savedAt:savedJSON.savedAt},savedJSON);
      return savedJSON;
    };
    const upload = (...files) => el('#upload').setInputFiles(files.map((file,i)=>({
      name:'Meeting-'+i+(i===1?'.json':'.jmeeting'), mimeType:'application/json',buffer:Buffer.from(JSON.stringify(file))
    })));
    const press = key => page.keyboard.press(key);
    const type = value => page.keyboard.type(value);
    const path = pathToFileURL(join(__dirname,'..','dist','index.html')).href;
    await page.goto(path);
    assert.equal(await text('.siteFooter > a:first-child'),'meeting.plti.cloud');
    assert.match(await text('.siteFooter'),/anonymous feedback/);
    await click('#about');
    assert(await el('#aboutDialog').isVisible());
    await click('#aboutDialog button');
    assert.match(await el('#upload').getAttribute('accept'),/\.jmeeting/);
    assert.equal(await text('#budget'),'45 / 45 min planned');
    assert.equal(await text('#meetingClock .digits'),'45:00');
    await click('#new');
    await fill('#title','Planning');
    await el('#title').selectText();
    await click('#floating [data-cmd=bold]');
    await fill('#description','Plan a launch');
    await el('#description').selectText();
    await click('#floating [data-cmd=italic]');
    await click('#dateBtn');
    const originalDate = await text('#dateBtn');
    await click('#nextMonth');
    await press('Escape');
    assert.equal(await text('#dateBtn'),originalDate);
    await click('#dateBtn');
    await click('#nextMonth');
    const chosenDate = await el('#days button').nth(1).getAttribute('data-date');
    await click(`[data-date="${chosenDate}"]`);
    assert(!await el('#popup').isVisible());
    assert.notEqual(await text('#dateBtn'),originalDate);
    await click('#durationBtn');
    await fill('#duration','75');
    await click('#popup .primary');
    assert.equal(await text('#meetingClock .digits'),'01:15:00');
    await click('#durationBtn');
    await el('#mode').selectOption('times');
    await fill('#from','23:55');
    await fill('#until','00:06');
    await click('#popup .primary');
    assert.match(await text('#durationBtn'),/23:55.*00:06.*day/);
    await click('.itemTitle');
    await type('Agenda');
    await press('Enter'); await press('Tab'); await type('Child');
    await press('Shift+Enter'); await type('Second line');
    assert.equal(await el('.itemTitle').count(),2);
    assert.equal(await el('.itemTitle').nth(1).innerText(),'Child\nSecond line');
    await press('Enter'); await press('Tab'); await type('Detail');
    assert.deepEqual(await el('.number').allTextContents(),['1','1.1','1.1.1']);
    await press('Shift+Tab');
    assert.deepEqual(await el('.number').allTextContents(),['1','1.1','1.2']);
    await press('Tab');
    await press('Escape');
    await click('#fit');
    await click('#dialog .primary');
    assert.equal(await text('#budget'),'11 / 11 min planned');
    for (const [i,n] of [1,5,5].entries()) {
      await fill(`[data-i="${i}"] input`,String(n));
      await press('Enter');
    }
    assert.equal(await text('#budget'),'11 / 11 min planned');
    await el('.current .rich').selectText();
    await click('#floating [data-cmd=underline]');
    for (const id of ['information','actions','next','misc','decisions'])
      await fill(`[data-note="${id}"]`, 'Notes for '+id);
    const checkGaps = async () => assert(await el('#sections details').evaluateAll(sections =>
      sections.every(s=>s.getBoundingClientRect().bottom-s.querySelector('.rich').getBoundingClientRect().bottom>=8)));
    await checkGaps();
    await click('#expand');
    await checkGaps();
    await click('#expand');
    await el('[data-note=decisions]').selectText();
    await click('#noteTools [data-cmd=bold]');
    await el('[data-note=information]').selectText();
    await click('#noteTools [data-cmd=createLink]');
    await fill('#url','https://example.org/');
    await click('#dialog .primary');
    await click('#start');
    await advance(49000);
    assert.equal(await el('#agenda').getAttribute('data-state'),'near');
    assert.equal(await text('#itemClock .digits'),'00:11');
    assert.equal(await text('#meetingClock .digits'),'10:11');
    await advance(14000);
    assert.equal(await el('#agenda').getAttribute('data-state'),'over');
    assert.equal(await text('#itemClock .digits'),'+00:03');
    assert.match(await text('#projection'),/late/);
    await click('#next');
    assert.equal(await text('.covered .used'),'01:03');
    assert.equal(await text('#topic'),'1.1 Child\nSecond line');
    await advance(12000);
    await click('#start');
    await advance(30000);
    assert.equal(await text('#meetingClock .digits'),'09:45');
    await click('#start');
    const data = await exportMeeting();
    assert.equal(data.running,true);
    assert.equal(data.date,chosenDate);
    assert.match(data.title,/<b>Planning/);
    assert.match(data.description,/<i>Plan/);
    assert.match(data.agenda[0].title,/<u>Agenda/);
    assert.match(data.minutes.decisions,/<b>Notes/);
    assert.match(data.minutes.information,/href="https:\/\/example.org\//);
    assert.deepEqual(data.agenda.map(a=>a.elapsed),[63000,12000,0]);
    const bad = {...data,title:'<img src=x onerror=alert(1)>X<script>oops</script>', description:'<a href="javascript:alert(1)">Hi</a>'};
    await upload(data,bad,{}, {...data,current:35});
    await el('[data-file="3"]').waitFor();
    assert.equal(await el('.fileTab').count(),4);
    assert.equal(await text('#start'),'Resume');
    await advance(90000);
    assert.equal(await text('#meetingClock .digits'),'09:45');
    await click('[data-file="3"]');
    assert.equal(await el('#title').innerHTML(),'X');
    assert.equal(await el('#description').innerHTML(),'Hi');
    await click('[data-file="2"]');
    assert.equal(await el('.current .itemTitle').innerText(),'Child\nSecond line');
    await click('#reportTab');
    assert.match(await el('#reportBody tbody tr').nth(1).locator('td').first().innerText(),/Child\nSecond line/);
    assert.deepEqual(await el('#reportBody tbody tr td:last-child').allTextContents(),['Covered','Current','Upcoming']);
    assert.equal(await el('#reportBody h3').count(),5);
    assert.match(await text('#reportBody'),/Notes for misc/);
    await page.emulateMedia({media:'print'});
    assert(await el('#reportBody').isVisible());
    assert(!await el('header').isVisible());
    await page.emulateMedia({media:'screen'});
    await click('#roomTab');
    await click('#start');
    await advance(600000);
    assert.equal(await text('#meetingClock .digits'),'+00:15');
    await click('#next'); await click('#next');
    assert.match(await text('#stage'),/complete/);
    await page.reload();
    assert.equal(await el('.covered').count(),3);
    assert.equal(await el('.itemTitle').nth(1).innerText(),'Child\nSecond line');
    await click('#reset'); await click('dialog .danger');
    assert.equal(await text('#meetingClock .digits'),'11:00');
    assert.equal(await el('.covered').count(),0);
    await menu('#agendaMenu','Clear agenda');await click('dialog .danger');
    assert.equal(await el('.item').count(),0);
    assert.equal(await text('[data-note=decisions]'),'Notes for decisions');
    await menu('#notesMenu','Clear minutes');await click('dialog .danger');
    assert.equal(await text('#sections .rich[data-note=decisions]'),'');
    await click('[data-file="0"]');
    for (const width of [1440,1024,768,390,320]) {
      const sample = await browser.newPage({viewport:{width,height:800}});
      await sample.goto(path);
      assert(await sample.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),'Overflow at '+width);
      await sample.close();
    }
    assert.deepEqual(errors,[]);
    console.log(engine+' passed');
  } finally { await browser.close() }
}
(async () => {
  for (const engine of process.argv.length>2 ? process.argv.slice(2) : ['chromium']) await test(engine);
})().catch(err=>{console.error(err);process.exitCode=1});
