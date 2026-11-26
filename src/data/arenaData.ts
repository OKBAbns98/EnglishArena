export type SkillKey = 'L' | 'R' | 'W' | 'S';
export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type LevelSkillCat = 'G' | 'V' | 'R';

export interface ReadingQuestion {
  q: string;
  options: string[];
  answerIndex: number;
}

export interface ReadingPassage {
  id: string;
  title: string;
  category: string;
  readTime: string;
  passage: string;
  questions: ReadingQuestion[];
}

export interface ListeningTrack {
  id: string;
  title: string;
  context: string;
  script: string;
  questions: ReadingQuestion[];
}

export interface Task1ChartItem {
  id: string;
  title: string;
  prompt: string;
  unit: string;
  seriesLabels: [string, string];
  categories: string[];
  values2010: number[];
  values2020: number[];
  summaryNote: string;
}

export interface Task2PromptItem {
  id: string;
  topic: string;
  prompt: string;
  band8Outline: {
    thesis: string;
    body1: string;
    body2: string;
    conclusion: string;
  };
}

export interface SpeakingCueCard {
  id: string;
  topic: string;
  prompt: string;
  bullets: string[];
}

export interface VocabCard {
  word: string;
  pos: string;
  phonetic: string;
  meaning: string;
  example: string;
}

export interface GrammarQuestion {
  q: string;
  correct: string;
  wrong: [string, string];
  explanation: string;
}

export interface GrammarLesson {
  id: string;
  title: string;
  summary: string;
  questions: GrammarQuestion[];
}

export interface LevelTestItem {
  id: number;
  level: CefrLevel;
  cat: LevelSkillCat;
  q: string;
  correct: string;
  wrong: [string, string];
}

export const SKILL_NAMES: Record<SkillKey, string> = {
  L: 'Listening',
  R: 'Reading',
  W: 'Writing',
  S: 'Speaking',
};

export const TFNG_OPTIONS = ['True', 'False', 'Not given'];

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: 'rooftop-farming',
    title: 'Urban rooftop farming',
    category: 'Urban Ecology',
    readTime: '3 min practice',
    passage:
      'Rooftop farming has moved from curiosity to serious urban policy. In several large cities, empty roofs are now planted with vegetables, herbs and even small orchards. Supporters argue that green roofs lower building temperatures in summer, reduce storm-water runoff and bring fresh produce closer to consumers. Critics note that the soil needed is heavy, so many older buildings cannot support it without costly reinforcement. Yields are also modest: most rooftop farms supply only a small share of a city’s vegetables. Even so, researchers say the greatest benefit may be educational, since residents who grow food tend to waste less of it.',
    questions: [
      {
        q: 'Rooftop farms now supply most of the vegetables a city needs.',
        options: TFNG_OPTIONS,
        answerIndex: 1,
      },
      {
        q: 'Older buildings often need reinforcement before they can carry rooftop soil.',
        options: TFNG_OPTIONS,
        answerIndex: 0,
      },
      {
        q: 'Rooftop produce costs less than supermarket produce.',
        options: TFNG_OPTIONS,
        answerIndex: 2,
      },
      {
        q: 'According to researchers, the greatest benefit of rooftop farming may be…',
        options: ['cooler buildings.', 'educational value.', 'larger harvests.'],
        answerIndex: 1,
      },
    ],
  },
  {
    id: 'handwriting-decline',
    title: 'The decline of handwriting',
    category: 'Education',
    readTime: '3 min practice',
    passage:
      'Handwriting is disappearing from many classrooms as schools provide tablets and keyboards. Educators who welcome the change point out that typing is faster, and that pupils with untidy writing can finally express their ideas clearly. However, several studies suggest that writing by hand helps people remember what they learn, because the slower pace forces them to summarise rather than copy. A few schools have responded by reserving some lessons for pen and paper, while still teaching keyboard skills from an early age. Most researchers agree that neither method is entirely superior; the real question is which one suits a particular task.',
    questions: [
      {
        q: 'Typing is faster than handwriting.',
        options: TFNG_OPTIONS,
        answerIndex: 0,
      },
      {
        q: 'All schools now ban tablets in lessons.',
        options: TFNG_OPTIONS,
        answerIndex: 1,
      },
      {
        q: 'Pupils who type achieve higher exam results.',
        options: TFNG_OPTIONS,
        answerIndex: 2,
      },
      {
        q: 'Most researchers conclude that…',
        options: [
          'handwriting is clearly better.',
          'each method suits different tasks.',
          'typing should replace handwriting.',
        ],
        answerIndex: 1,
      },
    ],
  },
  {
    id: 'urban-quiet',
    title: 'Designing quieter cities',
    category: 'Architecture',
    readTime: '3 min practice',
    passage:
      'While air quality has long been measured in major cities, persistent noise has only recently been treated as a public health issue. Traffic, rail lines and ventilation units create a constant background hum that disrupts sleep and raises stress levels. Some municipalities now install porous asphalt on busy roads, which absorbs tyre noise at the source, while urban planners are experimenting with recessed courtyards that shield residents from street sound. Although double-glazed windows remain effective indoors, acoustic engineers emphasise that quiet public spaces are equally vital so citizens can recover from daily sensory fatigue without leaving the city.',
    questions: [
      {
        q: 'Urban noise has always received the same regulatory attention as air quality.',
        options: TFNG_OPTIONS,
        answerIndex: 1,
      },
      {
        q: 'Porous asphalt is used to reduce noise generated by vehicle tyres.',
        options: TFNG_OPTIONS,
        answerIndex: 0,
      },
      {
        q: 'Recessed courtyards are more expensive to build than double-glazed windows.',
        options: TFNG_OPTIONS,
        answerIndex: 2,
      },
      {
        q: 'Acoustic engineers believe quiet public spaces are important because…',
        options: [
          'they help residents recover from daily sensory fatigue.',
          'they eliminate the need for indoor window insulation.',
          'they increase property values near railway lines.',
        ],
        answerIndex: 0,
      },
    ],
  },
];

