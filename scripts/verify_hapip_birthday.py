import json
from playwright.sync_api import sync_playwright
import time

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.goto('http://localhost:3000')
    page.wait_for_load_state('networkidle')
    time.sleep(2)

    # Grab all audio elements
    audios = page.query_selector_all('audio')
    print('AUDIO COUNT:', len(audios))
    for a in audios:
        src = a.get_attribute('src') or '(no src)'
        autoplay = a.get_attribute('autoplay') or ''
        loop = a.get_attribute('loop') or ''
        muted = a.get_attribute('muted') or ''
        print(f'  audio src={src}, autoplay={autoplay}, loop={loop}, muted={muted}')

    # Grab all canvas elements
    canvases = page.query_selector_all('canvas')
    print('CANVAS COUNT:', len(canvases))
    for c in canvases:
        stage = c.get_attribute('data-stage') or '(no data-stage)'
        classlist = c.get_attribute('class') or '(no class)'
        print(f'  canvas data-stage={stage}, class={classlist}')

    # Full page text search for Sia/Snowman/m4a
    text = page.content()
    idx_sia = text.find('Sia')
    idx_m4a = text.find('m4a')
    idx_snowman = text.find('Snowman')
    print(f"'Sia' found at index {idx_sia}: '{text[max(0,idx_sia-20):idx_sia+40]}'")
    print(f"'m4a' found at index {idx_m4a}: '{text[max(0,idx_m4a-20):idx_m4a+40]}'")
    print(f"'Snowman' found at index {idx_snowman}: '{text[max(0,idx_snowman-20):idx_snowman+40]}'")

    # Page title
    print('PAGE TITLE:', page.title())

    # Full page screenshot
    page.screenshot(path='/tmp/habiba_debug.png', full_page=True)
    print('[OK] Screenshot saved to /tmp/habiba_debug.png')

    browser.close()
    print('\n[VERIFICATION COMPLETE]')
