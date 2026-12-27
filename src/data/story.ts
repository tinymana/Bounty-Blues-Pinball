/** Comic-book story beats. Panels use the key art and the inked cast. */
export interface Panel { art?: string; focus?: [number, number, number]; face?: string; nova?: string; who?: string; text: string; sfx?: string; caption?: boolean; w?: number }
export interface Choice { text: string; a: string; b: string; effect: { a: Record<string, number | string>; b: Record<string, number | string> } }
export interface Scene { id: string; title: string; panels: Panel[]; choice?: Choice }
export const SCENES: Record<string, Scene> = {
  intro: { id: 'intro', title: 'Prologue', panels: [
    { art: 'skyline', focus: [0.6, 0.25, 1.05], text: 'Nova Vale. Independent bounty hunter. Independent meaning: nobody else is paying.', caption: true },
    { face: 'broker', who: 'The Broker', text: 'Two million, five hundred thousand credits, Miss Vale. The Orchestra has been very patient.' },
    { art: 'orbit', focus: [0.2, 0.62, 1.7], nova: 'worried', who: 'Nova', text: 'I inherited the ship. I did not know the ship had inherited the debt.' },
    { face: 'broker', who: 'The Broker', text: 'Also, small thing. Somebody has put a bounty on you. A modest one. I would be insulted.' },
    { art: 'club', focus: [0.25, 0.4, 1.4], nova: 'happy', who: 'Nova', text: 'Then I had better get to work before I am somebody else’s.', sfx: 'CLACK!' } ] },
  ch2: { id: 'ch2', title: 'Chapter Two: Everyone Has a Tell', panels: [
    { face: 'johnny', who: 'Johnny Static', text: 'You want a free one, Vale? I have a tape with your name on it. Literally. A man reading your name.' },
    { art: 'freeway', focus: [0.62, 0.3, 1.5], nova: 'fierce', who: 'Nova', text: 'Whose voice?' },
    { face: 'johnny', who: 'Johnny Static', text: 'That is the thing, sweetheart. I know every voice in this city. I do not know that one. And it sounded fond of you.' },
    { art: 'skyline', focus: [0.2, 0.4, 1.3], text: 'The lanes to Red Dust, The Graveyard and Blue Paradise are open.', caption: true } ],
    choice: { text: 'Johnny offers to erase his tapes of 40 million private calls, or sell you a copy.', a: 'Erase them', b: 'Take the copy', effect: { a: { rep: 40, mood: 1 }, b: { credits: 12000, mood: -1 } } } },
  ch3: { id: 'ch3', title: 'Chapter Three: Sheet Music', panels: [
    { face: 'undertaker', who: 'The Undertaker', text: 'I dug a grave six years ago for a Captain Cassius Reed. A lovely spot. Nobody ever came to fill it.' },
    { art: 'boarding', focus: [0.4, 0.3, 1.5], nova: 'dash', who: 'Nova', text: 'Reed taught me to fly. He is dead. I went to the funeral.' },
    { face: 'undertaker', who: 'The Undertaker', text: 'Yes. So did he. Back row. Good hat.', sfx: 'DOOM' } ],
    choice: { text: 'The Undertaker keeps the names of everyone he has buried alive. The families would pay to know.', a: 'Tell them for free', b: 'Charge a finder’s fee', effect: { a: { rep: 60, mood: 1 }, b: { credits: 25000, mood: -1 } } } },
  ch4: { id: 'ch4', title: 'Chapter Four: Black Sun', panels: [
    { face: 'mercury', who: 'Saint Mercury', text: 'I drove him, you know. The Conductor. He hums while he plans. It was always the same tune.' },
    { art: 'club', focus: [0.43, 0.38, 2.2], text: 'He hums it for you. You know it. Reed used to whistle it over the engine noise.', caption: true },
    { art: 'skyline', focus: [0.7, 0.2, 1.25], nova: 'cool', who: 'Nova', text: 'Set course for Black Sun.' } ] },
  ch5: { id: 'ch5', title: 'Chapter Five: Coda', panels: [
    { face: 'cadenza', who: 'Cadenza', text: 'He signed your bounty himself. Every year, on your birthday. Just enough that they would chase you. Never enough that they would catch you.' },
    { face: 'cipher', who: 'Cipher', text: 'THE LEDGER IS ABOARD YOUR SHIP. HE HID IT WITH THE ONLY PILOT HE TRUSTED NOT TO STOP.' },
    { art: 'boarding', focus: [0.42, 0.25, 1.3], nova: 'fierce', who: 'Nova', text: 'Then I will bring it back to him. In person.', sfx: 'LET’S GO' } ] },
  end: { id: 'end', title: 'The Last Call', panels: [
    { face: 'conductor', who: 'Cassius Reed', text: 'I built the Orchestra to end a war. Then it wanted another one. I could not stop it. I could only make sure somebody good was still flying.' },
    { art: 'orbit', focus: [0.27, 0.6, 1.9], nova: 'worried', who: 'Nova', text: 'You put a price on my head, Cass.' },
    { face: 'conductor', who: 'Cassius Reed', text: 'I put a rhythm under your feet. Look how you play.' },
    { art: 'skyline', focus: [0.5, 0.35, 1.05], text: 'The ledger burns for nine minutes. Two and a half million credits of it is yours.', caption: true },
    { art: 'freeway', focus: [0.6, 0.35, 1.2], nova: 'happy', who: 'Nova', text: 'Well, crew. We are officially broke instead of unofficially broke. Who is hungry?', sfx: 'FIN' } ] },
};
export const CHAPTERS: Record<number, { need: string[]; rep: number; goal: string; next: string }> = {
  1: { need: ['johnny'], rep: 0, goal: 'Capture Johnny Static', next: 'ch2' },
  2: { need: ['ruby', 'undertaker'], rep: 60, goal: 'Capture Ruby Roulette and The Undertaker', next: 'ch3' },
  3: { need: ['midnight', 'mercury'], rep: 190, goal: 'Capture Dr. Midnight and Saint Mercury', next: 'ch4' },
  4: { need: ['cadenza', 'cipher'], rep: 400, goal: 'Capture Cadenza and Cipher', next: 'ch5' },
  5: { need: ['conductor'], rep: 650, goal: 'Capture The Conductor', next: 'end' },
};
export const REACT: Record<string, { a: string; b: string }> = { ch2: { a: 'marlowe:Good. Some things should stay private.', b: 'marlowe:I did not hear that. I was a cop for twenty years. I heard that.' }, ch3: { a: 'suture:That was kind. Kindness is terrible for business.', b: 'gasket:We are charging widows now? ...How much?' } };
