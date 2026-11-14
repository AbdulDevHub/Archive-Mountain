/**
 * Original Xianxia passages for the later realms (written for this project).
 * Each passage may only use its realm's characters (a test enforces it):
 * realm 3: letters, space and , . ; / ' " ? ! - :   realm 4: + digits   realm 5: + symbols.
 * Use straight quotes and a plain hyphen, never curly quotes or long dashes.
 */
export interface Passage {
  realm: number
  text: string
}

const R3 = [
  `The first rule of the Azure Cloud Sect: a disciple who cannot sit still cannot stand tall. Sit, breathe, and let the mountain teach you.`,
  `"Why do you climb?" the gatekeeper asked. The boy looked at the clouds and said, "Because the path is there, and I am not yet tired."`,
  `Elder Shen never raised her voice. She only tapped the stone once, and the whole courtyard fell silent; even the cranes stopped to listen.`,
  `Do not chase the dragon's tail. Walk your own road, step by step, and one morning you will find the dragon waiting at your door.`,
  `The manual had no title, only a single line on the first page: "Breathe in the mist, breathe out the dust." Nothing else. It was enough.`,
  `Rule seven: never draw a blade inside the Hall of Quiet Waters. Rule eight: if you must, make it quick, and apologize to the koi.`,
  `A cultivator who rushes the core will crack it like a cold bowl in hot water. Patience is not slow; it is the fastest road that does not break.`,
  `"Is the summit far?" "Farther than your legs, closer than your heart." The old monk smiled and went back to sweeping the steps.`,
  `Qi gathers where the mind is calm. Let your thoughts settle like silt in a pond, and the water will show you the moon.`,
  `On the pillar above the sea of clouds, someone had carved a single word: Endure. Below it, in smaller letters: and eat well.`,
  `The sword is not the strength. The hand is not the strength. The breath behind the hand, steady and unhurried - that is the strength.`,
  `Thunder rolled over the pillars. Disciples ran for cover; only the girl in the grey robe looked up, as if the storm had called her name.`,
  `Never trust a pill that glows on its own. Never trust a merchant who says it is safe. Above all, never trust yourself after midnight.`,
  `"You missed the same stroke again," said the master. "Good. Now you know which stroke is yours to master."`,
  `Lanterns floated down the river, each one carrying a wish. The disciple wrote hers in careful letters: Let my hands be steady.`,
  `Golden Core is not a prize; it is a promise. Every breath you took on the lower peaks is folded inside it, like pages in a closed book.`,
  `Some say the sea of clouds has no bottom. Others say it is only very deep. The cranes who live there have never said a word about it.`,
  `Speak softly to the stone and it will hold you. Stamp on it in anger and it will remember. Mountains have long memories.`,
  `The scripture warned: "Haste scatters qi like wind scatters ash." The young disciple read it twice, slowly, just to be sure.`,
  `When the bell rang at dusk, the whole mountain exhaled. Smoke rose from the kitchens; somewhere, an elder was burning the rice again.`,
]

const R4 = [
  `In the 3rd year of the Jade Reign, 108 disciples climbed the Thousand Steps. By nightfall only 12 remained, and by dawn, only 1.`,
  `The ledger records 7 floating isles, 49 bridges and 365 lanterns. No one has ever counted the clouds; the clerks tried in year 21 and gave up.`,
  `Breathe in for 4 counts, hold for 7, release for 8. Repeat 9 times at dawn and 9 at dusk. In 30 days, your meridians will hum like strings.`,
  `Elder Mo is 812 years old and still argues with the cook about soup. "In 800 years," he says, "you learn which battles matter."`,
  `The 5 elements turn like a wheel: wood feeds fire, fire makes earth, earth bears metal, metal carries water, and water feeds wood again.`,
  `Isle 4 drifts 60 paces higher each spring. In year 90 it brushed the moon; the moon, it is said, did not seem to mind.`,
  `A Nascent Soul cultivator can split their spirit into 2, sometimes 3. The record is 9, held by a sage who forgot which one was real.`,
  `Rule 14 of the Isle Archive: return every scroll within 30 days. Rule 15: if the scroll returns itself, do not ask how.`,
  `The waterfall on Isle 6 falls for 1,000 feet and lands in the sky below. Travelers who follow it say the trip takes 2 days, or 1 blink.`,
  `There are 24 steps between the gate and the inner hall. The disciple counted them every morning for 3 years, and never once got 25.`,
  `In 1 breath, a mortal blinks. In 1 breath, a Nascent Soul crosses 10 valleys. In 1 breath, a sage decides not to bother.`,
  `The bell tower holds 6 bells. Bell 1 wakes the disciples; bell 6 wakes the dragon. Nobody has rung bell 6 in 400 years. Please don't.`,
  `Payment for 1 spirit pill: 20 jade coins, 3 herbs from the north slope, and a promise to tell no one where you bought it.`,
  `Year 47: the eastern isle drifted west. Year 48: it drifted back. Year 49: the eastern isle filed a complaint with the wind.`,
  `The archive holds 10,000 manuals. 9,000 are about qi, 900 about swords, 99 about cooking and 1 about how to find the other 9,999.`,
  `Count to 100 without a single thought between the numbers. Most disciples fail at 7. The best ones fail at 99 and laugh about it.`,
  `On the 15th night of the 8th month, all 7 isles align, and a bridge of light connects them for exactly 3 minutes. Don't be late.`,
  `She trained for 6 hours, rested for 2, and trained for 6 more. On day 40 the stone finally cracked. On day 41 she bought a softer stone.`,
  `The old map shows 5 roads to the summit. 4 of them end at cliffs. The 5th ends at a tea house, which is, frankly, the wiser choice.`,
  `Every soul weighs 21 grains of starlight, the sages say. Every sage weighs 21 grains plus lunch, the cook says.`,
]