export const LISTENING_TRACKS: ListeningTrack[] = [
  {
    id: 'community-centre',
    title: 'Community centre courses',
    context: 'Part 1 · Everyday monologue · 4 questions',
    script:
      'Welcome to the Riverside Community Centre. This term we offer three evening courses. Photography classes run on Tuesdays at seven, and cost forty-five pounds for six weeks. Spanish for beginners is on Wednesdays at half past six, and costs sixty pounds. The pottery workshop meets on Thursdays and is free for members. To enrol, visit the front desk before the fifteenth of September.',
    questions: [
      {
        q: 'On which day does the photography class meet?',
        options: ['Tuesday', 'Wednesday', 'Thursday'],
        answerIndex: 0,
      },
      {
        q: 'How much does Spanish for beginners cost?',
        options: ['£45', '£60', 'Free'],
        answerIndex: 1,
      },
      {
        q: 'Which course is free for members?',
        options: ['Photography', 'Spanish', 'Pottery'],
        answerIndex: 2,
      },
      {
        q: 'Enrolment closes before…',
        options: ['5 September', '15 September', '25 September'],
        answerIndex: 1,
      },
    ],
  },
  {
    id: 'library-orientation',
    title: 'University library orientation',
    context: 'Part 2 · Campus briefing · 4 questions',
    script:
      'Good morning everyone and welcome to the Main Science Library. On the ground floor you will find the self-checkout machines and the IT help desk, which stays open until eight o’clock on weekdays. Quiet individual study rooms are located on the third floor, and you can reserve a desk up to forty-eight hours in advance using your student card. Please note that food is only permitted in the basement cafe, although covered water bottles are welcome everywhere.',
    questions: [
      {
        q: 'Until what time is the IT help desk open on weekdays?',
        options: ['6:00 pm', '8:00 pm', '10:00 pm'],
        answerIndex: 1,
      },
      {
        q: 'Where are the quiet individual study rooms located?',
        options: ['Ground floor', 'Basement', 'Third floor'],
        answerIndex: 2,
      },
      {
        q: 'How far in advance can students reserve a study desk?',
        options: ['24 hours', '48 hours', '72 hours'],
        answerIndex: 1,
      },
      {
        q: 'What is permitted in all areas of the library?',
        options: ['Covered water bottles', 'Hot coffee cups', 'Packed lunches'],
        answerIndex: 0,
      },
    ],
  },
];

