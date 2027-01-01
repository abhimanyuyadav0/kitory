"""Runs the demo page in Chromium and checks behaviour and every way to override."""
import json, os, pathlib, re, subprocess, sys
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
    # ---------------- the planning parts ----------------
    HARNESS = 'file://' + str(ROOT / 'test' / 'harness.html')
    HARNESS_LAYER = 'file://' + str(ROOT / 'test' / 'harness-layer.html')
    def harness(show, extra='', w=1280, url=HARNESS, **k):
        pg = b.new_page(viewport={'width': w, 'height': 900}, **k)
        pg.errs = []
        pg.on('console', lambda m: pg.errs.append(m.text) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: pg.errs.append(str(e)))
        pg.goto(f'{url}?show={show}{extra}'); pg.wait_for_selector('.h-page'); pg.wait_for_timeout(150); return pg
    def log(pg):
        pg.wait_for_timeout(80); return pg.evaluate('window.log.splice(0)')
    def box(pg, sel):
        e = pg.locator(sel).first; e.scroll_into_view_if_needed(); return e.bounding_box()
    mid = lambda r: (r['x'] + r['width'] / 2, r['y'] + r['height'] / 2)
    def hold(pg, start, to):
        pg.mouse.move(*start); pg.mouse.down(); pg.mouse.move(start[0] + 8, start[1] + 8, steps=2); pg.mouse.move(*to, steps=8); pg.wait_for_timeout(60)
    def drag(pg, start, to):
        hold(pg, start, to); pg.mouse.up(); pg.wait_for_timeout(100)
    focused = lambda pg, attr: pg.evaluate(f"document.activeElement.getAttribute('{attr}')")
    said = lambda pg: pg.locator('.brickory-board > [aria-live=assertive]').inner_text().strip()
    CARD = lambda c: f'[data-card="{c}"]'
    COL = lambda c: f'section[data-column="{c}"]'
    order = lambda pg, c: pg.eval_on_selector_all(f'{COL(c)} [data-card]', 'e=>e.map(x=>x.dataset.card).join("")')
    below = lambda pg, c: (box(pg, CARD(c))['x'] + 60, box(pg, CARD(c))['y'] + box(pg, CARD(c))['height'] + 20)

    # ---- Board, mouse
    pg = harness('board')
    still = box(pg, CARD('d'))
    hold(pg, mid(box(pg, CARD('a'))), below(pg, 'e'))
    ok('board: copy follows the pointer', pg.locator('.brickory-drag-ghost').count() == 1)
    ok('board: copy has no ids and is hidden from readers', pg.evaluate("(()=>{const g=document.querySelector('.brickory-drag-ghost');return !g.querySelector('[id]')&&g.getAttribute('aria-hidden')==='true'})()"))
    ok('board: real card stays, faded', order(pg, 'todo') == 'abc' and float(css(pg, CARD('a'), 'opacity')) < 1)
    ok('board: a line shows the place', pg.locator(f'{COL("doing")} .brickory-board__line').count() == 1 and pg.get_attribute(COL('doing'), 'data-over') is not None)
    ok('board: nothing jumps', box(pg, CARD('d')) == still, (still, box(pg, CARD('d'))))
    pg.screenshot(path='/tmp/t-board-drag.png'); pg.mouse.up()
    got = log(pg); ok('board: mouse moves to another column', got == [['move', 'a', 'todo', 'doing', 2]], got)
    ok('board: shown in the new column', order(pg, 'doing') == 'dea' and pg.locator('.brickory-drag-ghost').count() == 0)
    ok('board: over the limit is said in numbers and marked', pg.inner_text(f'{COL("doing")} .brickory-board__count').startswith('3 of 2') and pg.get_attribute(COL('doing'), 'data-full') is not None)
    drag(pg, mid(box(pg, CARD('b'))), below(pg, 'c'))
    got = log(pg); ok('board: mouse moves within a column', got == [['move', 'b', 'todo', 'todo', 1]] and order(pg, 'todo') == 'cb', got)
    ok('board: no press after a drop', not any(x[0] == 'press' for x in got))
    hold(pg, mid(box(pg, CARD('c'))), mid(box(pg, COL('done'))))
    ok('board: a column that says no shows it', pg.get_attribute(COL('done'), 'data-denied') is not None and pg.locator('.brickory-board__denied').is_visible() and pg.locator('.brickory-board__denied svg').count() == 1)
    pg.mouse.up(); ok('board: canMove stops the drop', log(pg) == [] and order(pg, 'done') == '' and 'cannot move' in said(pg), said(pg))
    hold(pg, mid(box(pg, CARD('c'))), below(pg, 'd')); pg.keyboard.press('Escape'); pg.mouse.up()
    ok('board: Escape cancels', log(pg) == [] and pg.locator('.brickory-drag-ghost').count() == 0 and 'cancelled' in said(pg), said(pg))
    pg.locator(CARD('a')).locator('.h-card').click(); ok('board: a press opens the card', log(pg) == [['press', 'a']])
    pg.mouse.move(*mid(box(pg, CARD('a')))); pg.mouse.down(); pg.mouse.move(mid(box(pg, CARD('a')))[0] + 3, mid(box(pg, CARD('a')))[1]); pg.mouse.up()
    ok('board: a small movement is still a press', log(pg) == [['press', 'a']])
    pg.get_by_role('button', name='Inside').click(); ok('board: a button inside a card still works', log(pg) == [['inside', 'b']])
    drag(pg, mid(box(pg, '[data-card="b"] button')), below(pg, 'd')); ok('board: a drag does not start on a button', not any(x[0] == 'move' for x in log(pg)))
    inner = box(pg, '[data-card="e"] [data-drag-handle]'); last = box(pg, '[data-card="e"] [data-id="Three"]')
    drag(pg, mid(inner), (inner['x'] + 10, last['y'] + last['height'] - 4))
    got = log(pg); ok('nesting: a list inside a card moves on its own', got == [['inner', 'Two,Three,One']], got)
    pg.locator('[data-card="e"] [data-drag-handle]').first.focus(); pg.keyboard.press('Space'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('Space')
    got = log(pg); ok('nesting: keys in the inner list stay there', len(got) == 1 and got[0][0] == 'inner', got)
    pg.get_by_role('button', name='Add: Done').click(); ok('board: + button', log(pg) == [['add', 'done']])
    ok('board: no console problems', not pg.errs, pg.errs); pg.close()

    # ---- Board, keyboard
    pg = harness('board')
    ok('board: one Tab stop for the cards', pg.locator('[data-card][tabindex="0"]').count() == 1)
    pg.locator(CARD('a')).focus(); pg.keyboard.press('ArrowDown'); ok('board: arrows go between cards', focused(pg, 'data-card') == 'b')
    pg.keyboard.press('ArrowRight'); ok('board: arrows go between columns', focused(pg, 'data-card') == 'e')
    pg.keyboard.press('ArrowLeft'); pg.keyboard.press('ArrowUp'); pg.keyboard.press('Enter'); ok('board: Enter opens the card', log(pg) == [['press', 'a']])
    pg.keyboard.press('Space'); ok('board: says what was picked up', 'Picked up Alpha, 1 of 3 in To do' in said(pg), said(pg))
    pg.keyboard.press('ArrowRight'); ok('board: says the place', 'Alpha, 1 of 3 in In progress' in said(pg), said(pg))
    pg.keyboard.press('ArrowDown'); pg.keyboard.press('Space'); pg.wait_for_timeout(100)
    got = log(pg); ok('board: moves by keyboard', got == [['move', 'a', 'todo', 'doing', 1]], got)
    ok('board: focus stays on the card after a keyboard move', focused(pg, 'data-card') == 'a' and order(pg, 'doing') == 'dae', focused(pg, 'data-card'))
    ok('board: says where it landed', 'Dropped Alpha, 2 of 3 in In progress' in said(pg), said(pg))
    pg.keyboard.press('Space'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('Escape')
    ok('board: Escape cancels a keyboard move', log(pg) == [] and order(pg, 'doing') == 'dae' and focused(pg, 'data-card') == 'a')
    pg.locator(CARD('c')).focus(); pg.keyboard.press('Space'); pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowRight'); pg.keyboard.press('Enter')
    ok('board: canMove stops a keyboard move', log(pg) == [] and 'cannot move to Done' in said(pg), said(pg))
    pg.close()
    pg = harness('board', '&apply=0'); drag(pg, mid(box(pg, CARD('a'))), below(pg, 'd'))
    ok('board: goes back when the project does nothing', log(pg)[0][0] == 'move' and order(pg, 'todo') == 'abc'); pg.close()

    # ---- Board in rows
    pg = harness('rows')
    drag(pg, mid(box(pg, '[data-card="a"] [data-drag-handle]')), (box(pg, CARD('e'))['x'] + 30, box(pg, CARD('e'))['y'] + box(pg, CARD('e'))['height'] - 3))
    got = log(pg); ok('rows: a handle moves a line to another list', got == [['move', 'a', 'todo', 'doing', 2]], got)
    pg.locator(CARD('c')).focus(); pg.keyboard.press('Space'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('Space')
    got = log(pg); ok('rows: arrows cross into the next list', got == [['move', 'c', 'todo', 'doing', 0]] and focused(pg, 'data-card') == 'c', got)
    ok('rows: no console problems', not pg.errs, pg.errs); pg.close()

    # ---- touch
    def finger(pg, cdp, kind, x=0, y=0):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y}]}); pg.wait_for_timeout(25)
    def swipe(pg, cdp, start, to, wait=0):
        finger(pg, cdp, 'touchStart', *start); pg.wait_for_timeout(wait)
        for i in range(1, 11): finger(pg, cdp, 'touchMove', start[0] + (to[0] - start[0]) * i / 10, start[1] + (to[1] - start[1]) * i / 10)
        finger(pg, cdp, 'touchEnd'); pg.wait_for_timeout(200)
    pg = harness('board', has_touch=True); cdp = pg.context.new_cdp_session(pg)
    swipe(pg, cdp, mid(box(pg, CARD('a'))), below(pg, 'd'), wait=400)
    got = log(pg); ok('touch: press, wait, then move', got == [['move', 'a', 'todo', 'doing', 1]], got)
    swipe(pg, cdp, mid(box(pg, CARD('b'))), below(pg, 'd'))
    got = log(pg); ok('touch: a quick swipe does not move a card', not any(x[0] == 'move' for x in got), got)
    pg.close()
    pg = harness('long', has_touch=True); cdp = pg.context.new_cdp_session(pg)
    r = box(pg, '[data-id="Money"] .brickory-drag-list__content')
    swipe(pg, cdp, mid(r), (mid(r)[0], mid(r)[1] - 140)); pg.wait_for_timeout(400)
    ok('touch: a quick swipe still scrolls', log(pg) == [] and pg.evaluate("document.querySelector('#scroller').scrollTop") > 0)
    pg.evaluate("document.querySelector('#scroller').scrollTop = 0")
    h = box(pg, '[data-id="Lead"] [data-drag-handle]'); money = box(pg, '[data-id="Money"]')
    swipe(pg, cdp, mid(h), (mid(h)[0], money['y'] + money['height'] - 4))
    got = log(pg); ok('touch: a handle starts at once', got == [['order', 'Form,Money,Dates,Lead,Head', 1, 3]], got)
    pg.evaluate("document.querySelector('#scroller').scrollTop = 0")
    r = box(pg, '#scroller'); h = box(pg, '[data-id="Form"] [data-drag-handle]')
    hold(pg, mid(h), (mid(h)[0], r['y'] + r['height'] - 6)); pg.wait_for_timeout(500)
    ok('scrolls by itself near an edge', pg.evaluate("document.querySelector('#scroller').scrollTop") > 20)
    pg.keyboard.press('Escape'); pg.mouse.up(); pg.close()

    # ---- DragList
    pg = harness('list')
    L = '[aria-label="Steps"]'
    names = lambda pg, sel=L: pg.eval_on_selector_all(f'{sel} [data-id]', 'e=>e.map(x=>x.dataset.id).join()')
    ok('list: a fixed line has no handle', pg.locator(f'{L} [data-id="Dates"] button').count() == 0)
    money = box(pg, f'{L} [data-id="Money"]')
    drag(pg, mid(box(pg, f'{L} [data-id="Lead"] [data-drag-handle]')), (money['x'] + 12, money['y'] + money['height'] - 4))
    got = log(pg); ok('list: moves by mouse past a fixed line', got == [['order', 'Form,Money,Dates,Lead,Head', 1, 3]] and names(pg).split(',')[2] == 'Dates', got)
    pg.locator(f'{L} [data-id="Head"] [data-drag-handle]').focus(); pg.keyboard.press('Space')
    for _ in range(3): pg.keyboard.press('ArrowUp')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(120)
    got = log(pg); ok('list: moves by keyboard and the fixed line never moves', got == [['order', 'Head,Form,Dates,Money,Lead', 4, 0]], got)
    ok('list: focus stays on the handle', pg.evaluate("document.activeElement.closest('[data-id]')?.dataset.id") == 'Head')
    drag(pg, mid(box(pg, f'{L} [data-id="Dates"]')), mid(box(pg, f'{L} [data-id="Head"]'))); ok('list: a fixed line cannot be picked up', log(pg) == [])
    field = pg.locator(f'{L} input'); field.click(); field.fill('5'); ok('list: a field inside still works', field.input_value() == '5')
    W = '[aria-label="whole Steps"]'
    drag(pg, mid(box(pg, f'{W} input')), mid(box(pg, f'{W} [data-id="Head"]'))); ok('list: dragging in a field selects, not moves', log(pg) == [])
    head = box(pg, f'{W} [data-id="Head"]')
    drag(pg, (box(pg, f'{W} [data-id="Form"]')['x'] + 200, mid(box(pg, f'{W} [data-id="Form"]'))[1]), (head['x'] + 200, head['y'] + head['height'] - 3))
    got = log(pg); ok('list: without handles the whole line moves', len(got) == 1 and got[0][0] == 'whole order' and got[0][2:] == [0, 4], got)
    pg.locator(f'{W} [data-id="Money"]').focus(); pg.keyboard.press('Space'); pg.keyboard.press('Home'); pg.keyboard.press('Space')
    got = log(pg); ok('list: whole line by keyboard', len(got) == 1 and got[0][3] == 0, got)
    ok('list: no console problems', not pg.errs, pg.errs); pg.close()
    pg = harness('dialog'); pg.wait_for_timeout(300)
    h = box(pg, 'dialog [data-id="Form"] [data-drag-handle]'); head = box(pg, 'dialog [data-id="Head"]')
    hold(pg, mid(h), (mid(h)[0], head['y'] + head['height'] - 4))
    ok('list in a dialog: the copy is in the top layer', pg.evaluate("document.querySelector('dialog .brickory-drag-ghost')?.matches(':popover-open')"))
    pg.mouse.up(); ok('list in a dialog: moves', log(pg)[0][0] == 'order')
    pg.locator('dialog [data-id="Head"] [data-drag-handle]').focus(); pg.keyboard.press('Space'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('Escape')
    ok('list in a dialog: Escape cancels the move, not the dialog', log(pg) == [] and pg.locator('dialog[open]').count() == 1); pg.close()

    # ---- EventCalendar
    pg = harness('calendar')
    DAY = lambda d: f'[data-date="{d}"]'
    EV = lambda i: f'.brickory-event-calendar__week [data-id="{i}"]'
    seg = pg.locator(EV('train'))
    ok('calendar: an event across two weeks is two pieces', seg.count() == 2 and seg.nth(0).get_attribute('data-after') is not None and seg.nth(1).get_attribute('data-before') is not None)
    ok('calendar: spoken name has title and full dates', seg.first.get_attribute('aria-label') == 'Training, 8 January 2027 to 12 January 2027', seg.first.get_attribute('aria-label'))
    ok('calendar: spoken name has the time', '10:00' in pg.get_attribute(EV('visit'), 'aria-label'))
    more = pg.locator('.brickory-event-calendar__more'); ok('calendar: +2 more', more.count() == 1 and more.inner_text() == '+2 more')
    more.click(); pg.wait_for_timeout(200); ok('calendar: the whole day in a popover', pg.locator('.brickory-popover .brickory-event-calendar__event').count() == 5)
    pg.keyboard.press('Escape'); log(pg)
    def grab(day):
        a = box(pg, DAY(day)); e = seg.nth(0 if day <= '2027-01-10' else 1).bounding_box(); return (mid(a)[0], mid(e)[1])
    drag(pg, grab('2027-01-10'), mid(box(pg, DAY('2027-01-17'))))
    got = log(pg); ok('calendar: the grabbed day stays under the pointer, length kept', got == [['moveEvent', 'train', '2027-01-15', '2027-01-19']], got)
    pg.locator(EV('visit')).click(); ok('calendar: press an event', log(pg) == [['event', 'visit']])
    pg.locator(DAY('2027-01-13')).click(); ok('calendar: press a day', log(pg) == [['day', '2027-01-13']])
    pg.locator(EV('visit')).focus(); pg.keyboard.press('Space'); pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('Enter'); pg.wait_for_timeout(120)
    got = log(pg); ok('calendar: moves by a day and a week by keyboard', got == [['moveEvent', 'visit', '2027-01-14', '2027-01-14']], got)
    ok('calendar: focus stays on the event', focused(pg, 'data-id') == 'visit')
    pg.locator(EV('train')).first.focus(); pg.keyboard.press('Space')
    for _ in range(3): pg.keyboard.press('ArrowDown')
    ok('calendar: a move can go into the next month', pg.inner_text('.brickory-event-calendar__title') == 'February 2027')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(120)
    got = log(pg); ok('calendar: keyboard move keeps the length', got == [['moveEvent', 'train', '2027-02-05', '2027-02-09']], got)
    pg.get_by_role('button', name='Previous month').click()
    pg.locator(EV('visit')).focus(); pg.keyboard.press('Space'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('ArrowDown'); pg.keyboard.press('ArrowLeft')
    for _ in range(0): pass
    pg.keyboard.press('Escape'); ok('calendar: Escape cancels', log(pg) == [])
    pg.locator(EV('visit')).focus(); pg.keyboard.press('Space')
    for k in ['ArrowDown'] + ['ArrowRight'] * 6: pg.keyboard.press(k)
    ok('calendar: canMoveEvent is shown', pg.locator(f'{DAY("2027-01-27")}[data-denied] svg').count() == 1)
    pg.keyboard.press('Enter'); ok('calendar: canMoveEvent stops it', log(pg) == [])
    pg.locator(DAY('2027-01-14')).focus(); pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowDown'); ok('calendar: arrows between days', focused(pg, 'data-date') == '2027-01-22', focused(pg, 'data-date'))
    ok('calendar: no console problems', not pg.errs, pg.errs)
    pg.eval_on_selector('.brickory-event-calendar', 'e=>e.style.width="500px"'); pg.wait_for_timeout(200)
    ok('calendar: a list when the component is narrow, not the window', pg.get_attribute('.brickory-event-calendar', 'data-view') == 'list')
    pg.close()
    for month, weeks in (('2027-02', 4), ('2027-01', 5), ('2027-05', 6), ('2028-02', 5)):
        pg = harness('calendar', f'&month={month}'); got = pg.locator('.brickory-event-calendar__week').count(); ok(f'calendar: {month} has {weeks} weeks', got == weeks, got)
        if month == '2028-02': ok('calendar: 29 February 2028', pg.locator(DAY('2028-02-29')).count() == 1 and pg.locator(DAY('2028-02-29')).get_attribute('data-outside') is None)
        pg.close()
    pg = harness('calendar', w=390)
    ok('calendar: a list on a phone', pg.get_attribute('.brickory-event-calendar', 'data-view') == 'list' and 'until 12 January' in pg.inner_text('.brickory-event-calendar__list'))
    ok('calendar: no sideways scroll on a phone', pg.evaluate('document.documentElement.scrollWidth') <= 390); pg.close()

    # ---- ProjectTimeline
    pg = harness('timeline')
    BAR = lambda i: f'.brickory-project-timeline [data-timeline][data-id="{i}"]'
    dw = lambda: pg.eval_on_selector('.brickory-project-timeline__track', 'e=>e.getBoundingClientRect().width') / 84
    def pull(sel, days):
        x, y = mid(box(pg, sel)); drag(pg, (x, y), (x + days * dw(), y))
    ok('timeline: progress is spoken', pg.get_attribute(BAR('a'), 'aria-label').endswith('11 January 2027 to 24 January 2027, 50% done'), pg.get_attribute(BAR('a'), 'aria-label'))
    ok('timeline: no dates, no bar', pg.locator('.brickory-project-timeline__row').count() == 3 and pg.locator(BAR('c')).count() == 0)
    ok('timeline: today and marks', pg.locator('.brickory-project-timeline__today').count() == 1 and pg.locator('.brickory-project-timeline__mark').count() == 1)
    x, y = mid(box(pg, BAR('a'))); hold(pg, (x, y), (x + 7 * dw(), y))
    ok('timeline: new dates shown while dragging', '18 January 2027 to 31 January 2027' in pg.inner_text('.brickory-project-timeline__tip'))
    pg.screenshot(path='/tmp/t-timeline-drag.png'); pg.mouse.up()
    got = log(pg); ok('timeline: a bar moves', got == [['change', 'a', '2027-01-18', '2027-01-31']], got)
    pg.locator(BAR('a')).hover(); pull(BAR('a') + ' [data-end="end"]', 3)
    got = log(pg); ok('timeline: pull the end', got == [['change', 'a', '2027-01-18', '2027-02-03']], got)
    pg.locator(BAR('a')).hover(); pull(BAR('a') + ' [data-end="start"]', -4)
    got = log(pg); ok('timeline: pull the start', got == [['change', 'a', '2027-01-14', '2027-02-03']], got)
    pg.locator(BAR('a')).hover(); pull(BAR('a') + ' [data-end="start"]', 30)
    got = log(pg); ok('timeline: never under one day from the start', got == [['change', 'a', '2027-02-03', '2027-02-03']], got)
    pg.locator(BAR('a')).hover(); pull(BAR('a') + ' [data-end="end"]', -9)
    ok('timeline: never under one day from the end', log(pg) == [] and '3 February 2027,' in pg.get_attribute(BAR('a'), 'aria-label'))
    pg.locator(BAR('b')).focus(); pg.keyboard.press('ArrowRight'); got = log(pg); ok('timeline: Right moves one day', got == [['change', 'b', '2027-01-19', '2027-01-19']], got)
    pg.keyboard.press('Shift+ArrowRight'); got = log(pg); ok('timeline: Shift moves the end', got == [['change', 'b', '2027-01-19', '2027-01-20']], got)
    pg.keyboard.press('Shift+ArrowLeft'); pg.keyboard.press('Shift+ArrowLeft'); got = log(pg); ok('timeline: keyboard keeps one day', got == [['change', 'b', '2027-01-19', '2027-01-19']], got)
    pg.keyboard.press('Enter'); ok('timeline: Enter opens', log(pg) == [['item', 'b']])
    pg.keyboard.press('Space'); pg.keyboard.press('ArrowRight'); pg.keyboard.press('ArrowRight'); pg.keyboard.press('Space')
    got = log(pg); ok('timeline: Space picks up and drops', got == [['change', 'b', '2027-01-21', '2027-01-21']] and focused(pg, 'data-id') == 'b', got)
    pg.keyboard.press('Space'); pg.keyboard.press('ArrowRight'); pg.keyboard.press('Escape'); ok('timeline: Escape cancels', log(pg) == [])
    x, y = mid(box(pg, BAR('b'))); hold(pg, (x, y), (x + 60 * dw(), y))
    ok('timeline: canChangeItem is shown', pg.locator('.brickory-project-timeline__preview[data-denied] svg').count() == 1)
    pg.mouse.up(); ok('timeline: canChangeItem stops it', log(pg) == [])
    weeks_w = box(pg, BAR('a'))['width']
    ok('timeline: weeks', pg.locator('.brickory-project-timeline__tick').first.inner_text() == '4 Jan')
    for name, scale, first in (('Months', 'months', 'January'), ('Quarters', 'quarters', 'Q1 2027')):
        pg.get_by_role('button', name=name).click(); pg.wait_for_timeout(100)
        ok(f'timeline: {scale}', pg.get_attribute('.brickory-project-timeline', 'data-scale') == scale and pg.locator('.brickory-project-timeline__tick').first.inner_text() == first, pg.locator('.brickory-project-timeline__tick').all_inner_texts())
        before = pg.get_attribute(BAR('b'), 'aria-label'); pg.locator(BAR('b')).focus(); pg.keyboard.press('ArrowRight'); log(pg)
        ok(f'timeline: still snaps to days in {scale}', pg.get_attribute(BAR('b'), 'aria-label') != before)
    ok('timeline: no console problems', not pg.errs, pg.errs); pg.close()
    pg = harness('timeline', '&ro=1')
    ok('timeline: without onItemChange nothing moves', pg.locator('.brickory-project-timeline__handle').count() == 0)
    x, y = mid(box(pg, BAR('a'))); drag(pg, (x, y), (x + 80, y)); ok('timeline: a read-only bar stays', not any(e[0] == 'change' for e in log(pg))); pg.close()
    pg = harness('timeline', w=390)
    name = '.brickory-project-timeline__name'
    ok('timeline: narrow name column with …', box(pg, name)['width'] < 150 and pg.eval_on_selector('.brickory-project-timeline__title', 'e=>e.scrollWidth>e.clientWidth && getComputedStyle(e).textOverflow==="ellipsis"'))
    left = box(pg, name)['x']; pg.eval_on_selector('.brickory-project-timeline__scroll', 'e=>e.scrollLeft=300'); pg.wait_for_timeout(100)
    ok('timeline: names stay while dates scroll', abs(box(pg, name)['x'] - left) < 1)
    ok('timeline: no sideways scroll on a phone', pg.evaluate('document.documentElement.scrollWidth') <= 390); pg.close()

    # ---- HorizontalBarChart
    pg = harness('chart')
    first = '[data-chart="horizontal-bar"]:nth-of-type(1)'
    got = pg.locator(first).locator('.brickory-horizontal-bar-chart__text').all_inner_texts(); ok('bars: longest first', got == ['High', 'Low', 'None'], got)
    w = pg.locator(first).locator('.brickory-horizontal-bar-chart__bar').evaluate_all('e=>e.map(x=>x.getBoundingClientRect().width)')
    ok('bars: start at zero', abs(w[1] / w[0] - .25) < .01 and w[2] == 0, w)
    ok('bars: numbers are written', pg.locator(first).locator('.brickory-horizontal-bar-chart__value').all_inner_texts() == ['8', '2', '0'])
    ok('bars: empty list', 'No rows' in pg.inner_text('.h-page'))
    ok('bars: names take two lines at most', pg.locator('.brickory-horizontal-bar-chart__text').last.evaluate('e=>e.clientHeight<=2*parseFloat(getComputedStyle(e).lineHeight)+1 && e.clientHeight>parseFloat(getComputedStyle(e).lineHeight)+1'))
    ok('bars: real text, no SVG', pg.locator(f'{first} svg').count() == 0)
    pg.get_by_role('button', name='Low').click(); ok('bars: press a row', log(pg) == [['row', 'Low']])
    ok('bars: no console problems', not pg.errs, pg.errs); pg.close()

    # ---- every way to change each new part, in both builds
    for build, url in (('plain', HARNESS), ('layer', HARNESS_LAYER)):
        pg = harness('changed', url=url)
        pg.add_style_tag(content='.brickory-board__card{padding-left:33px} .brickory-drag-list__item{padding-left:33px} .brickory-event-calendar__event{border-radius:0} .brickory-project-timeline__bar{height:20px} .brickory-horizontal-bar-chart__bar{height:50%}'
            ':root{--brickory-board-column-bg:rgb(1,2,3);--brickory-drag-list-item-radius:1px;--brickory-event-calendar-head-bg:rgb(1,2,3);--brickory-project-timeline-bar-bg:rgb(1,2,3);--brickory-horizontal-bar-chart-bar:rgb(1,2,3)}')
        t = lambda s: f'{build}: {s}'
        at = lambda sel, prop: css(pg, sel, prop)
        B, R, L, C, P, H = ('[aria-label="Changed board"]', '[aria-label="Changed rows"]', '.brickory-drag-list', '.brickory-event-calendar', '.brickory-project-timeline', '.brickory-horizontal-bar-chart')
        ok(t('Board one class'), at(f'{B} .brickory-board__card', 'paddingLeft') == '33px')
        ok(t('Board one variable'), at(f'{B} .brickory-board__column', 'backgroundColor') == 'rgb(1, 2, 3)')
        ok(t('Board classNames, also over a deeper rule'), at(f'{B} .brickory-board__count', 'textDecorationLine') == 'underline' and at(f'{R} .brickory-board__card', 'backgroundColor') == 'rgb(9, 9, 9)')
        ok(t('Board styles'), at(f'{B} .brickory-board__header', 'letterSpacing') == '3px')
        ok(t('Board default props'), at(f'{B} .brickory-board__title', 'textTransform') == 'uppercase')
        ok(t('DragList one class'), at(f'{L} .brickory-drag-list__item', 'paddingLeft') == '33px')
        ok(t('DragList one variable'), at(f'{L} .brickory-drag-list__item', 'borderTopLeftRadius') == '1px')
        ok(t('DragList classNames'), at(f'{L} .brickory-drag-list__item', 'textDecorationLine') == 'underline')
        ok(t('DragList styles'), at(f'{L} .brickory-drag-list__handle', 'letterSpacing') == '3px')
        ok(t('DragList default props'), at(f'{L} .brickory-drag-list__content', 'textTransform') == 'uppercase')
        ok(t('EventCalendar one class'), at(f'{C} .brickory-event-calendar__event', 'borderTopLeftRadius') == '0px')
        ok(t('EventCalendar one variable'), at(f'{C} .brickory-event-calendar__weekdays', 'backgroundColor') == 'rgb(1, 2, 3)')
        ok(t('EventCalendar classNames, also over a tone'), at(f'{C} .brickory-event-calendar__weekday', 'textDecorationLine') == 'underline' and at(f'{C} .brickory-event-calendar__event[data-tone="success"]', 'backgroundColor') == 'rgb(9, 9, 9)')
        ok(t('EventCalendar styles'), at(f'{C} .brickory-event-calendar__number', 'letterSpacing') == '3px')
        ok(t('EventCalendar default props'), at(f'{C} .brickory-event-calendar__title', 'textTransform') == 'uppercase')
        ok(t('ProjectTimeline one class'), at(f'{P} .brickory-project-timeline__bar', 'height') == '20px')
        ok(t('ProjectTimeline one variable'), at(f'{P} .brickory-project-timeline__bar', 'backgroundColor') == 'rgb(1, 2, 3)')
        ok(t('ProjectTimeline classNames'), at(f'{P} .brickory-project-timeline__bar', 'textDecorationLine') == 'underline')
        ok(t('ProjectTimeline styles'), at(f'{P} .brickory-project-timeline__row', 'letterSpacing') == '3px')
        ok(t('ProjectTimeline default props'), at(f'{P} .brickory-project-timeline__name', 'textTransform') == 'uppercase')
        ok(t('HorizontalBarChart one class'), at(f'{H} .brickory-horizontal-bar-chart__bar', 'height') == '6px', at(f'{H} .brickory-horizontal-bar-chart__bar', 'height'))
        ok(t('HorizontalBarChart one variable'), at(f'{H} .brickory-horizontal-bar-chart__bar', 'backgroundColor') == 'rgb(1, 2, 3)')
        ok(t('HorizontalBarChart classNames, also over a data rule'), at(f'{H} .brickory-horizontal-bar-chart__value', 'textDecorationLine') == 'underline' and at(f'{H} .brickory-horizontal-bar-chart__row', 'backgroundColor') == 'rgb(9, 9, 9)')
        ok(t('HorizontalBarChart styles'), at(f'{H} .brickory-chart__title', 'letterSpacing') == '3px')
        ok(t('HorizontalBarChart default props'), at(f'{H} .brickory-horizontal-bar-chart__name', 'textTransform') == 'uppercase')
        ok(t('planning: no console problems'), not pg.errs, pg.errs); pg.close()
    heavy = []
    for f in ('board', 'drag-list', 'event-calendar', 'project-timeline', 'chart'):
        for rule in re.findall(r'([^{}]+)\{', (ROOT / 'dist' / 'css' / f'{f}.css').read_text(encoding='utf-8')):
            if rule.strip().startswith('@'): continue
            for sel in re.split(r',\s*\n', rule.strip()):
                bare = sel
                while ':where(' in bare:
                    i = bare.index(':where('); d = 0
                    for j in range(i + 6, len(bare)):
                        d += {'(': 1, ')': -1}.get(bare[j], 0)
                        if not d: break
                    bare = bare[:i] + bare[j + 1:]
                if len(re.findall(r'\.[\w-]+|\[[^\]]*\]|(?<!:):[a-z][\w-]*', bare)) > 1 or '#' in bare or '!important' in sel: heavy.append(sel)
    ok('no rule weighs more than one class', not heavy, heavy)

    # ---- server and browser draw the same first page
    drawn = {}
    for zone in ('America/Los_Angeles', 'Pacific/Auckland'):
        r = subprocess.run(['node', 'test/ssr.mjs'], cwd=ROOT, env={**os.environ, 'TZ': zone}, capture_output=True, text=True, encoding='utf-8')
        if r.returncode: ok(f'server render in {zone}', False, r.stderr[-800:]); continue
        drawn[zone] = json.loads(r.stdout)
    west, east = drawn.get('America/Los_Angeles'), drawn.get('Pacific/Auckland')
    ok('server render: one zone is behind UTC and one ahead', bool(west and east) and west['offset'] > 0 > east['offset'])
    ok('server render: the same in both time zones', bool(west and east) and west['html'] == east['html'])
    ok('server render: dates are right', bool(west) and 'Training, 31 January 2027 to 2 February 2027' in west['html'] and '1 January 2027 to 31 March 2027' in west['html'])
    for zone in ('America/Los_Angeles', 'Asia/Kolkata'):
        ctx = b.new_context(timezone_id=zone); pg = ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + str(ROOT / 'test' / 'ssr.html')); pg.wait_for_timeout(400)
        ok(f'the browser takes over the server page in {zone}', not [e for e in errs if 'styles' not in e], errs); ctx.close()
    b.close()
print(f'{n - len(bad)} of {n} checks passed'); sys.exit(bool(bad))
