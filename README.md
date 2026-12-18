# Studio Agent

Turn a short description into a shot prompt you can review before requesting an image. Built for the GoStudio.ai product engineering intern assignment.

## Try a brief

1. Open the [browser demo](https://ankushsingh21123-blip.github.io/gostudio-creative-agent/) or open `index.html` locally in Chrome.
2. Enter **A studio product shot of a teal teapot on slate** and press Enter. The planner adds lighting and background details using rules in the page. Once loaded, this step works offline.
3. Copy the prompt or choose **Edit brief** to change the original description. Save important plans before closing or reloading the tab.
4. Optionally choose **Generate still**. This sends the shot prompt in a URL to Pollinations. Use fictional, non-sensitive details. Availability and access depend on that service. A failed request leaves the plan available for a manual retry.

The browser checks image loading and dimensions. It does not evaluate image quality, edit existing photos or make videos. The separate fal adapter in `server.js` is not used by the static demo.

## Check the browser flow

With Python and Chrome installed, run these commands in a virtual environment.

```sh
python -m pip install playwright
python tests/brief.py
```

The test runs the page at 320, 390 and 1280 pixels. It intercepts all requests, checks offline planning, simulates a failed request followed by a successful image fixture, and verifies duplicate-click protection and draft preservation. It does not contact an image provider.