export const TASK1_CHARTS: Task1ChartItem[] = [
  {
    id: 'internet-access',
    title: 'Household internet access by region (2010 vs. 2020)',
    prompt:
      'The chart shows the percentage of households with internet access in three regions in 2010 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    unit: '%',
    seriesLabels: ['2010', '2020'],
    categories: ['Region A', 'Region B', 'Region C'],
    values2010: [40, 25, 60],
    values2020: [85, 70, 92],
    summaryNote: 'Region A: 40% -> 85%, Region B: 25% -> 70%, Region C: 60% -> 92%',
  },
  {
    id: 'commute-modes',
    title: 'City commuter cycling vs. public transit share (2012 vs. 2022)',
    prompt:
      'The chart compares the percentage of commuters using active or public transport across three districts in 2012 and 2022. Summarise the main features and make comparisons where relevant.',
    unit: '%',
    seriesLabels: ['2012', '2022'],
    categories: ['Northside', 'Central', 'Harbour'],
    values2010: [32, 54, 28],
    values2020: [58, 76, 61],
    summaryNote: 'Northside: 32% -> 58%, Central: 54% -> 76%, Harbour: 28% -> 61%',
  },
];

export const TASK2_PROMPTS: Task2PromptItem[] = [
  {
    id: 'free-university',
    topic: 'Education & Society',
    prompt:
      'Some people believe university education should be free for everyone. Others think students should pay for it. Discuss both views and give your own opinion.',
    band8Outline: {
      thesis:
        'While tuition-free higher education widens social mobility, charging modest, income-contingent fees keeps universities sustainable without unfairly burdening non-graduates.',
      body1:
        'Supporters of free tuition argue that talent should not depend on family wealth, and a skilled workforce generates higher long-term tax revenue.',
      body2:
        'Proponents of student fees note that graduates generally earn more over their careers and that zero-fee models can strain public budgets or force caps on places.',
      conclusion:
        'A progressive loan system paired with targeted scholarships balances equal access with fiscal fairness.',
    },
  },
  {
    id: 'longer-hours',
    topic: 'Work & Lifestyle',
    prompt:
      'In many countries, people are working longer hours than before. What are the causes, and what effects does this have on individuals and families?',
    band8Outline: {
      thesis:
        'Rising living costs and always-on digital communication drive longer workweeks, leading to chronic fatigue and strained family relationships.',
      body1:
        'Causes include competitive job markets, stagnant real wages in major cities, and remote messaging tools that blur work-home boundaries.',
      body2:
        'Effects encompass burnout, reduced sleep quality, and less shared time for parenting or community life.',
      conclusion:
        'Clear right-to-disconnect policies and realistic workloads are essential to protect wellbeing and long-term productivity.',
    },
  },
  {
    id: 'public-transport',
    topic: 'Infrastructure',
    prompt:
      'Some people say that governments should spend money on public transport rather than building new roads. To what extent do you agree or disagree?',
    band8Outline: {
      thesis:
        'Prioritising rail and bus networks is a far more durable solution to urban congestion and emissions than expanding highways, though targeted road maintenance remains necessary.',
      body1:
        'Expanding roads often triggers induced demand, quickly refilling extra lanes while worsening air quality.',
      body2:
        'High-frequency public transit moves vastly more commuters per square metre and lowers household transport costs.',
      conclusion:
        'Capital budgets should favour metro and bus corridors while limiting road spending to safety and rural connectivity.',
    },
  },
  {
    id: 'digital-communication',
    topic: 'Technology',
    prompt:
      'Young people today rely heavily on technology to communicate. Is this a positive or a negative development?',
    band8Outline: {
      thesis:
        'Although instant messaging keeps young people connected across distances, over-reliance on screens can weaken face-to-face empathy and sustained attention.',
      body1:
        'Positives include maintaining international friendships, collaborative study groups, and accessible peer support.',
      body2:
        'Drawbacks involve misread tone, social comparison, and discomfort during unscripted in-person conversations.',
      conclusion:
        'On balance, digital communication is beneficial when paired with regular offline social interaction.',
    },
  },
];

export const SPEAKING_CUE_CARDS: SpeakingCueCard[] = [
  {
    id: 'quiet-place',
    topic: 'Describe a quiet place you like to visit',
    prompt: 'Describe a quiet place you like to visit.',
    bullets: [
      'where this place is',
      'how often you go there',
      'what you usually do there',
      'and explain why you find it relaxing',
    ],
  },
  {
    id: 'helpful-skill',
    topic: 'Describe a practical skill you learned recently',
    prompt: 'Describe a practical skill you learned recently.',
    bullets: [
      'what the skill is',
      'how you learned it',
      'what challenges you faced',
      'and explain why this skill is useful to you',
    ],
  },
  {
    id: 'memorable-journey',
    topic: 'Describe a memorable journey you made',
    prompt: 'Describe a memorable journey you made.',
    bullets: [
      'where you travelled to',
      'who you went with',
      'what happened during the trip',
      'and explain why you still remember it clearly',
    ],
  },
  {
    id: 'book-recommendation',
    topic: 'Describe a book or article that changed your perspective',
    prompt: 'Describe a book or article that changed your perspective.',
    bullets: [
      'what it was about',
      'when you read it',
      'what key idea stood out to you',
      'and explain how it influenced your thinking',
    ],
  },
];

