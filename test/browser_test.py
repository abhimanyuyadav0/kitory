"""Runs the demo page in Chromium and checks behaviour and every way to override."""
import pathlib, re, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
PLAIN = 'file://' + str(ROOT / 'demo' / 'Brickory demo.html')
LAYER = 'file://' + str(ROOT / 'test' / 'demo-layer.html')
bad = []; n = 0
def ok(name, cond, got=''):
    global n; n += 1
    if not cond: bad.append(name); print('FAIL', name, got)
css = lambda pg, sel, prop: pg.eval_on_selector(sel, f'(e)=>getComputedStyle(e)["{prop}"]')
with sync_playwright() as p:
    b = p.chromium.launch()
    def page(url=PLAIN, w=1280, **k):
        pg = b.new_page(viewport={'width': w, 'height': 900}, **k)
        pg.errs = []
        pg.on('console', lambda m: pg.errs.append(m.text) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: pg.errs.append(str(e)))
        pg.goto(url); pg.wait_for_selector('#override'); return pg
    # ---- overrides, in both builds
    for build, url in (('plain', PLAIN), ('layer', LAYER)):
        pg = page(url)
        t = lambda s: f'{build}: {s}'
        ok(t('default look'), css(pg, '.t-plain', 'backgroundColor') == 'rgb(51, 104, 178)' and css(pg, '.t-plain', 'paddingLeft') == '16px', css(pg, '.t-plain', 'paddingLeft'))
        ok(t('own class'), css(pg, '.t-class', 'backgroundColor') == 'rgb(122, 31, 92)' and css(pg, '.t-class', 'borderTopLeftRadius') == '0px')
        pg.hover('.t-class'); pg.wait_for_timeout(250)
        ok(t('own hover'), css(pg, '.t-class', 'backgroundColor') == 'rgb(94, 21, 70)')
        ok(t('variable on one'), css(pg, '.t-var', 'backgroundColor') == 'rgb(15, 107, 79)' and css(pg, '.t-var', 'borderTopLeftRadius') == '999px')
        ok(t('part class'), css(pg, '.t-part .brickory-button__label', 'textDecorationLine') == 'underline')
        ok(t('part style'), css(pg, '.t-part .brickory-button__start', 'opacity') == '0.6')
        ok(t('role in a box'), css(pg, '.t-box', 'backgroundColor') == 'rgb(178, 72, 13)' and css(pg, '.t-box', 'height') == '52px')
        ok(t('own theme'), css(pg, '.t-theme', 'backgroundColor') == 'rgb(19, 113, 116)' and css(pg, '.t-theme', 'borderTopLeftRadius') == '4px')
        ok(t('default props'), css(pg, '.t-theme', 'height') == '48px')
        ok(t('own icon'), pg.inner_text('.t-theme .brickory-icon') == '✓')
        ok(t('built-in icon kept outside'), pg.locator('.t-part svg.brickory-icon').count() == 1)
        pg.add_style_tag(content=':root{--brickory-button-radius:3px;--brickory-radius-large:1px} .brickory-root{--brickory-color-text-brand:rgb(1,2,3)} .brickory-nav-item{padding-left:30px} .brickory-table__cell{padding-top:33px} .brickory-field__control{border-width:3px}')
        ok(t(':root component variable'), css(pg, '.t-plain', 'borderTopLeftRadius') == '3px')
        ok(t(':root token'), css(pg, '.brickory-card', 'borderTopLeftRadius') == '1px')
        ok(t('.brickory-root role'), css(pg, '#feedback .brickory-badge[data-tone=brand]', 'color') == 'rgb(1, 2, 3)')
        ok(t('library class restyled'), css(pg, '#navigation .brickory-nav-item', 'paddingLeft') == '30px')
        ok(t('table cell restyled'), css(pg, '.brickory-table__cell', 'paddingTop') == '33px')
        ok(t('error field restyled'), css(pg, '#forms .brickory-field[data-error] .brickory-field__control', 'borderTopWidth') == '3px')
        pg.locator('text=Use my changes on this page').click()
        pg.wait_for_timeout(250)
        ok(t('tokens prop'), css(pg, '#b-primary', 'backgroundColor') == 'rgb(122, 31, 92)')
        ok(t('no console problems'), not pg.errs, pg.errs); pg.close()
    # ---- behaviour
    pg = page()
    foc = lambda: pg.evaluate("document.activeElement.textContent.trim() || document.activeElement.getAttribute('aria-label') || document.activeElement.id")
    ids = pg.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id).filter((x,i,a)=>a.indexOf(x)!==i)")
    ok('no repeated ids', not ids, ids)
    noname = pg.evaluate("[...document.querySelectorAll('button,input:not([type=hidden]):not([hidden]),select,textarea')].filter(e=>!(e.getAttribute('aria-label')||e.textContent.trim()&&e.tagName=='BUTTON'||(e.labels&&[...e.labels].some(l=>l.textContent.trim())))).map(e=>e.outerHTML.slice(0,120))")
    ok('every control has a name', not noname, noname)
    pg.click('#open-dialog'); pg.wait_for_timeout(250)
    ok('dialog opens', pg.locator('dialog.brickory-dialog[open]').count() == 1)
    ok('dialog named', pg.get_by_role('dialog', name='Ask for leave').count() == 1)
    ok('page behind does not scroll', css(pg, 'html', 'overflow') == 'hidden')
    pg.get_by_label('Open calendar').last.click(); pg.wait_for_timeout(250)
    r = pg.evaluate("(()=>{const c=document.querySelector('dialog .brickory-calendar').getBoundingClientRect();const e=document.elementFromPoint(c.left+c.width/2,c.bottom-20);return !!e.closest('.brickory-calendar')&&c.bottom<=innerHeight})()")
    ok('calendar in a dialog is not cut off', r); pg.screenshot(path='/tmp/t-dialog.png')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    ok('Escape closes only the calendar', pg.locator('dialog .brickory-calendar').count() == 0 and pg.locator('dialog.brickory-dialog[open]').count() == 1)
    for _ in range(25): pg.keyboard.press('Tab')
    ok('Tab stays in dialog', pg.evaluate("document.activeElement===document.body||!!document.activeElement.closest('dialog')"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    ok('Escape closes the dialog', pg.locator('dialog[open]').count() == 0)
    ok('focus goes back', pg.evaluate("document.activeElement.id") == 'open-dialog', pg.evaluate("document.activeElement.outerHTML.slice(0,80)"))
    ok('page scrolls again', css(pg, 'html', 'overflow') != 'hidden')
    pg.click('#open-confirm'); pg.wait_for_timeout(250)
    ok('delete question starts on Cancel', foc() == 'Cancel', foc())
    pg.get_by_role('button', name='Remove', exact=True).last.click()
    ok('button shows loading', pg.locator('dialog [data-loading]').count() == 1)
    pg.wait_for_timeout(900); ok('closes when done', pg.locator('dialog[open]').count() == 0)
    for k in ('panel', 'left', 'sheet'):
        pg.click('#open-' + k); pg.wait_for_timeout(350); pg.screenshot(path=f'/tmp/t-{k}.png')
        ok(k + ' opens', pg.locator('dialog[open]').count() == 1)
        x, y = {'panel': (50, 400), 'left': (1200, 400), 'sheet': (600, 60)}[k]
        pg.mouse.click(x, y); pg.wait_for_timeout(350)
        ok(k + ' closes on background', pg.locator('dialog[open]').count() == 0)
    pg.keyboard.press('Control+k'); pg.wait_for_timeout(250); pg.keyboard.type('file'); pg.screenshot(path='/tmp/t-command.png')
    ok('search menu filters', pg.locator('.brickory-command [role=option]').count() == 1)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(300); ok('Enter runs it', pg.locator('dialog[open]').count() == 0)
    pg.locator('#menu').focus(); pg.keyboard.press('ArrowDown'); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/t-menu.png')
    ok('menu opens on first item', foc() == 'Edit', foc())
    pg.keyboard.press('ArrowDown'); ok('skips items that are off', foc() == 'Remove', foc())
    pg.keyboard.press('Escape'); ok('focus back on menu button', pg.evaluate("document.activeElement.id") == 'menu')
    pg.locator('#menu').click(); pg.get_by_role('menuitem', name='Edit').click(); pg.wait_for_timeout(250)
    ok('menu action runs and toast shows', pg.locator('.brickory-toast', has_text='Edit pressed').is_visible()); pg.screenshot(path='/tmp/t-toast.png')
    c = pg.locator('#city'); c.click(); pg.keyboard.type('ko'); pg.wait_for_timeout(200)
    ok('city filters', pg.locator('#city-list [role=option]').all_inner_texts() == ['Kochi', 'Kolkata']); pg.screenshot(path='/tmp/t-city.png')
    pg.keyboard.press('ArrowDown'); pg.keyboard.press('Enter'); ok('city chosen', c.input_value() == 'Kolkata', c.input_value())
    d = pg.locator('#join'); d.fill('3/2/27'); pg.keyboard.press('Tab'); ok('typed date read', d.input_value() == '3 February 2027', d.input_value())
    d.fill('soon'); pg.keyboard.press('Tab'); ok('wrong date explained', pg.locator('text=Type a date like').count() == 1)
    d.fill('28 Feb 2027'); pg.keyboard.press('Enter'); d.press('ArrowDown'); pg.wait_for_timeout(150)
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(100); pg.keyboard.press('Enter'); ok('arrow keys cross months', d.input_value() == '1 March 2027', d.input_value())
    h = pg.locator('#time'); h.fill('4:15 pm'); pg.keyboard.press('Tab'); ok('typed time read', h.input_value() == '4:15 pm')
    pg.locator('.brickory-code-input__digit').first.click(); pg.keyboard.type('123456'); ok('code typed', ''.join(pg.eval_on_selector_all('.brickory-code-input__digit', 'e=>e.map(x=>x.value)')) == '123456')
    pg.keyboard.press('Backspace'); ok('code backspace', pg.eval_on_selector_all('.brickory-code-input__digit', 'e=>e.map(x=>x.value).join("")') == '12345')
    q = pg.get_by_label('People', exact=True).first; q.fill('80'); pg.keyboard.press('Tab'); ok('number stays in limits', q.input_value() == '50', q.input_value())
    s = pg.get_by_label('To', exact=True); s.focus(); pg.keyboard.press('Home'); ok('range ends do not cross', '₹20k – ₹20k' in pg.inner_text('#forms'), pg.locator('.brickory-slider__value').all_inner_texts())
    pg.locator('[role=tab]').first.focus(); pg.keyboard.press('ArrowRight'); ok('tabs with arrows', pg.locator('text=Three requests.').is_visible())
    pg.locator('.brickory-table__sort', has_text='Days').click(); ok('table sorts', 'Arjun' in pg.locator('.brickory-table__row').first.inner_text())
    pg.get_by_label('Choose all').check(force=True); ok('choose all', pg.locator('.brickory-table__row[data-chosen]').count() == 3)
    pl = pg.locator('[data-chart=line] .brickory-chart__plot'); pl.focus(); pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowRight')
    ok('chart by keyboard', 'Feb' in pg.locator('.brickory-chart__hint').inner_text() and '18' in pg.locator('.brickory-chart__hint').inner_text())
    pg.locator('[aria-label=Edit]').first.hover(); pg.wait_for_timeout(450); ok('tooltip', pg.locator('[role=tooltip]').is_visible()); pg.screenshot(path='/tmp/t-tip.png')
    pg.locator('.brickory-top-bar select').select_option('green'); pg.wait_for_timeout(250); ok('theme changes', css(pg, '#b-primary', 'backgroundColor') == 'rgb(1, 124, 93)')
    ok('no console problems', not pg.errs, pg.errs)
    # ---- contrast in all themes and modes
    js = """()=>{const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});const px=(s)=>{c.clearRect(0,0,1,1);c.fillStyle=s;c.fillRect(0,0,1,1);const d=c.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
    const L=(r)=>{const f=r.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]};const out={};
    const w=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);let t;while(t=w.nextNode()){if(!t.data.trim())continue;const e=t.parentElement;if(e.closest(':disabled,[aria-disabled=true],[data-disabled],option,.brickory-spoken,[data-loading],[hidden],#change,svg'))continue;if(!e.checkVisibility({visibilityProperty:true}))continue;
    let bg=null,x=e;while(x){const b=px(getComputedStyle(x).backgroundColor);if(b[3]>.98){bg=b;break}x=x.parentElement}if(!bg)continue;const a=L(px(getComputedStyle(e).color)),b2=L(bg);const r=(Math.max(a,b2)+.05)/(Math.min(a,b2)+.05);if(r<4.5)out[(e.className||e.tagName)+' '+t.data.slice(0,20)]=r.toFixed(2)}return out}"""
    for th in ('blue', 'green', 'brick', 'ink'):
        for m in ('light', 'dark'):
            q = page(PLAIN + f'?theme={th}&mode={m}'); q.wait_for_timeout(250); r = q.evaluate(js); ok(f'text contrast {th} {m}', not r, r); q.close()
    # ---- phone
    q = page(w=390, has_touch=True); ok('phone: no sideways scroll', q.evaluate('document.documentElement.scrollWidth') <= 390)
    ok('phone: sidebar hidden', not q.locator('.d-side').first.is_visible()); q.get_by_label('Open menu').click(); q.wait_for_timeout(350); q.screenshot(path='/tmp/t-phone.png')
    q.locator('dialog .brickory-nav-item', has_text='Charts').click(); q.wait_for_timeout(400); ok('phone: menu closes after a press', q.locator('dialog[open]').count() == 0)
    b.close()
print(f'{n - len(bad)} of {n} checks passed'); sys.exit(bool(bad))
