"""Exercise the actual storefront in an isolated, installed headless Chrome."""
import asyncio
import base64
import functools
import http.server
import json
import subprocess
import socket
import threading
import time
import urllib.request
from pathlib import Path
import websockets

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).parent
CHROME = Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe')

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

async def check_browser(port, debug_port):
    with urllib.request.urlopen(f'http://127.0.0.1:{debug_port}/json/list') as response:
        page = next(item for item in json.load(response) if item['type'] == 'page')
    async with websockets.connect(page['webSocketDebuggerUrl'], max_size=32*1024*1024, proxy=None) as ws:
        sequence = 0
        async def call(method, params=None):
            nonlocal sequence
            sequence += 1
            current = sequence
            await ws.send(json.dumps({'id': current, 'method': method, 'params': params or {}}))
            while True:
                message = json.loads(await ws.recv())
                if message.get('id') == current:
                    if 'error' in message:
                        raise RuntimeError(message['error'])
                    return message.get('result', {})
        async def js(expression):
            result = await call('Runtime.evaluate', {'expression': expression, 'returnByValue': True, 'awaitPromise': True})
            if 'exceptionDetails' in result:
                raise RuntimeError(result['exceptionDetails'])
            return result.get('result', {}).get('value')
        async def wait_for(expression):
            for _ in range(100):
                if await js(expression):
                    return
                await asyncio.sleep(.15)
            raise AssertionError(f'Timed out: {expression}')
        async def screenshot(name):
            result = await call('Page.captureScreenshot', {'format': 'png'})
            (HERE / name).write_bytes(base64.b64decode(result['data']))

        await call('Page.enable')
        await call('Emulation.setDeviceMetricsOverride', {'width': 1440, 'height': 1100, 'deviceScaleFactor': 1, 'mobile': False})
        await call('Page.navigate', {'url': f'http://127.0.0.1:{port}/shop.html'})
        await wait_for("!!document.querySelector('li.product[data-product-id=\"24\"] .rg-product-card__img-secondary')")
        await js("window.photoCard=document.querySelector('li.product[data-product-id=\"24\"]'); photoCard.scrollIntoView({block:'center'});")
        await wait_for("[...photoCard.querySelectorAll('img')].every(i=>i.complete && i.naturalWidth>0)")
        await call('Input.dispatchMouseEvent', {'type': 'mouseMoved', 'x': 3, 'y': 3})
        await asyncio.sleep(.35)
        assert await js("getComputedStyle(photoCard.querySelector('.rg-product-card__img-secondary')).opacity") == '0'
        await screenshot('shop-clean.png')
        bounds = await js("(()=>{const r=photoCard.querySelector('.piece-media').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()")
        await call('Input.dispatchMouseEvent', {'type': 'mouseMoved', **bounds})
        await asyncio.sleep(.4)
        assert await js("getComputedStyle(photoCard.querySelector('.rg-product-card__img-secondary')).opacity") == '1'
        assert await js("getComputedStyle(photoCard.querySelector('.rg-product-card__img-primary')).transform") == 'none'
        await screenshot('shop-hover.png')
        await js("photoCard.querySelector('[data-rg-card-colour=\"Dusty Rose Stole Set\"]').click()")
        assert await js("photoCard.querySelector('.rg-product-card__img-secondary').hidden") is True
        await js("photoCard.querySelector('[data-rg-card-colour=\"Ivory Stole Set\"]').click()")
        assert await js("photoCard.querySelector('.rg-product-card__img-secondary').hidden") is False
        await call('Input.dispatchMouseEvent', {'type': 'mouseMoved', 'x': 3, 'y': 3})
        await call('Input.dispatchKeyEvent', {'type': 'keyDown', 'key': 'Tab', 'code': 'Tab', 'windowsVirtualKeyCode': 9})
        await call('Input.dispatchKeyEvent', {'type': 'keyUp', 'key': 'Tab', 'code': 'Tab', 'windowsVirtualKeyCode': 9})
        await js("photoCard.querySelector('.piece-media > a').focus()")
        await asyncio.sleep(.4)
        assert await js("getComputedStyle(photoCard.querySelector('.rg-product-card__img-secondary')).opacity") == '1'
        await call('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-motion', 'value': 'reduce'}]})
        assert await js("getComputedStyle(photoCard.querySelector('.rg-product-card__img-secondary')).transitionDuration") == '0s'
        await js("document.activeElement.blur()")
        await call('Emulation.setDeviceMetricsOverride', {'width': 390, 'height': 844, 'deviceScaleFactor': 1, 'mobile': True})
        await call('Emulation.setTouchEmulationEnabled', {'enabled': True})
        await js("photoCard.scrollIntoView({block:'center'})")
        await asyncio.sleep(.3)
        assert await js('document.documentElement.scrollWidth <= innerWidth')
        assert await js("getComputedStyle(photoCard.querySelector('.rg-product-card__img-secondary')).opacity") == '0'
        await screenshot('shop-mobile.png')
        await call('Emulation.setDeviceMetricsOverride', {'width': 1440, 'height': 1100, 'deviceScaleFactor': 1, 'mobile': False})
        await call('Emulation.setTouchEmulationEnabled', {'enabled': False})
        await call('Page.navigate', {'url': f'http://127.0.0.1:{port}/product.html?id=24'})
        await wait_for("!!document.querySelector('[data-rg-thumb*=\"photo-lifestyle-v1.webp\"]')")
        await js("document.querySelector('[data-rg-thumb*=\"photo-lifestyle-v1.webp\"]').click()")
        assert 'photo-lifestyle-v1.webp' in await js("document.querySelector('#rg-gallery-main-img').getAttribute('src')")
        await wait_for("document.querySelector('#rg-gallery-main-img').complete && document.querySelector('#rg-gallery-main-img').naturalWidth > 0")
        await screenshot('product-gallery.png')
        result = {'desktopHover': 'pass', 'matchingColour': 'pass', 'keyboardFocus': 'pass', 'reducedMotion': 'pass', 'mobileLayout': 'pass', 'productGallery': 'pass'}
        (HERE / 'browser-results.json').write_text(json.dumps(result, indent=2) + '\n')
        print(json.dumps(result))
        await call('Browser.close')

def main():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    profile = ROOT / 'scratch' / f'product-photo-browser-{time.time_ns()}'
    profile.mkdir(parents=True, exist_ok=True)
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        debug_port = sock.getsockname()[1]
    process = subprocess.Popen([str(CHROME), '--headless=new', '--no-first-run', '--no-default-browser-check',
        '--disable-background-networking', f'--user-data-dir={profile}', f'--remote-debugging-port={debug_port}', 'about:blank'],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=subprocess.CREATE_NO_WINDOW)
    try:
        for _ in range(100):
            if process.poll() is not None:
                raise RuntimeError(f'Chrome exited before ready: {process.returncode}')
            try:
                urllib.request.urlopen(f'http://127.0.0.1:{debug_port}/json/version', timeout=1).close()
                break
            except OSError:
                time.sleep(.1)
        asyncio.run(check_browser(server.server_port, debug_port))
    finally:
        process.terminate()
        process.wait(timeout=15)
        server.shutdown()

if __name__ == '__main__':
    main()