export const VOCAB_CARDS: VocabCard[] = [
  {
    word: 'mitigate',
    pos: 'verb',
    phonetic: '/ˈmɪt.ɪ.ɡeɪt/',
    meaning: 'reduce how serious, harmful, or painful something is',
    example: 'Planting street trees can mitigate the effects of summer urban heat.',
  },
  {
    word: 'ubiquitous',
    pos: 'adjective',
    phonetic: '/juːˈbɪk.wɪ.təs/',
    meaning: 'seeming to be everywhere at the same time',
    example: 'Contactless payment terminals have become ubiquitous in city cafés.',
  },
  {
    word: 'scrutinise',
    pos: 'verb',
    phonetic: '/ˈskruː.tɪ.naɪz/',
    meaning: 'examine something very carefully to discover hidden details or errors',
    example: 'Researchers scrutinise survey data before submitting a paper.',
  },
  {
    word: 'plausible',
    pos: 'adjective',
    phonetic: '/ˈplɔː.zə.bəl/',
    meaning: 'seeming reasonable, likely, or believable',
    example: 'Rising housing costs offer a plausible explanation for delayed homeownership.',
  },
  {
    word: 'inevitable',
    pos: 'adjective',
    phonetic: '/ɪnˈev.ɪ.tə.bəl/',
    meaning: 'certain to happen and impossible to avoid',
    example: 'Some friction is inevitable when an organisation upgrades its workflows.',
  },
  {
    word: 'advocate',
    pos: 'verb',
    phonetic: '/ˈæd.və.keɪt/',
    meaning: 'publicly support or recommend a particular policy or course of action',
    example: 'Many urban planners advocate protected cycling lanes on arterial roads.',
  },
  {
    word: 'substantial',
    pos: 'adjective',
    phonetic: '/səbˈstæn.ʃəl/',
    meaning: 'large in amount, value, or importance',
    example: 'There has been a substantial shift toward hybrid work since 2020.',
  },
  {
    word: 'fluctuate',
    pos: 'verb',
    phonetic: '/ˈflʌk.tʃu.eɪt/',
    meaning: 'rise and fall irregularly in number, level, or amount',
    example: 'Seasonal energy demand tends to fluctuate sharply between January and July.',
  },
  {
    word: 'detrimental',
    pos: 'adjective',
    phonetic: '/ˌdet.rɪˈmen.təl/',
    meaning: 'tending to cause harm or damage',
    example: 'Chronic sleep deprivation is detrimental to memory consolidation.',
  },
  {
    word: 'coherent',
    pos: 'adjective',
    phonetic: '/kəʊˈhɪə.rənt/',
    meaning: 'logical, well organised, and easy to follow as a whole',
    example: 'A coherent Task 2 essay links each paragraph directly back to the thesis.',
  },
];

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  {
    id: 'present-perfect-past',
    title: 'Present perfect vs. past simple',
    summary:
      'Use the past simple for finished actions at a definite time (“I visited Rome in 2019”). Use the present perfect for life experiences or results that matter now (“I have visited Rome twice”). Time markers like yesterday, ago, and last year take the past simple; ever, never, since, and for usually take the present perfect.',
    questions: [
      {
        q: 'I ___ my keys yesterday.',
        correct: 'lost',
        wrong: ['have lost', 'have been losing'],
        explanation: 'Yesterday points to a finished time in the past.',
      },
      {
        q: 'She ___ in Leeds since 2020.',
        correct: 'has lived',
        wrong: ['lived', 'is living'],
        explanation: 'Since plus a starting point requires the present perfect.',
      },
      {
        q: '___ you ever taken the IELTS test?',
        correct: 'Have',
        wrong: ['Did', 'Do'],
        explanation: 'Ever asks about life experience up to the present.',
      },
      {
        q: 'We ___ to the museum two weeks ago.',
        correct: 'went',
        wrong: ['have gone', 'have been going'],
        explanation: 'Ago signals a completed past event.',
      },
    ],
  },
  {
    id: 'conditionals',
    title: 'Conditionals',
    summary:
      'Zero conditional: if + present, present (general facts). First: if + present, will (real future). Second: if + past, would (unreal or unlikely present). Third: if + past perfect, would have (unreal past).',
    questions: [
      {
        q: 'If it rains tomorrow, we ___ at home.',
        correct: 'will stay',
        wrong: ['would stay', 'stayed'],
        explanation: 'A real future possibility uses will in the main clause.',
      },
      {
        q: 'If I ___ more time, I would study every evening.',
        correct: 'had',
        wrong: ['have', 'will have'],
        explanation: 'The second conditional uses a past form after if.',
      },
      {
        q: 'If she had left earlier, she ___ the train.',
        correct: 'would have caught',
        wrong: ['would catch', 'will catch'],
        explanation: 'The third conditional pairs past perfect with would have + past participle.',
      },
      {
        q: 'Water boils if you ___ it to 100 degrees.',
        correct: 'heat',
        wrong: ['heated', 'would heat'],
        explanation: 'A scientific fact uses present simple in both clauses.',
      },
    ],
  },
  {
    id: 'relative-clauses',
    title: 'Relative clauses',
    summary:
      'Use who for people, which for things, and that for either in defining clauses. Use whose for possession. Non-defining clauses add extra information between commas and cannot use that.',
    questions: [
      {
        q: 'The woman ___ lives next door is a doctor.',
        correct: 'who',
        wrong: ['which', 'whose'],
        explanation: 'Who refers to a person as the subject of the clause.',
      },
      {
        q: 'This is the book ___ I told you about.',
        correct: 'which',
        wrong: ['who', 'whose'],
        explanation: 'Which refers to a thing.',
      },
      {
        q: 'My brother, ___ lives in Canada, is visiting us.',
        correct: 'who',
        wrong: ['that', 'whose'],
        explanation: 'Non-defining clauses separated by commas cannot use that.',
      },
      {
        q: 'She is the student ___ essay won the prize.',
        correct: 'whose',
        wrong: ['who', 'which'],
        explanation: 'Whose indicates possession.',
      },
    ],
  },
  {
    id: 'articles',
    title: 'Articles (a, an, the)',
    summary:
      'Use a or an with singular countable nouns introduced for the first time. Use the for specific known nouns, unique things, and superlatives. Use no article for general plural and uncountable nouns.',
    questions: [
      {
        q: 'I bought a jacket and a scarf. ___ jacket was expensive.',
        correct: 'The',
        wrong: ['A', 'No article'],
        explanation: 'The jacket has already been mentioned, so it is specific.',
      },
      {
        q: '___ sun rises in the east.',
        correct: 'The',
        wrong: ['A', 'No article'],
        explanation: 'Unique nouns in our sky take the.',
      },
      {
        q: 'She is ___ best student in the class.',
        correct: 'the',
        wrong: ['a', 'no article'],
        explanation: 'Superlatives take the definite article the.',
      },
      {
        q: '___ honesty is important in any job.',
        correct: 'No article',
        wrong: ['The', 'An'],
        explanation: 'Abstract uncountable nouns used in general take no article.',
      },
    ],
  },
];

