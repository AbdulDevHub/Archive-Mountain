# Tampermonkey Valley: Browser Userscripts

Small scripts that change how websites behave. They run in the [Tampermonkey](https://www.tampermonkey.net/) browser extension.

| Script | What it does | Runs on |
| --- | --- | --- |
| [Disable Bing Scroll](./Disable%20Bing%20Scroll.user.js) | Stops Bing results from scrolling into the chat panel | Bing |
| [Fullscreen Toggle](./Fullscreen%20Toggle.user.js) | `Shift + Alt + F` turns fullscreen on or off | Every site |
| [Hide Scrollbar](./Hide%20Scrollbar.user.js) | Hides the page's scrollbar | Every site and local files |
| [Horizontal to Vertical Scroll Remapper](./Horizontal%20to%20Vertical%20Scroll%20Remapper.user.js) | Turns a sideways wheel, like the MX Master's thumb wheel, into normal scrolling | Every site |
| [Video Aspect Ratio Stretcher](./Video%20Aspect%20Ratio%20Stretcher.user.js) | Stretches videos to fill a 16:10 screen. `U` cycles through its modes | Every site |
| [Webtoon Dark Mode](./Webtoon%20Dark%20Mode.user.js) | Gives Webtoon a dark background | Webtoon |
| [YouTube Shorts to Watch Redirect](./YouTube%20Shorts%20to%20Watch%20Redirect.user.js) | Opens Shorts in the normal video player | YouTube |

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Open a script above and click **Raw**.
3. Click **Install**.

To use Hide Scrollbar on local files, change the `file:///` line at the top to your own folder and allow Tampermonkey to access file URLs.

## Credits

Disable Bing Scroll is by [u/pinpann on Reddit](https://reddit.com/11f1yb6). The rest are mine.
