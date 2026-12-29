"""Run with Playwright and locally installed Chrome from the repository root."""
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


with sync_playwright() as browser_api:
    chrome = browser_api.chromium.launch(channel="chrome")
    for width in (375, 1280):
        page = chrome.new_page(viewport={"width": width, "height": 900})
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(Path("index.html").resolve().as_uri())
        cards = page.locator("article")
        page.wait_for_selector("article", timeout=5000)
        assert cards.count() == 5
        page.locator("#filter").select_option("placeholders")
        assert cards.count() == 1 and "Restore {name}" in cards.inner_text()
        page.locator("#filter").select_option("all")
        page.locator("#search").fill("Warenkorb")
        assert cards.count() == 1
        page.locator("#search").fill("")
        page.locator("#budget").press("Home")
        assert page.locator(".over").count() >= 1
        page.locator("#dir").select_option("rtl")
        assert page.locator(".frame").first.get_attribute("dir") == "rtl"
        page.locator("#target").fill("{")
        assert page.locator("#save").is_disabled() and not cards.count()
        page.locator("#demo").click()
        assert cards.count() == 5
        page.locator("input[data-for=source]").set_input_files("source.json")
        page.locator("input[data-for=target]").set_input_files("target.json")
        page.wait_for_selector("article:has-text('Déconnexion')")
        assert cards.count() == 3
        with page.expect_download() as result:
            page.locator("#save").click()
        rows = json.loads(result.value.path().read_text(encoding="utf-8"))["rows"]
        assert len(rows) == 3 and rows[0]["key"] == "/nav/account"
        page.locator("#target").fill('{"nav":{"account":"<img src=x>"}}')
        assert not page.locator("img").count()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        print(f"Passed at {width}px")
        page.close()
    chrome.close()
