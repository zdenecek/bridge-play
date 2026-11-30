import type { Seat, Vul } from './model.js';

export interface PlayTexts {
  seats: Record<Seat, string>;
  vuls: Record<Vul, string>;
  compass: (dealer: string, vul: string) => string;
  nt: string;
  toPlay: string;
  done: string;
  undo: string;
  restart: string;
  auto: string;
  autoHelp: string;
  hide: (side: string) => string;
  hideHelp: string;
  pick: string;
  dd: string;
  ddTitle: string;
  failed: string;
  lastTrick: string;
  lastTrickHelp: string;
  helpTitle: string;
  help: string[];
  stop: string;
  revoke: string;
}

export const cs: PlayTexts = {
  seats: { N: 'Sever', E: 'Východ', S: 'Jih', W: 'Západ' },
  vuls: { None: 'nikdo', NS: 'NS', EW: 'EW', All: 'oba' },
  compass: (dealer, vul) => `Rozdává ${dealer}, stav her: ${vul}`,
  nt: 'BT',
  toPlay: 'Na tahu',
  done: 'Dohráno',
  undo: 'Vrátit kartu',
  restart: 'Hrát znovu od výnosu',
  auto: 'Auto',
  autoHelp: 'Hrajete za hlavního hráče bez nápovědy double dummy, obránci hrají sami vždy nejlepší kartou.',
  hide: (side) => `Skrýt ${side}`,
  hideHelp: 'Skryje karty obránců, dokud se nedohraje.',
  pick: 'Jiný závazek vyberete kliknutím do tabulky. Čísla u karet jsou zdvihy, které strana na tahu po zahrání karty získá.',
  dd: 'double dummy',
  ddTitle: 'Počet zdvihů s otevřenými kartami (double dummy)',
  failed: 'Analýzu se nepodařilo spočítat.',
  lastTrick: 'Minulý zdvih',
  lastTrickHelp: 'Poslední dohraný zdvih podle hráčů, tučně vítězná karta.',
  helpTitle: 'Nápověda',
  help: [
    'Sehrávka s otevřenými kartami (double dummy): obě strany vidí všechny karty a hrají nejlépe.',
    'Číslo u karty říká, kolik zdvihů strana na tahu celkem získá, když tu kartu zahraje. Zelená je nejlepší karta, žlutá stojí zdvih, červená dva a víc. Šedé karty zahrát nejdou, je třeba přiznat barvu.',
    'Tabulka vpravo nahoře ukazuje, kolik zdvihů každý hráč uhraje v každé barvě. Kliknutím na políčko vyberete jiný závazek a hraje se znovu od výnosu.',
    'Auto: hrajete za hlavního hráče a stůl bez čísel, obránci hrají sami vždy nejlepší kartou. Výnos zahrají také sami, pokud už nějaký nezahrajete před zapnutím Auto. Jejich karty jsou skryté, tlačítkem Skrýt je zase ukážete. Na konci uvidíte, kolik zdvihů šlo uhrát.',
    '↶ vrátí poslední kartu (v Auto i odpovědi obránců), ⟲ začne znovu od výnosu, ✕ sehrávku ukončí.',
    'Uprostřed je rozehraný zdvih; dokončený zůstane vidět, dokud se nevynese další, a vítězná karta je zvýrazněná. Vpravo dole je pro kontrolu minulý zdvih, tučně vítězná karta.',
  ],
  stop: 'Ukončit sehrávku',
  revoke: 'Renonc: karta nepřiznává barvu',
};

export const en: PlayTexts = {
  seats: { N: 'North', E: 'East', S: 'South', W: 'West' },
  vuls: { None: 'none', NS: 'NS', EW: 'EW', All: 'all' },
  compass: (dealer, vul) => `Dealer ${dealer}, vulnerable: ${vul}`,
  nt: 'NT',
  toPlay: 'To play',
  done: 'Played out',
  undo: 'Take back a card',
  restart: 'Start again from the lead',
  auto: 'Auto',
  autoHelp: 'You play as declarer without double dummy help; the defenders play themselves, always a best card.',
  hide: (side) => `Hide ${side}`,
  hideHelp: 'Hides the defenders’ cards until the hand is played out.',
  pick: 'Pick another contract by clicking the table. The number by each card is the tricks the side to play ends with after it.',
  dd: 'double dummy',
  ddTitle: 'Double dummy tricks',
  failed: 'The analysis could not be computed.',
  lastTrick: 'Last trick',
  lastTrickHelp: 'The last finished trick by seat, the winning card in bold.',
  helpTitle: 'Help',
  help: [
    'Double dummy play: both sides see all the cards and play their best.',
    'The number by a card is the tricks the side to play ends with if it plays that card. Green is a best card, yellow costs a trick, red two or more. Grey cards cannot be played, the suit led must be followed.',
    'The table at the top right shows the tricks each player takes in each strain. Click a cell to play another contract, from the lead.',
    'Auto: you play declarer and dummy without the numbers, the defenders play themselves, always a best card. They make the opening lead too, unless you play one before turning Auto on. Their cards are hidden; the Hide button shows them again. At the end you see what could have been made.',
    '↶ takes back the last card (in Auto also the defenders’ replies), ⟲ starts again from the lead, ✕ stops playing.',
    'The trick in progress is in the middle; a finished one stays until the next lead, with the winning card marked. The last trick is shown at the bottom right, the winning card in bold.',
  ],
  stop: 'Stop playing',
  revoke: 'Revoke: the card does not follow suit',
};
