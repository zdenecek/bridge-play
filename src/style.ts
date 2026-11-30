/**
 * Colours come from custom properties the page may set on the element (they pass into the shadow
 * root): --bp-ink, --bp-muted, --bp-rule, --bp-field, --bp-accent, --bp-spade, --bp-heart,
 * --bp-diamond, --bp-club, --bp-vul, --bp-nonvul, --bp-error.
 */
export const css = `
:host {
  display: block;
  width: calc(var(--bp-need, 24) * 1em);
  max-width: 100%;
  --ink: var(--bp-ink, #222);
  --muted: var(--bp-muted, #5f6661);
  --rule: var(--bp-rule, #e3e6e3);
  --field: var(--bp-field, #fff);
  --accent: var(--bp-accent, #1a881a);
  --spade: var(--bp-spade, #33339b);
  --heart: var(--bp-heart, #ff0000);
  --diamond: var(--bp-diamond, #ff9b00);
  --club: var(--bp-club, #32ad01);
  --vul: var(--bp-vul, #d93636);
  --nonvul: var(--bp-nonvul, #1a881a);
  --error: var(--bp-error, #c62828);
  --slot: 1.15em;
  color: var(--ink);
}
:host([hidden]) { display: none; }
* { box-sizing: content-box; }
button { font: inherit; }

.fit { container-type: inline-size; }
.deal { display: flex; flex-direction: column; align-items: center; gap: 0.6em; }

.bar {
  align-self: stretch;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3em 0.9em;
  padding: 0.35em 0.5em 0.35em 0.75em;
  border-radius: 0.6em;
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  font-size: 0.65em;
  color: var(--muted);
  white-space: nowrap;
}
.info { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.2em 0.9em; flex: 1 1 auto; }
.contract { font-weight: 700; color: var(--ink); font-size: 1.15em; cursor: help; }
.tricks { font-variant-numeric: tabular-nums; font-weight: 600; min-width: 6.2em; }
.acts { margin-left: auto; display: flex; gap: 0.25em; }
.pill, .round {
  height: 2em;
  border: 1px solid var(--rule);
  background: var(--field);
  color: var(--ink);
  cursor: pointer;
  padding: 0;
}
.pill { padding: 0 0.7em; margin-right: 0.3em; border-radius: 999px; font-weight: 600; color: var(--muted); }
.round { width: 2em; border-radius: 50%; }
.pill:hover, .round:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
.round:disabled { opacity: 0.35; cursor: default; }
.pill[aria-pressed="true"], .round[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: #fff; }

.help {
  align-self: stretch;
  font-size: 0.6em;
  line-height: 1.45;
  background: var(--field);
  border: 1px solid var(--rule);
  border-radius: 0.8em;
  padding: 0.6em 1em;
}
.help ul { margin: 0; padding-left: 1.1em; }
.help li + li { margin-top: 0.25em; }

.board {
  display: grid;
  grid-template-columns: minmax(5.5em, auto) auto minmax(5.5em, auto);
  justify-content: center;
  align-items: center;
  gap: 0.15em 0.5em;
}

.hand {
  display: grid;
  grid-template-columns: 1em auto;
  column-gap: 0.3em;
  line-height: 1.35;
  padding: 0.15em 0.35em;
  border-radius: 8px;
  width: calc(1.3em + var(--n) * var(--slot));
  box-shadow: inset 0 0 0 1px transparent;
}
.hand.to-play {
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 35%, transparent);
}
.hand.hidden .suit { opacity: 0.3; }
.cards { display: flex; font-weight: 500; white-space: nowrap; }
.n { grid-column: 2; grid-row: 1; align-self: end; justify-self: center; }
.e { grid-column: 3; grid-row: 2; justify-self: start; }
.s { grid-column: 2; grid-row: 3; align-self: start; justify-self: center; }
.w { grid-column: 1; grid-row: 2; justify-self: end; }

.suit { text-align: center; }
.suit-s { color: var(--spade); }
.suit-h { color: var(--heart); }
.suit-d { color: var(--diamond); }
.suit-c { color: var(--club); }

.card {
  position: relative;
  flex: none;
  width: var(--slot);
  box-sizing: border-box;
  font: inherit;
  line-height: inherit;
  text-align: left;
  color: var(--ink);
  background: none;
  border: 0;
  border-radius: 0.25em;
  padding: 0 0 0 0.08em;
  margin: 0;
}
.card sub {
  position: absolute;
  right: 0.06em;
  bottom: 0.12em;
  font-size: 0.48em;
  font-weight: 600;
  line-height: 1;
}
button.card { cursor: pointer; }
button.card:hover:not(:disabled) { outline: 2px solid var(--accent); outline-offset: -1px; }
button.card:disabled { opacity: 0.6; cursor: default; }
button.card.revoke { opacity: 1; outline: 1px dashed var(--error); outline-offset: -1px; color: var(--muted); }
.tc.revoke, .last-grid .revoke { box-shadow: 0 0 0 1px var(--error); border-radius: 0.3em; }
.v0 { background: color-mix(in srgb, #32ad01 22%, transparent); }
.v1 { background: color-mix(in srgb, #ff9b00 28%, transparent); }
.v2 { background: color-mix(in srgb, #ff3b30 22%, transparent); }

.header {
  grid-row: 1;
  grid-column: 1;
  align-self: center;
  justify-self: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.1;
}
.num { font-size: 1.6em; font-weight: 700; }
.sub { font-size: 0.6em; color: var(--muted); white-space: nowrap; }

.center { grid-row: 2; grid-column: 2; display: flex; justify-content: center; padding: 0.2em; }
.compass { display: block; width: 5.4em; }
.compass text { fill: #fff; font-family: var(--bp-compass-font, inherit); font-size: 34px; font-weight: 700; }

.trick {
  display: grid;
  grid-template-columns: repeat(3, 1.8em);
  grid-template-rows: repeat(3, 1.8em);
  place-items: center;
  width: 5.4em;
  height: 5.4em;
}
.tc { font-weight: 600; font-size: 0.85em; color: var(--muted); opacity: 0.5; white-space: nowrap; }
.tc.has {
  opacity: 1;
  color: var(--ink);
  background: var(--field);
  border: 1px solid var(--rule);
  border-radius: 0.3em;
  padding: 0.05em 0.25em;
}
.tc.next:not(.has) { opacity: 1; color: var(--accent); }
.trick.done .tc.has { opacity: 0.45; }
.trick.done .tc.won { opacity: 1; border-color: var(--accent); }
.tc-n, .lt-n { grid-row: 1; grid-column: 2; }
.tc-e, .lt-e { grid-row: 2; grid-column: 3; }
.tc-s, .lt-s { grid-row: 3; grid-column: 2; }
.tc-w, .lt-w { grid-row: 2; grid-column: 1; }

.dd {
  grid-row: 1;
  grid-column: 3;
  align-self: start;
  justify-self: end;
  border-collapse: collapse;
  font-size: 0.6em;
  line-height: 1.2;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.dd th, .dd td { border: 0; background: none; }
.dd thead th { padding: 0.1em 0.35em 0.2em; border-bottom: 1px solid var(--rule); }
.dd thead .suit { color: var(--muted); }
.dd tbody th { padding: 0.1em 0.35em 0.1em 0; font-weight: 600; }
.dd td { padding: 0.1em 0.35em; text-align: center; cursor: pointer; border-radius: 0.25em; }
.dd td.makes { color: var(--ink); font-weight: 700; }
.dd td:hover { background: color-mix(in srgb, var(--accent) 15%, transparent); }
.dd td.picked { background: var(--accent); color: #fff; }

.corner {
  grid-row: 3;
  grid-column: 3;
  align-self: end;
  justify-self: end;
  font-size: 0.6em;
  color: var(--muted);
  text-align: center;
}
.failed { color: var(--error); }
.last { margin: 0; }
.last figcaption { margin-bottom: 0.1em; }
.last-grid {
  display: grid;
  grid-template-columns: repeat(3, 1.9em);
  grid-template-rows: repeat(3, 1.25em);
  place-items: center;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.last-grid .suit { color: inherit; }
.last-grid .won { color: var(--ink); font-weight: 700; }
`;
