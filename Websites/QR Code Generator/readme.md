# QR Code Generator: Codes for Links, Text and Wi-Fi

Type a link, some text or your Wi-Fi details and the code draws itself as you type. Pick one of six colours (the whole page follows it) and one of three shapes, then save it as a picture or an SVG, or copy it. Nothing leaves your browser.

**[Open The QR Code Generator](https://archive-mountain.netlify.app/Websites/QR%20Code%20Generator/)**

![QR Code Generator](./Screenshot.png)

Plain HTML, CSS and JavaScript with no build step: serve the folder and open `index.html`. `js/draw.js` turns the grid of squares into SVG, and `js/vendor/qrcode.js` is [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 by Kazuhiko Arase (MIT), which works out the grid.

## Licence

The first version was Brad Traversy's QR code tutorial, under the MIT licence:

Copyright &copy; 2022 Brad Traversy

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
