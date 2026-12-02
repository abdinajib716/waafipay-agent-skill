"""Renders demo/source/scene.html to frames, then MP4 + GIF with ffmpeg.

Requires: Python Playwright, Chrome/Chromium, ffmpeg.
Usage:    python demo/source/render.py            (full render, 16:9)
          python demo/source/render.py --vertical (TikTok/Reels 9:16 MP4)
          python demo/source/render.py test 5 14  (preview stills at given seconds)
"""
import os, sys, subprocess
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, ".."))
FRAMES = os.path.join(HERE, "frames")
FPS, DUR = 30, 26.0

VERT = "--vertical" in sys.argv
if VERT: sys.argv.remove("--vertical")

def main():
    test = len(sys.argv) > 1 and sys.argv[1] == "test"
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 720, "height": 1280} if VERT else {"width": 1280, "height": 720}, device_scale_factor=1.5)
        page.goto("file://" + os.path.join(HERE, "scene-vertical.html" if VERT else "scene.html"))
        page.wait_for_timeout(500)
        if test:
            for t in map(float, sys.argv[2:]):
                page.evaluate(f"renderAt({t})")
                page.screenshot(path=os.path.join(HERE, f"preview_{t}.png"))
            browser.close()
            return
        os.makedirs(FRAMES, exist_ok=True)
        for i in range(int(FPS * DUR)):
            page.evaluate(f"renderAt({i / FPS})")
            page.screenshot(path=os.path.join(FRAMES, f"f{i:04d}.jpg"), type="jpeg", quality=92)
        browser.close()

    mp4 = os.path.join(OUT, "waafipay-demo-tiktok.mp4" if VERT else "waafipay-demo.mp4")
    gif = os.path.join(OUT, "waafipay-demo.gif")
    pal = os.path.join(HERE, "palette.png")
    run = lambda *a: subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *a], check=True)
    run("-framerate", str(FPS), "-i", os.path.join(FRAMES, "f%04d.jpg"), "-c:v", "libx264",
        "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4)
    if VERT:
        print("Wrote", mp4); return
    run("-i", mp4, "-vf", "fps=12,scale=800:-1:flags=lanczos,palettegen=max_colors=160:stats_mode=diff", pal)
    run("-i", mp4, "-i", pal, "-lavfi",
        "fps=12,scale=800:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle", gif)
    print("Wrote", mp4, "and", gif)

if __name__ == "__main__":
    main()
