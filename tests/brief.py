"""Run the static page in Chrome. All URLs are intercepted locally."""
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def exercise(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 844})
    page.set_default_timeout(4000)
    errors, requests = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))

    def intercept(route):
        url = route.request.url
        if url == "http://studio.test/":
            return route.fulfill(path=Path(__file__).resolve().parents[1] / "index.html")
        requests.append(url)
        if len(requests) == 2:
            return route.fulfill(content_type="image/svg+xml",
                                 body='<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>')
        return route.abort()

    page.route("**/*", intercept)
    page.goto("http://studio.test/")
    brief = page.get_by_role("textbox", name="Shot brief")
    original = "A studio shot of a fictional teal teapot <demo>"
    page.context.set_offline(True)
    brief.fill(original)
    brief.press("Enter")
    plan = page.locator(".plan")
    expect(plan).to_contain_text("soft key light")
    expect(plan).to_contain_text(original)
    assert page.locator("demo").count() == 0
    assert not requests
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.get_by_role("button", name="Edit brief").click()
    expect(brief).to_have_value(original)
    expect(brief).to_be_focused()
    page.context.set_offline(False)
    brief.fill("Next idea")
    generate = page.locator(".generate")
    generate.evaluate("button => {button.click(); button.click();}")
    expect(page.get_by_role("status")).to_contain_text("Image unavailable")
    assert len(requests) == 1 and requests[0].startswith("https://image.pollinations.ai/prompt/")
    expect(brief).to_have_value("Next idea")
    expect(plan).to_contain_text(original)
    generate.press("Enter")
    expect(page.get_by_role("status")).to_contain_text("8 × 8")
    expect(page.get_by_role("img")).to_have_attribute("alt", "Generated still for " + original)
    assert len(requests) == 2
    expect(brief).to_have_value("Next idea")
    page.once("dialog", lambda dialog: dialog.dismiss())
    page.get_by_role("button", name="Edit brief").click()
    expect(brief).to_have_value("Next idea")
    assert not errors, errors
    page.close()
    print(f"Passed at {width}px with no external calls")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        try:
            for width in (320, 390, 1280):
                exercise(browser, width)
        finally:
            browser.close()
