# Hold to Translate

Hold a word for about half a second or highlight a phrase on an HTTPS page. Choose a target language in the card that appears beside the text. The extension saves that choice in the current Chrome profile and uses it on the next selection. Change the default in the card or toolbar. Press Escape or click outside the card to dismiss it.

## Install on your own computer

Version 1.2.0 adds **Synonyms and antonyms** for individual German and English words. Open this section in the translation card to see words in the original language. The bundled starter dictionary works offline, including when a translation pack is unavailable. For example, German **schnell** lists **rasch** and **flink** as synonyms and **langsam** and **gemächlich** as antonyms. Some entries have only synonyms or only antonyms. On a mixed-language page, set **From** to the language of the selected word.

Version 1.1.0 adds a toolbar status for the current page and a **Copy translation** button on completed translations. On a mixed-language learning page, choose **From → German** once to keep translating German words on that page. Choose **Auto** to resume automatic detection. A page refresh resets the source override. The target language continues to be saved across pages.

1. Open `chrome://extensions` in desktop Chrome 138 or later.
2. Turn on **Developer mode**, click **Load unpacked**, and select the **extension** folder beside this README. It contains the manifest.
3. Refresh an existing webpage or open a new HTTPS page. For a toolbar shortcut, open Chrome’s puzzle-piece menu and pin **Hold to Translate**.
4. Hold or select some text, choose **Translate into**, and click **Download and translate** if Chrome needs a language pack. If Chrome cannot identify the original language, choose it under **From**. You can also correct a page’s language label there.

Chrome performs translation on the device. Language-pair availability depends on Chrome and its installed models. The extension works with selectable webpage text, including up to 2,000 characters per selection. Images, video pixels, Chrome settings, the built-in PDF viewer and editable fields are outside its scope. Embedded pages can restrict translation access. [Chrome Translator API](https://developer.chrome.com/docs/ai/translator-api)

## Publish on the Chrome Web Store

1. Register a Chrome Web Store developer account, pay Google’s one-time registration fee, and enable two-step verification on the publisher account. [Developer registration](https://developer.chrome.com/docs/webstore/register) · [Publisher account setup](https://developer.chrome.com/docs/webstore/set-up-account)
2. Use the public privacy policy hosted on Vercel. Its source is **store/privacy.html**. [Privacy policy](https://hold-to-translate-privacy.vercel.app/)
3. Open the developer dashboard, choose **Add new item**, and upload **hold-to-translate-1.0.0.zip**. The ZIP contains only the runtime extension files and has its manifest at the root. [Developer Dashboard](https://chrome.google.com/webstore/devconsole)
4. Complete the **Store listing** using the copy below, your developer contact, the screenshots **store/translation.png** and **store/choose-language.png**, and the icon at **extension/icons/128.png**. A small promotional image is included at **store/small-promo.png**. [Store images](https://developer.chrome.com/docs/webstore/images)
5. Complete **Privacy practices** using the implementation details below and the public policy URL. Under **Distribution**, choose **Public** so anyone can find the extension in the store. Submit for review. Google publishes after approval according to your publishing settings. [Publishing instructions](https://developer.chrome.com/docs/webstore/publish)

Chrome Web Store hosting covers the extension package and updates. Local unpacked installations work for personal testing. Self-hosted distribution on Windows and macOS uses enterprise management policies. Linux also supports manually installed self-hosted packages. [Distribution options](https://developer.chrome.com/docs/extensions/how-to/distribute)

### Store listing copy

**Name** — Hold to Translate

**Short description** — Hold a word or highlight a phrase to translate it on your device. Choose your preferred language once.

**Description** — Read a translation beside the original text as you browse. Hold a word for half a second or highlight a phrase, then choose your language. Hold to Translate remembers your choice for future selections. Change languages in the translation card or from the Chrome toolbar. Translation uses desktop Chrome’s on-device language packs and works on supported HTTPS pages.

### Privacy practices and permission justifications

- **Single purpose.** Translate the word or passage the user selects into their preferred language.
- **Storage.** Save one target-language code locally in the current Chrome profile.
- **Site access.** The content script listens for holds and selections and places the translation beside the selected text. It runs on HTTPS pages and local development pages. Site access makes the gesture available without first clicking the toolbar.
- **Data handling.** Selected webpage text and its language label are processed locally. The extension sends no user data to the publisher or third parties. Chrome handles language-pack downloads. The extension stores no browsing or translation history.
- **Remote code.** All extension JavaScript is bundled. The translation engine is a built-in browser API.

## Microsoft Edge Add-ons

The first submitted package is **hold-to-translate-edge-1.0.1.zip**. The local 1.2.0 update for Edge and Chrome is **hold-to-translate-1.2.0.zip**. To try the update in an existing unpacked installation, reload the extension on the browser’s extensions page, then refresh the webpage you want to translate. [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/public/login) · [Microsoft registration guide](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account)

**English listing description** — Read translations beside the original text in Microsoft Edge. Hold a word for half a second or highlight a phrase, then choose the language you want to read. Hold to Translate remembers that language for later selections. You can change it in the translation card or from the toolbar. Translation runs on your device using Edge’s language packs. On first use, Edge may need to download a pack. The extension works on supported secure webpages and skips editable fields.

**Certification notes** — Open an English-language HTTPS article in current desktop Edge. Hold a word, select French in the card, and choose **Download and translate** if prompted. Dismiss the card and highlight a second word to verify automatic translation into French. Open the toolbar popup to change the saved language. The extension itself requires no sign-in or purchase.

Use **extension/icons/128.png** for the logo. The single purpose and permissions above also apply to Edge. The browser handles language-pack downloads. [Public privacy policy](https://hold-to-translate-privacy.vercel.app/)

## Rebuild the upload

After changing the extension, increase the version in `extension/manifest.json` and create a new ZIP from inside that folder. For example, run this from the project directory with the new archive name:

```powershell
tar.exe -a -cf hold-to-translate-1.2.0.zip -C extension manifest.json languages.js word-relations.js content.js popup.html popup.css popup.js icons
```

The optional browser smoke test uses Node.js, Playwright and an installed desktop Chrome. Run `node tests/smoke.cjs` from an environment with Playwright available. Add `--native` to download an English–French model in the disposable profile and check a real translation.
