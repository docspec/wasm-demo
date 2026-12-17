# Changelog

## [0.1.1](https://github.com/docspec/wasm-demo/compare/v0.1.0...v0.1.1) (2026-12-15)


### Bug Fixes

* keep the page when the editor cannot be loaded ([7e4d66c](https://github.com/docspec/wasm-demo/commit/7e4d66ccfd678ce76a658bc3be593dd3782151a4))
* make the drop target span the whole window ([418bb3a](https://github.com/docspec/wasm-demo/commit/418bb3a913b60e9221ba18c3e2b4aa6f6f381b2b))
* refuse a file when the editor failed to load ([fb8024c](https://github.com/docspec/wasm-demo/commit/fb8024cd0601657c81013502db3f5867f1249c4f))
* refuse extensions that only exist as inherited object keys ([cfb672c](https://github.com/docspec/wasm-demo/commit/cfb672c6deb84bb97010eae71b5bb92c3d1e71db))
* reject docspec output that is not a list of blocks ([bb093ff](https://github.com/docspec/wasm-demo/commit/bb093ff674bc257b4067a0dc8b2bd9261144a08b))
* reject imports at once when the converter failed to start ([218821e](https://github.com/docspec/wasm-demo/commit/218821e73adb86e59909a5c99d893ae34b506546))
* run conversions one at a time and reject on a worker error ([e839853](https://github.com/docspec/wasm-demo/commit/e839853c222aa0d69f649db46051e5e8cbe96787))
* say when a file name has no extension ([50361c0](https://github.com/docspec/wasm-demo/commit/50361c0f734d47a2c593d2b9d37c920731394c00))
* say when the converter output is not valid json ([3960177](https://github.com/docspec/wasm-demo/commit/3960177476035f8d3d7239dd7338c6557ea6fcb8))
* show an error when the editor rejects an imported block ([88fc4ce](https://github.com/docspec/wasm-demo/commit/88fc4ce4ee58f6a0e52443ddc31319286bd27a06))


### Performance Improvements

* load the editor in its own chunk, before the converter ([a63ad88](https://github.com/docspec/wasm-demo/commit/a63ad883ef681674f1a48cc489bad189c6209370))

## 0.1.0 (2026-12-15)


### Features

* import DOCX, ODT, Markdown and HTML into BlockNote in the browser ([d4ecb99](https://github.com/docspec/wasm-demo/commit/d4ecb99ae3e9423bcd42fc5c76b4d642eeb96453))
