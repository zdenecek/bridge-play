# bridge-play

Double dummy play of a bridge deal in the browser, shared by the hand viewer on
[bridge.zdenektomis.eu](https://bridge.zdenektomis.eu/handviewer/) and
[vysledky.bkpraha.cz](https://vysledky.bkpraha.cz).

- `bridge-play`: the play logic (`position`, `undo`, `cardValues`, …), no DOM.
- `bridge-play/element`: the `<bridge-play>` custom element.

```ts
import { defineBridgePlay } from 'bridge-play/element';
import { connectDdsWorker } from 'bridge-dds-wasm/client';

defineBridgePlay();
const el = document.createElement('bridge-play');
el.solver = connectDdsWorker();
el.deal = { hands, dealer: 'N', vul: 'None', board: 1 };
el.table = ddTable; // optional, from bridge-dds-wasm analyse()
el.play = { contract: { strain: 'H', declarer: 'S', level: 4 }, played: [] };
el.addEventListener('play-change', (e) => save(e.detail));
el.addEventListener('close', () => el.remove());
```

`lang="en"` switches the texts to English (Czech by default, or the page's language).
Colours follow the `--bp-*` custom properties listed in `src/style.ts`.