const R5 = [
  `The talisman read: [seal] + [breath] = {gate}. Draw it in 1 stroke; if you lift the brush, the gate opens somewhere else entirely.`,
  `Formula of the black sun: (heart * stillness) / fear = clarity. The scholars argue about the units; the summit does not.`,
  `#7 on the list of forbidden arts: "Copying another's dao." #8: "Copying #7 and calling it your own." #9 is blank. Nobody knows why.`,
  `At the summit, the mirror lake showed 2 peaks: the one above and the one below. "Which is real?" asked the disciple. "Yes," said the lake.`,
  `Array notes: place stones at <north> and <south>, link them with a ~thread~ of qi, and never, ever step on the `+"`"+`center`+"`"+` mark.`,
  `Cost of the final tribulation: 100% of your fear, 50% of your pride, and @least one good pair of shoes. Lightning is hard on shoes.`,
  `The gate inscription: "Those who enter = those who leave? Not always." Below it, in fresh ink: "Back in 5 min - the Gatekeeper."`,
  `Black sun rising; gold fire falling. Between them, a figure sits & breathes, & breathes, & breathes. The sky waits | the sky listens.`,
  `Seal script, line 1: {heaven}. Line 2: {earth}. Line 3: {you}. Line 4 is left empty on purpose; it is the space where you choose.`,
  `The summit scroll ends with a single symbol: ^. Some read it as "rise." Others as "a very small mountain." Both are correct.`,
  `Rule $1 of the Merchant Guild: everything has a price. Rule $2: except the summit. Rule $3: but the tea at the summit is $9.`,
  `Lightning wrote in the sky: (strike 1) (strike 2) (strike 3)... and then, quieter: (you may pass). The clouds parted like a curtain.`,
  `Ascension checklist: [x] steady hands [x] calm breath [x] clear mind [ ] remember where you left your sword.`,
  `"What is beyond the summit?" The sage drew a circle in the sand: o. Then another inside it, and another, until the sand ran out.`,
  `Fire_heart, water_mind, stone_spine: the 3 pillars of the immortal body. Lose 1 and you wobble; lose 2 and you are merely mortal again.`,
  `The black sun is not dark; it is so bright that the eye gives up. Look away, and you will see it everywhere: in the lake, in your palm.`,
  `Final exam, question 1: type every key without fear. Question 2: type it again, faster. Question 3: there is no question 3. Rest now.`,
  `Gold sparks rose from the lake {like stars going home} and the disciple stood, 1 step from the edge, ready to step + fall + fly.`,
  `"You have mastered every key," said the voice in the thunder. "Now master the space between them." The disciple smiled: space.`,
  `On the last door: <enter>. Behind it, a quiet room, a cup of tea, and a note: "Well done. The next mountain starts tomorrow at 6."`,
]

export const LORE: Passage[] = [
  ...R3.map((text) => ({ realm: 3, text })),
  ...R4.map((text) => ({ realm: 4, text })),
  ...R5.map((text) => ({ realm: 5, text })),
]
