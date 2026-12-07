import { ChildLevel, SkillArea } from "./types";

export interface ActivityCard {
  id: string;
  level: ChildLevel;
  ageRange: string;
  title: string;
  subtitle: string;
  skillTag: SkillArea;
  durationMinutes: number;
  materials: string[];
  steps: string[];
  coachingPromptSw: string;
  coachingPromptEn: string;
  masteryCue: string;
}

export const LEVEL_METADATA: Record<
  ChildLevel,
  { label: string; ageRange: string; focus: string }
> = {
  Seed: {
    label: "Seed",
    ageRange: "2–3 yrs",
    focus: "Sensory naming, market greetings, and gentle 1-to-3 sorting",
  },
  Sprout: {
    label: "Sprout",
    ageRange: "3–4 yrs",
    focus: "Bottle-cap counting (1–5), fruit initial sounds, and short stories",
  },
  Bloom: {
    label: "Bloom",
    ageRange: "4–5 yrs",
    focus: "1–10 market math, chalk letter tracing, and full-sentence storytelling",
  },
};

export const OFFLINE_ACTIVITY_CARDS: ActivityCard[] = [
  // SEED (2–3 yrs)
  {
    id: "seed-greetings",
    level: "Seed",
    ageRange: "2–3 yrs",
    title: "Pretend Market Greetings (Karibu Sokoni)",
    subtitle: "Warm call-and-response greeting circle with real market produce",
    skillTag: "Oral Language",
    durationMinutes: 15,
    materials: [
      "1 woven market basket (kiondo)",
      "3 real market fruits (mango, banana, orange)",
      "EVA floor mat arranged in a circle",
    ],
    steps: [
      "Sit on the floor mat at eye level and hold up one fruit at a time.",
      "Greet each child warmly: 'Habari Baraka! Unataka ndizi au embe?'",
      "Encourage each child to point, hand the fruit back, and echo 'Asante!'",
    ],
    coachingPromptSw:
      "Mwalimu, keti chini kwenye mkeka na watoto wa Seed. Shika kikapu cha matunda halisi—ndizi, embe na chungwa. Msalimie kila mtoto kwa jina lake: 'Habari Baraka, unataka ndizi?' Mwache ashike tunda, aseme jina lake, na ajibu 'Asante'. Wapongeze kwa makofi laini.",
    coachingPromptEn:
      "Caregiver, sit at eye level on the EVA mat with the Seed group. Hold up real fruits—banana, mango, and orange—from the kiondo basket. Greet each child by name: 'Habari Baraka, would you like a banana?' Let them hold the fruit, name it aloud, and practice saying 'Asante'.",
    masteryCue: "Child names at least 2 fruits aloud and responds to greeting with eye contact.",
  },
  {
    id: "seed-cap-sort",
    level: "Seed",
    ageRange: "2–3 yrs",
    title: "Bottle Cap Color & Size Match",
    subtitle: "Hands-on 1-to-3 grouping with clean market bottle caps",
    skillTag: "Counting",
    durationMinutes: 15,
    materials: [
      "10 clean soda bottle caps (2 distinct colors)",
      "2 shallow plastic bowls",
      "1 cloth sorting mat",
    ],
    steps: [
      "Place 6 caps in the center and put 1 green cap in Bowl A, 1 red cap in Bowl B.",
      "Ask each child to drop matching caps in and count aloud together: 'Moja, mbili, tatu!'",
      "Keep tablets out of reach—children handle only the real caps and bowls.",
    ],
    coachingPromptSw:
      "Weka vifuniko kumi safi vya chupa katikati ya mkeka na bakuli mbili. Onyesha mtoto jinsi ya kutenganisha rangi mbili, kisha hesabu pamoja kwa sauti ndogo: moja, mbili, tatu. Hakikisha kila mtoto anagusa vifuniko kwa mikono yake.",
    coachingPromptEn:
      "Place 10 clean bottle caps in the center of the mat with two shallow bowls. Model sorting two colors, then count aloud together slowly: one, two, three. Keep hands busy with real caps—zero screens for children.",
    masteryCue: "Child sorts caps into matching bowls and counts 1 to 3 with caregiver.",
  },
  {
    id: "seed-fruit-claps",
    level: "Seed",
    ageRange: "2–3 yrs",
    title: "Clap the Fruit Sound",
    subtitle: "Rhythmic syllable clapping with familiar Kenyan market words",
    skillTag: "Letter Sounds",
    durationMinutes: 15,
    materials: [
      "1 real banana (ndizi) & 1 tomato (nyanya)",
      "2 wooden rhythm blocks (or hand claps)",
    ],
    steps: [
      "Hold up the banana and clap twice slowly: 'Ndi-zi! Ndi-zi!'",
      "Switch to tomato: 'Nya-nya!' letting children clap on their knees.",
      "Emphasize the starting sound softly ('Nnn... ndizi') without rushing.",
    ],
    coachingPromptSw:
      "Shika ndizi na nyanya halisi. Piga makofi mawili taratibu ukisema 'Ndi-zi!' kisha 'Nya-nya!'. Waombe watoto wapige makofi magotini mwao wakirudia sauti ya mwanzo: Nnn... ndizi.",
    coachingPromptEn:
      "Hold up a real banana and tomato. Clap two slow beats saying 'Ndi-zi!' then 'Nya-nya!'. Invite children to tap their knees while echoing the opening sound: 'Nnn... ndizi.'",
    masteryCue: "Child imitates rhythm claps and echoes the starting sound of 2 words.",
  },

  // SPROUT (3–4 yrs) — Hero Demo Cohort (Amina)
  {
    id: "sprout-soko-count",
    level: "Sprout",
    ageRange: "3–4 yrs",
    title: "Soko Count with Bottle Caps",
    subtitle: "Concrete 1-to-5 market numeracy using bottle caps and real tomatoes",
    skillTag: "Counting",
    durationMinutes: 15,
    materials: [
      "10 clean bottle caps per small pair",
      "3 real tomatoes (nyanya) or wooden counting board",
      "1 piece of dustless chalk to draw a market stall circle",
    ],
    steps: [
      "Draw a small chalk stall on the mat and place 3 tomatoes inside.",
      "Ask children to place 1 bottle cap beside each tomato—counting aloud 'Moja, mbili, tatu!'",
      "Add 1 or 2 more caps up to 5; ask 'Kuna vifuniko vingapi sasa?' and celebrate effort.",
    ],
    coachingPromptSw:
      "Mwalimu, chora duara dogo la kibanda kwa chaki na weka nyanya tatu halisi. Waombe watoto wa Sprout waweke kifuniko kimoja cha chupa kando ya kila nyanya wakihesabu kwa sauti: moja, mbili, tatu! Kisha ongeza mpaka tano. Waache waguse na kuhesabu wenyewe bila kutumia skrini.",
    coachingPromptEn:
      "Caregiver, draw a chalk stall circle and set 3 real tomatoes inside. Ask the Sprout children to line up one bottle cap beside each tomato, counting aloud: one, two, three! Build up to five caps and ask 'How many altogether?' Keep the tablet in your hand only.",
    masteryCue: "Child counts 1 to 5 bottle caps accurately with one-to-one finger touch.",
  },
  {
    id: "sprout-herufi-matunda",
    level: "Sprout",
    ageRange: "3–4 yrs",
    title: "Herufi za Matunda (Real Market Fruits)",
    subtitle: "Phonemic awareness matching initial Kiswahili sounds to real fruits",
    skillTag: "Letter Sounds",
    durationMinutes: 15,
    materials: [
      "3 market fruits: mango (embe), banana (ndizi), avocado (parachichi)",
      "1 slate chalkboard & dustless chalk",
      "Clean damp cloth for wiping fruit",
    ],
    steps: [
      "Place the 3 real fruits in a row on the mat and write big chalk letters M, N, P on the slate.",
      "Say the sound aloud: 'Ppp... parachichi!' and ask a child to place the avocado by P.",
      "Repeat with 'Mmm... maembe' and 'Nnn... ndizi', swapping turns around the circle.",
    ],
    coachingPromptSw:
      "Weka maembe, ndizi na parachichi halisi mbele ya watoto. Andika herufi kubwa M, N, na P kwenye ubao wa chaki. Tamka sauti: 'Ppp... parachichi!' na mwombe mtoto aweke parachichi kando ya herufi P. Rudia kwa M kama maembe na N kama ndizi.",
    coachingPromptEn:
      "Line up a real mango, banana, and avocado in front of the circle. Write large chalk letters M, N, and P on the slate. Sound out 'Ppp... parachichi!' and invite a child to place the avocado next to P. Repeat with M (maembe) and N (ndizi).",
    masteryCue: "Child matches 2 or more real fruits to their spoken starting letter sound.",
  },
  {
    id: "sprout-mama-stall",
    level: "Sprout",
    ageRange: "3–4 yrs",
    title: "Pretend Market Greetings & Story Basket",
    subtitle: "Expressive vocabulary describing what mothers sell at Wakulima",
    skillTag: "Oral Language",
    durationMinutes: 15,
    materials: [
      "1 woven market basket",
      "4 safe market items (tomato, onion, orange, wooden spoon)",
      "Cloth stall mat",
    ],
    steps: [
      "Pass the basket around; each child pulls 1 item without peeking.",
      "Prompt with an open question: 'Hii inaitwaje? Tunaipika vipi nyumbani?'",
      "Help shy children expand 1-word answers into a short sentence.",
    ],
    coachingPromptSw:
      "Pitisha kikapu chenye nyanya, kitunguu, na chungwa. Kila mtoto atoe kitu kimoja bila kuchungulia, kisha muulize: 'Hii ni nini, na mama anaipika vipi nyumbani?' Msaidie kujibu kwa sentensi fupi kamili.",
    coachingPromptEn:
      "Pass the mystery basket holding a tomato, onion, and orange. Each child draws one item and answers: 'What is this, and how do we cook or eat it at home?' Gently model a full short sentence.",
    masteryCue: "Child describes a familiar market item using a 3-to-5 word sentence.",
  },

  // BLOOM (4–5 yrs)
  {
    id: "bloom-market-change",
    level: "Bloom",
    ageRange: "4–5 yrs",
    title: "Soko Count: Stall Shillings (1–10)",
    subtitle: "Simple addition and sharing using bottle-cap coins and abacus",
    skillTag: "Counting",
    durationMinutes: 15,
    materials: [
      "20 clean bottle caps (pretend market coins)",
      "1 wooden bead abacus",
      "4 real market fruits or vegetables",
    ],
    steps: [
      "Assign 1 child as 'Mama Mboga' and 1 as the buyer with 10 bottle-cap coins.",
      "Buyer asks for 3 tomatoes (3 caps) and 2 mangoes (2 caps); count the total together on the abacus.",
      "Ask: 'Tulikuwa na vifuniko kumi, tukitoa tano vinabaki vingapi?'",
    ],
    coachingPromptSw:
      "Wape watoto wa Bloom vifuniko kumi vya chupa kama sarafu za sokoni na abakasi ya mbao. Mtoto mmoja awe muuzaji na mwingine mnunuzi. Nunua nyanya tatu na maembe mawili, kisha hesabu jumla pamoja na sarafu zilizobaki.",
    coachingPromptEn:
      "Give Bloom children 10 bottle caps as pretend shillings alongside the wooden abacus. Pair one child as trader and one as buyer. Buy 3 tomatoes and 2 mangoes, then count both the total spent and caps remaining.",
    masteryCue: "Child counts to 10 independently and solves a simple 2-part addition (e.g. 3 + 2).",
  },
  {
    id: "bloom-chalk-herufi",
    level: "Bloom",
    ageRange: "4–5 yrs",
    title: "Herufi za Matunda: Chalk Letter Tracing",
    subtitle: "Connecting spoken fruit sounds to tactile chalk letter formation",
    skillTag: "Letter Sounds",
    durationMinutes: 15,
    materials: [
      "3 real market fruits (nyanya, embe, parachichi)",
      "Individual slate chalkboards & dustless chalk",
      "Wooden Montessori letter tracing set",
    ],
    steps: [
      "Hold up a fruit and ask children to shout the opening sound together.",
      "Have children trace the matching wooden letter with two fingers first.",
      "Copy the letter onto their slate with chalk and say another word starting with that sound.",
    ],
    coachingPromptSw:
      "Onyesha nyanya, embe au parachichi. Waombe watoto wa Bloom watamke sauti ya kwanza pamoja, wapitishe vidole viwili juu ya herufi ya mbao, kisha waandike herufi hiyo kwenye ubao wao wa chaki.",
    coachingPromptEn:
      "Hold up a tomato, mango, or avocado. Have Bloom children pronounce the starting sound together, trace the wooden letter with two fingers first, then write it with chalk on their slate.",
    masteryCue: "Child identifies initial sound and traces/writes 3 letters legibly in chalk.",
  },
  {
    id: "bloom-story-circle",
    level: "Bloom",
    ageRange: "4–5 yrs",
    title: "Little Trader Storytelling Circle",
    subtitle: "Sequenced oral storytelling preparing for PP1 school readiness",
    skillTag: "Oral Language",
    durationMinutes: 15,
    materials: [
      "1 smooth wooden talking spoon",
      "3 market items as story prompts",
      "EVA floor circle",
    ],
    steps: [
      "Explain the circle rule: whoever holds the wooden spoon tells a 2-sentence market story.",
      "Start the story: 'Asubuhi nilienda Wakulima na mama kununua...'",
      "Pass the spoon so each child adds what happened next, building listening patience.",
    ],
    coachingPromptSw:
      "Tumia mwiko wa mbao kama alama ya kuzungumza. Anzisha hadithi fupi: 'Asubuhi nilienda soko la Wakulima na mama...' Kila mtoto anayeshika mwiko aongeze sentensi mbili kuhusu kilichofuata huku wengine wakisikiliza.",
    coachingPromptEn:
      "Use a smooth wooden spoon as the talking piece. Open a short story: 'This morning I walked to Wakulima Market with Mama...' Each child holding the spoon adds two sentences while peers listen respectfully.",
    masteryCue: "Child listens for their turn and contributes a clear 2-sentence story continuation.",
  },
];