export const LEVEL_TEST_QUESTIONS: LevelTestItem[] = [
  { id: 1, level: 'A1', cat: 'G', q: 'My sister ___ a teacher.', correct: 'is', wrong: ['are', 'am'] },
  { id: 2, level: 'A1', cat: 'G', q: 'I ___ coffee every day.', correct: 'drink', wrong: ['drinks', 'drinking'] },
  { id: 3, level: 'A1', cat: 'V', q: 'A place where you can borrow books is a ___.', correct: 'library', wrong: ['bakery', 'station'] },
  { id: 4, level: 'A1', cat: 'G', q: 'There ___ two chairs in the room.', correct: 'are', wrong: ['is', 'be'] },
  {
    id: 5,
    level: 'A1',
    cat: 'R',
    q: '“Tom gets up at seven. He has breakfast at half past seven and goes to school by bus.” How does Tom go to school?',
    correct: 'By bus',
    wrong: ['On foot', 'By car'],
  },
  { id: 6, level: 'A2', cat: 'G', q: 'She ___ to the cinema yesterday.', correct: 'went', wrong: ['goes', 'has gone'] },
  { id: 7, level: 'A2', cat: 'G', q: 'I’m visiting my grandparents ___ Sunday.', correct: 'on', wrong: ['in', 'at'] },
  { id: 8, level: 'A2', cat: 'V', q: 'If something is very big, you can say it is ___.', correct: 'huge', wrong: ['tiny', 'narrow'] },
  { id: 9, level: 'A2', cat: 'G', q: 'This is the ___ book I have ever read.', correct: 'best', wrong: ['better', 'most good'] },
  {
    id: 10,
    level: 'A2',
    cat: 'R',
    q: '“Anna wants a jacket that costs $80, but she has only $50. She will ask her mother for help.” Why will Anna ask her mother for help?',
    correct: 'She doesn’t have enough money.',
    wrong: ['She dislikes the jacket.', 'She wants a cheaper jacket.'],
  },
  { id: 11, level: 'B1', cat: 'G', q: 'I have lived here ___ 2019.', correct: 'since', wrong: ['for', 'from'] },
  { id: 12, level: 'B1', cat: 'G', q: 'I’ve been waiting here ___ two hours.', correct: 'for', wrong: ['since', 'during'] },
  { id: 13, level: 'B1', cat: 'V', q: 'Please ___ me know if you can come to the party.', correct: 'let', wrong: ['make', 'tell'] },
  { id: 14, level: 'B1', cat: 'G', q: 'The new bridge ___ last year.', correct: 'was built', wrong: ['built', 'has built'] },
  {
    id: 15,
    level: 'B1',
    cat: 'R',
    q: '“Some people find it hard to switch off after working from home. As a result, they often work longer hours.” What problem is mentioned?',
    correct: 'People may work too many hours.',
    wrong: ['Home offices are expensive.', 'Employees dislike technology.'],
  },
  { id: 16, level: 'B2', cat: 'G', q: 'I wish I ___ more time to prepare for the exam.', correct: 'had', wrong: ['have', 'would have'] },
  { id: 17, level: 'B2', cat: 'G', q: 'Hardly ___ the room when the phone rang.', correct: 'had she entered', wrong: ['she had entered', 'did she enter'] },
  { id: 18, level: 'B2', cat: 'V', q: 'The government plans to ___ new rules to reduce pollution.', correct: 'introduce', wrong: ['produce', 'deduct'] },
  { id: 19, level: 'B2', cat: 'G', q: 'By the time we arrived, the film ___.', correct: 'had started', wrong: ['has started', 'was starting'] },
  {
    id: 20,
    level: 'B2',
    cat: 'R',
    q: '“Although the study found a link between sleep and exam results, the authors warned that this does not prove one causes the other.” What did the authors warn?',
    correct: 'The link may not show cause and effect.',
    wrong: ['Sleep has no effect on exams.', 'The study was too short to find a link.'],
  },
  { id: 21, level: 'C1', cat: 'G', q: 'Had it not been for the delay, we ___ on time.', correct: 'would have arrived', wrong: ['would arrive', 'will have arrived'] },
  { id: 22, level: 'C1', cat: 'G', q: 'She is reported ___ the company last year.', correct: 'to have left', wrong: ['to leave', 'leaving'] },
  { id: 23, level: 'C1', cat: 'V', q: 'His argument was so ___ that nobody could challenge it.', correct: 'compelling', wrong: ['compulsory', 'compassionate'] },
  { id: 24, level: 'C1', cat: 'G', q: 'Not only ___ the deadline, but she also exceeded the targets.', correct: 'did she meet', wrong: ['she met', 'met she'] },
  {
    id: 25,
    level: 'C1',
    cat: 'R',
    q: '“Critics contend that the policy, while well intentioned, overlooks the unintended consequences for small businesses.” What do the critics suggest?',
    correct: 'The policy may harm small businesses.',
    wrong: ['The policy was introduced with bad intentions.', 'Small businesses strongly support the policy.'],
  },
];

export const IELTS_FORMAT_ROWS = [
  {
    skill: 'Listening',
    time: 'About 30 minutes',
    detail: 'Answer 40 questions across 4 recordings (Academic & General Training share this paper).',
  },
  {
    skill: 'Reading',
    time: '60 minutes',
    detail: 'Answer 40 questions across 3 passages (text style differs between Academic & General Training).',
  },
  {
    skill: 'Writing',
    time: '60 minutes',
    detail: 'Task 1 (150+ words: data report or letter) and Task 2 (250+ words: structured essay).',
  },
  {
    skill: 'Speaking',
    time: '11 to 14 minutes',
    detail: 'Part 1 interview, Part 2 cue-card monologue (1 min prep, 2 min talk), Part 3 discussion.',
  },
];
