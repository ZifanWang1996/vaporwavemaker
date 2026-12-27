"""External preview check. Requires Python Playwright, its browsers, and Pillow.
Usage: python qa/verify_cover.py PREVIEW_URL PHOTO EXISTING_OR_NEW_EVIDENCE_DIR
"""
import base64
import io
import sys
from pathlib import Path
from time import monotonic

from PIL import Image, ImageChops
from playwright.sync_api import expect, sync_playwright


def check(browser_type, url, photo, evidence):
    browser = browser_type.launch()
    try:
        page = browser.new_page(accept_downloads=True, viewport={'width': 1366, 'height': 768})
        page.goto(url, wait_until='domcontentloaded')
        editor = page.get_by_role('region', name='Cover maker')
        export = editor.get_by_role('button', name='Export 1080 × 1080 PNG')
        start = monotonic()
        editor.locator('#photo').set_input_files(photo)
        expect(export).to_be_enabled(timeout=60000)
        print(browser_type.name, 'proof ready (s):', round(monotonic() - start, 2), flush=True)
        editor.locator('summary').click()
        editor.get_by_role('combobox', name='Move lettering').select_option('artist')
        slider = editor.get_by_role('slider', name='Scanlines', exact=True)
        value = int(slider.input_value())
        slider.press('ArrowRight')
        expect(slider).to_have_value(str(value + 1))
        editor.locator('summary').click()
        expect(slider).to_have_count(0)
        previous = None
        for palette in ('Neon rose', 'Night drive'):
            preset = editor.get_by_role('group', name='Palette', exact=True).get_by_role('button', name=palette)
            preset.click()
            expect(preset).to_have_attribute('aria-pressed', 'true')
            link = editor.get_by_role('link', name='Download edited PNG')
            expect(link).to_have_count(0)
            proof = editor.locator('canvas').evaluate("c => c.toDataURL('image/png').split(',')[1]")
            start = monotonic()
            with page.expect_download(timeout=60000) as event:
                export.click()
            path = evidence / f'{browser_type.name}-{palette}.png'
            event.value.save_as(path)
            print(browser_type.name, path, path.stat().st_size, 'bytes; download (s):', round(monotonic() - start, 2), flush=True)
            expect(link).to_be_visible()
            with Image.open(path) as png, Image.open(io.BytesIO(base64.b64decode(proof))) as canvas:
                png.load()
                assert png.format == 'PNG' and png.size == (1080, 1080), path
                pixels = png.convert('RGB')
                assert ImageChops.difference(pixels, canvas.convert('RGB')).getbbox() is None, 'Download differs from proof'
                if previous is not None:
                    assert ImageChops.difference(previous, pixels).getbbox(), 'Palette did not change downloaded pixels'
                previous = pixels
        expect(page.get_by_role('button', name='Verify and export ZIP')).to_have_count(0)
        page.goto(url.rstrip('/') + '/pricing/', wait_until='domcontentloaded')
        expect(page.get_by_text('Coming soon', exact=True).first).to_be_visible()
    finally:
        browser.close()


if __name__ == '__main__':
    preview, fixture, directory = sys.argv[1:]
    out = Path(directory)
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        for engine in (pw.chromium, pw.webkit):
            check(engine, preview, Path(fixture), out)
