/**
 * Keys and tokens by the shape that whoever issues them gives them, and a password by the word before it or by its place in an address. Each covers the whole secret, for in a talk nothing of it may stay.
 * What stands in `keep` is no part of it. No shape may begin in the middle of a word, and none may look farther than a few words before it is sure: over a long text it would be tried from every letter again.
 */
const SHAPES: readonly RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY[A-Z ]*-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY[A-Z ]*-----|$)/, /\bPuTTY-User-Key-File-\d[\s\S]*?(?:Private-MAC:\s*\w+|$)/, /\bAGE-SECRET-KEY-1[A-Z\d]{20,}/,
  /\b(?:AKIA|ASIA)[A-Z\d]{16}\b/, /\bgh[pousr]_[A-Za-z\d]{30,}/, /\bgithub_pat_\w{30,}/, /\bgl(?:pat|rt|dt|ptt|cbt|agent|soat|oas|ft|imt)-[\w-]{16,}/, /\bsk-[\w-]{20,}/, /\b[sr]k_(?:live|test)_[A-Za-z\d]{16,}/, /\bwhsec_[\w+/=-]{16,}/,
  /\bxox[abeoprs]-[\w-]{10,}/, /\bxapp-[\w-]{10,}/, /(?<keep>\bhooks\.slack\.com\/(?:services|workflows)\/)[\w/-]{10,}/, /\bAIza[\w-]{35}/, /\bya29\.[\w.-]{20,}/, /\bGOCSPX-[\w-]{20,}/, /\bnpm_[A-Za-z\d]{36}\b/, /\bpypi-[\w-]{40,}/,
  /\bhf_[A-Za-z\d]{20,}/, /\btskey-[\w-]{10,}/, /\bATATT3[\w=.-]{20,}/, /\bATCTT3[\w=.-]{20,}/, /\bdckr_pat_[\w-]{20,}/, /\bhv[sbr]\.[\w-]{20,}/, /\bdo[opr]_v1_[\da-f]{32,}/, /\blin_api_[A-Za-z\d]{20,}/, /\bshp(?:at|ca|pa|ss)_[\da-f]{32}/,
  /\bSG\.[\w-]{16,}\.[\w-]{16,}/, /\b\d{6,12}:AA[\w-]{30,}/, /(?<![\w~.-])[\w~.-]{3}\dQ~[\w~.-]{30,}/, /(?<keep>\bAccountKey=)[\w+/=]{20,}/,
  /\beyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,}/, /(?<keep>\bbearer\s+)(?=\S{0,200}\d)[\w.~+/-]{20,}=*/i,
  /(?<keep>(?<![\w-])[\w-]*?(?:password|passwd|passphrase|secret|token|api[ _-]?key|access[_-]?key)["']?(?:\s*[:=]|\s+is\b)\s*)(?:"(?=[^"\n]{0,200}\d)(?=[^"\n]{0,200}[a-z])[^"\n]{8,}"|'(?=[^'\n]{0,200}\d)(?=[^'\n]{0,200}[a-z])[^'\n]{8,}'|(?=\S{0,200}\d)(?=\S{0,200}[a-z])\S{8,})/i,
  /(?<keep>(?<![\w+.-])[a-z][a-z\d+.-]*:\/\/[^\s/:@]*:)[^\s/]+(?=@)/i,
];

/** Where a word ends that says that what stands there is no password: before a space, a closing mark, a comma, or a full stop that ends the sentence. Behind anything else a password goes on. */
const ENDS = String.raw`(?=["'\x60*_)\]}]{0,4}(?:$|\s|\u2026|[.,](?:$|\s)))`;
/** The signs behind which a password may stand. */
const SIGN = String.raw`(?:[:=|\u2013\u2014]|[-=]>|\u2192|\s-\s)`;
/** One word with a digit and a letter in it, as a password has them and few other words. */
const MIXED = String.raw`(?=[^\s,;]{0,80}\d)(?=[^\s,;]{0,80}[A-Za-z])[^\s"'\x60(),;:]{6,80}`;
/** A word for a password, in English, in Polish and in German, also as a part of a name such as DB_PASSWORD. What does without one has none, unless a sign or such a word stands behind it. */
const WITHOUT = String.raw`(?!-?(?:free|less|(?:frei|los)(?:e[mnrs]?)?)(?![\w-]|[^\n:=|.,;!?]{0,40}${SIGN}|[ \t]+(?:is|was|ist|war|lautet|brzmi)[ \t]+${MIXED}))`;
const PASSWORD = String.raw`(?<![\w-])[\w-]{0,40}?(?:password|passwd|passphrase|passcode|(?:pass|kenn)wort|pwd|has(?:\u0142|l)[aeo])${WITHOUT}[\w-]{0,20}`;
/** What may stand between such a word and the sign behind it: a mark of Markdown, a quotation mark. */
const DRESS = String.raw`["'\x60*_~)\]]{0,4}`;
/** What comes behind the sign: a text between quotation marks, or else all to the end of the line, for a password may have spaces in it. */
const VALUE = String.raw`(?:"(?:[^"\\\n]|\\.)+"(?![^\s,;:)}\]|.&])|'[^'\n]+'(?![^\s,;:)}\]|.&])|[^\s"'][^\n]*|["'][^\n]+)`;
/** What a sentence says about a password without telling it. The words in the second part say so only at its end, for a password may begin with one. */
const SAYS_NOTHING = String.raw`(?!(?:a|also|always|an|asked|at|being|for|in|needed|never|no|not|now|on|only|still|that|the|there|too|typed|used|what)\b|(?:changed|checked|correct|empty|falsch|korrekt|leer|richtig|gone|hidden|invalid|known|missing|optional|required|right|set|shown|stored|valid|wrong)[ \t]*(?:[.,;!?)\n]|$))`;
/** A line of a list, or one that stands further in than the word above it. */
const ITEM = String.raw`(?:[ \t]{0,20}(?:[-*+\u2022]|\d{1,2}[.)])[ \t]+|[ \t]{1,20})[^\s][^\n]*`;
/** What is said of a password right behind the word, and is none. */
const ORDINARY = String.raw`(?!(?:above|again|anywhere|app|below|box|change|changes|check|database|dialog|either|entry|everywhere|field|fields|file|files|first|for|form|generator|hash|hashes|here|input|itself|login|manager|managers|now|once|only|page|pages|please|policy|prompt|protection|reset|rule|rules|safe|screen|server|service|step|store|there|though|too|tool|twice|up|vault|work|works|yet)\b|(?:alternative|replacement|substitute)${ENDS})`;
/** A password between quotation marks. */
const SHOWN = String.raw`(?:"[^"\n]{1,80}"|'[^'\n]{1,80}'|\x60[^\x60\n]{1,80}\x60)`;
/** What stands before "is the password" and is none. */
const POINTS = String.raw`(?!(?:above|answer|below|cause|column|das|dies|dieses|field|first|he|here|how|issue|it|key|last|line|login|name|next|nobody|nothing|one|only|page|part|point|problem|question|reason|same|second|she|something|step|text|that|there|these|thing|this|those|token|user|username|value|was|what|where|which|who|why|wo|word)["'\x60*_)]{0,4}[ \t]|${PASSWORD}[ \t])`;
/** The word for a password behind it, and not one for a page or a field that has to do with passwords. `besides`: what else says that it is none. */
const ofAPassword = (besides: string) => String.raw`(?:(?:again|also|always|currently|noch|now|only|still)[ \t]+)?(?:(?:a|an|das|dein|ein|her|his|mein|my|neue|new|old|our|the|their|unser|your)[ \t]+){0,3}${PASSWORD}(?![\w-])(?![ \t]+(?:(?:app|backend|box|check|checker|database|dialog|entry|field|fields|file|form|generator|hash|hint|input|keeper|library|list|manager|page|part|plugin|policy|program|prompt|provider|reset|rule|rules|safe|screen|server|service|setting|sheet|step|store|system|table|that|tool|vault|which)\b${besides}))`;
const OF_A_PASSWORD = ofAPassword(String.raw`|(?:alternative|replacement|substitute)${ENDS}`);
/** What takes the place of a password is mostly another way in, but a word that looks like a password is one there too. */
const OF_ANY_PASSWORD = ofAPassword('');
/** What says who may come in: a name, and in one of the next lines the password. */
const WAY_IN = String.raw`(?<![\w-])(?:credentials|(?:log|sign)[ -]?in (?:data|details)|access data|dane (?:do )?logowania|(?:zugangs|anmelde|login)daten)`;
/** One word, or a text between quotation marks, behind an option of a command. */
const BEHIND = String.raw`(?:"[^"\n]+"|'[^'\n]+'|[^\s"']\S*)`;
/** What separates two words of a command, which may go on in the next line. */
const GAP = String.raw`(?:[ \t]+|[ \t]*\\\n[ \t]*)`;
/** What a command may have before the option that takes its password. A sentence that only names the command has more bare words, so a letter of another command later in it is none. */
const BARE = String.raw`${GAP}(?![-&|;<>]|(?:and|or|then|und)[ \t])${BEHIND}`;
const BEFORE = String.raw`(?:${BARE}){0,3}(?:${GAP}-\S+(?:${BARE}){0,2}){0,8}?${GAP}`;
/** Commands, and the letter behind which each of them takes a password. */
const TAKES: readonly (readonly [string, string])[] = [
  [String.raw`(?:sshpass|mongosh|mongo(?:dump|export|import|restore)|(?:az|buildah|cf|crane|docker|helm|nerdctl|oc|oras|podman|regctl|skopeo)(?:${GAP}--?[a-z-]+(?:${GAP}|=)[^\s-]\S*)?(?:${GAP}(?:auth|registry))?${GAP}login)`, 'p'],
  ['(?:keydb|redis|valkey)-cli', 'a'], ['openssl', 'k'], ['(?:unzip|zip|zipcloak)', String.raw`(?:P|[A-Za-z]{1,8}P(?!${GAP}[a-z][a-z-]{0,60}\.zip(?!\S)(?![^\n]{0,300}\.zip(?!\S))))`], ['(?:sqlcmd|mosquitto_[a-z]+)', 'P'], ['ldap[a-z]+', 'w'],
];
/** The options of `htpasswd`, of which one says that the password stands in the line. */
const HTPASSWD = String.raw`\bhtpasswd(?=[^\n]{0,80}?\s-\w*b)`;
const ITS_OPTIONS = String.raw`(?:${GAP}-\w+(?:(?<=C)${GAP}\d{1,2})?){1,5}`;
/** Somebody signs in with a name and what stands behind a stroke. */
const SIGNS_IN = String.raw`(?<![\w-])(?:(?:[Ll]og|[Ss]ign)(?:s|ged|ging|ed|ing)?[ -]?(?:in|on)|[Ll]og[io]n|(?:[Zz]a|[Ll])loguj|[Ll]ogowani[ae]|[Mm]elde|[Aa]nmeld(?:en|ung)|[Ee]inloggen)(?![\w-])[^\n;!?]{0,60}?(?:(?<![\w-])(?:with|as|using|is|mit|als|jako)|[:=])[ \t]+["'\x60*_(]{0,3}`;
/** Places where a program runs. Two of them with a stroke between them are no name and password, unless both are the same. */
const PLACE = '(?:dev|development|local|preprod|preview|prod|production|qa|stage|staging|uat)';
const TWO_PLACES = String.raw`(?!(?<place>${PLACE})["'\x60*_]{0,3}[ \t]+/[ \t]+["'\x60*_]{0,3}(?!\k<place>(?![\w-]))${PLACE}${ENDS})`;
/** A path that ends with the number of a version. */
const VERSIONED = String.raw`(?![^\s/:"'\x60(),;]{1,60}/v\d{1,3}(?:\.\d{1,3}){0,3}${ENDS})`;
/** What stands behind such a stroke and is another way in, or another kind of user. */
const OTHER_WAY = String.raw`(?!["'\x60*_]{0,3}(?:[Aa]dmin|[Aa]pple|[Cc]ode|[Ee]ditor|[Ee]-?mail|[Gg]it[Hh]ub|[Gg]it[Ll]ab|[Gg]oogle|[Gg]uest|[Kk]ey|[Ll]ogout|[Mm]ember|[Mm]icrosoft|[Nn]ame|[Oo]wner|[Pp]asskey|[Pp]hone|[Pp]in|PIN|[Rr]oot|SMS|SSO|[Tt]oken|[Uu]ser|[Uu]sername|[Vv]iewer|[Ww]rite|[Pp]ass(?:code|phrase|word))(?![\w-]))`;
/**
 * More of them, for a talk alone. There the whole text stays where it was written, so rather too much is blacked out than too little. An agent that asks a person is refused by the list above only, for it may well write "Password: at least 8 characters".
 */
const IN_A_TALK: readonly RegExp[] = [
  /** A table with a column for passwords: everything under its head. */
  new RegExp(String.raw`(?<keep>^(?=[^\n]*\n[ \t]*[|:-][ |:-]*-{3}[ |:-]*(?:\n|$))[^\n]{0,400}?${PASSWORD}[^\n]*\n[^\n]*\n)(?:[^\n]*\|[^\n]*(?:\n|$))+`, 'im'),
  /** The word, and under it a list: every line of it. */
  new RegExp(String.raw`(?<keep>${PASSWORD}${DRESS}[^\n:=|]{0,40}:[ \t*_]{0,10}\n(?:[ \t]{0,20}\n)?)${ITEM}(?:\n${ITEM})*`, 'i'),
  /** Everything under the head of what lets somebody in, up to an empty line. */
  new RegExp(String.raw`(?<keep>${WAY_IN}${DRESS}[^\n:=|]{0,40}:[ \t*_]{0,10}\n(?:[ \t]{0,20}\n)?)[ \t]{0,20}[^\s][^\n]*(?:\n[ \t]{0,20}[^\s][^\n]*){0,9}`, 'i'),
  /** The password first, and then the word for it: one word, or a text between quotation marks. In Polish "to" also means "this", so there only what looks like a password is one. */
  new RegExp(String.raw`(?<keep>(?<!\S)[(*_]{0,3})${POINTS}(?:${SHOWN}|[^\s"'\x60(),;:]{1,80})(?=[*_)]{0,3}[ \t]+(?:is|ist|lautet|war|was)[ \t]+${OF_A_PASSWORD})`, 'i'),
  new RegExp(String.raw`(?<keep>(?<!\S)[(*_]{0,3})${MIXED}(?=[*_)]{0,3}[ \t]+(?:als|as|is|ist|lautet|war|was)[ \t]+${OF_ANY_PASSWORD})`, 'i'),
  new RegExp(String.raw`(?<keep>(?<![\w-])(?:enter|entered|mit|nimm|take|type|typed|use|used|using|with)[ \t]+[(*_]{0,3})${POINTS}(?:${SHOWN}|[^\s"'\x60(),;:]{1,80})(?=[*_)]{0,3}[ \t]+(?:als|as)[ \t]+${OF_A_PASSWORD})`, 'i'),
  new RegExp(String.raw`(?<keep>(?<!\S)[(*_]{0,3})(?:${SHOWN}|(?=\S{0,80}\d)[^\s"'\x60(),;:]{1,80})(?=[*_)]{0,3}[ \t]+to[ \t]+(?:(?:moje|nasze|nowe|stare)[ \t]+)?has(?:\u0142|l)[aeo])`, 'i'),
  /** The option of a command that takes a password, right behind it or as its next word. To others the same letter means a port or a folder. */
  new RegExp(String.raw`(?<keep>\b(?:mysql|mariadb|7z)[\w-]*[ \t][^\n]{0,300}?(?<!\S)-p)${BEHIND}`), ...TAKES.map(([command, letter]) => new RegExp(String.raw`(?<keep>\b${command}${BEFORE}-${letter}(?:${GAP}|=)?)${BEHIND}`)),
  new RegExp(String.raw`(?<keep>${HTPASSWD}(?=[^\n]{0,80}?\s-\w*n)${ITS_OPTIONS}${GAP}${BEHIND}${GAP})${BEHIND}`), new RegExp(String.raw`(?<keep>${HTPASSWD}(?![^\n]{0,80}?\s-\w*n)${ITS_OPTIONS}(?:${GAP}${BEHIND}){2}${GAP})${BEHIND}`),
  /** A name and a password with a stroke between them. Two names of other ways in begin with a large letter, so behind such a one only what has a digit is a password. */
  new RegExp(String.raw`(?<keep>${SIGNS_IN}${TWO_PLACES}(?:[a-z][^\s/:"'\x60(),;]{0,60}|(?=\d{0,60}[^\s\d/])[^\s/:"'\x60(),;]{1,60}(?=["'\x60*_]{0,3}[ \t]+/[ \t]+\S{0,80}\d))["'\x60*_]{0,3}[ \t]+/[ \t]+)${OTHER_WAY}(?:${SHOWN}|[^\s"'\x60(),;]{2,80})`),
  new RegExp(String.raw`(?<keep>${SIGNS_IN}(?:(?:admin|administrator|demo|guest|root|test|user)[/:]|${VERSIONED}[^\s/:"'\x60(),;]{1,60}[/:](?=[^\s/]{0,80}\d)(?=[^\s/]{0,80}[A-Za-z])))${OTHER_WAY}[^\s"'\x60(),;/]{2,80}(?!/)`),
  /** The word, then a sign, on the same line or under it. */
  new RegExp(String.raw`(?<keep>${PASSWORD}${DRESS}[^\n:=|.,;!?]{0,40}${SIGN}[>\s*_~]{0,40})${VALUE}`, 'i'),
  new RegExp(String.raw`(?<keep>^[> \t*_#-]{0,20}${PASSWORD}[*_ \t]{0,20}\n\s{0,20})${VALUE}`, 'im'),
  /** The word in a sentence, before what it is. */
  new RegExp(String.raw`(?<keep>${PASSWORD}${DRESS}[^\n:=|.,;!?]{0,40}?\s(?:is|was|to|ist|lautet|war|brzmi)\s+(?:(?:again|also|always|currently|now|only|still)\s+)?)${SAYS_NOTHING}${VALUE}`, 'i'),
  /** The word, and near it one with a digit and a letter in it, or whatever stands behind an option of a command. */
  new RegExp(String.raw`(?<keep>${PASSWORD}[^\n]{0,60}?(?<![\w-]))(?=[^\s,;]{0,80}\d)(?=[^\s,;]{0,80}[a-z])[^\s,;]{6,}`, 'i'), new RegExp(String.raw`(?<keep>(?<!\S)--?${PASSWORD.replace(String.raw`(?<![\w-])`, '')}\s+)${VALUE}`, 'i'),
  /** The word, and right behind it one that ends the sentence or stands between quotation marks, but for those that are often said of a password. */
  new RegExp(String.raw`(?<keep>${PASSWORD}[ \t]+)${ORDINARY}(?:(?=["'\x60*_])["'\x60*_]{1,3}[^\s"'\x60*_][^\n"'\x60]{0,80}["'\x60*_]|[^\s"'\x60.,:;!?()|\u2588][^\s"'\x60,;!?()|]{2,80}(?=[ \t]*(?:[.,;!?)]|\n|$)))`, 'i'),
  /** `pass` alone, which also counts the tests that passed. */
  /(?<keep>(?<![\w-])(?:[\w-]{0,40}pass\s*=|[\w-]{0,40}[_-]pass["']?\s*:|pass["']?\s*:(?!\s*\d+\s*(?:[,;|)}]|$)))\s*)(?:"[^"\n]+"|[^\n]+)/im,
  /** A key or a token under its name, and an address that has one in its question. */
  new RegExp(String.raw`(?<keep>(?<![\w-])[\w-]{0,40}?(?:secret|token|credentials|cookie|authorization|(?:api|access|account|private|shared|signing|encryption|master|secret)[ _-]?key)${DRESS}[ \t]*[:=][>\s*_~]{0,40})${VALUE}`, 'i'),
  /(?<keep>[?&][\w.%-]{0,40}(?:sig|signature|token|key|secret|code|auth)=)[^&\s#]{6,}/i, /(?<keep>\b(?:basic|bearer)\s+)[\w.~+/-]{12,}=*/i, /(?<keep>"(?:d|p|q|dp|dq|qi|k)"\s*:\s*")[\w-]{20,}/,
  /(?<keep>(?<![\w-])(?:-u|--user)[ =]?["']?[^\s:"']{1,80}:)\S+/, /(?<keep>\bhttps?:\/\/)(?!git@)[^\s/:@?#]{1,300}(?=@)/i, /(?<keep>(?<![\w+.-])[a-z][a-z\d+.-]{0,20}:\/\/[^\s/:@]{0,100}:)[^\s@]{1,200}(?=@)/i,
  /** Digits that open something, and not the twenty of a key, which anybody may read. */
  /(?<keep>\b(?:pins?|otp|passcode|code)\b\W{0,6}(?:is\s+)?)\d(?:[ -]?\d){3,11}(?![ -]?\d)/i, /(?<keep>\bdigits?\b[^\n\d]{0,40}(?:\n[^\n\d]{0,20}){0,2})(?<!\d)\d(?:[ -]?\d){3,11}(?![ -]?\d)/i,
  /** The end of a private key whose head was left out, and any long run of letters of both sizes with digits. */
  /(?<![A-Za-z\d+/=])[A-Za-z\d+/=]+(?:\\n|[\s>])*(?=-----END [A-Z ]*PRIVATE KEY)/, /(?<![\w+/=-])(?=[^\s]{0,60}[A-Z])(?=[^\s]{0,60}[a-z])(?=[^\s]{0,60}\d)[A-Za-z\d+/]{40,}={0,2}(?![\w-])/,
];
const BLACK = '\u2588'.repeat(8);

export const hasSecret = (text: string): boolean => SHAPES.some((one) => one.test(text));
const PIECES = new RegExp(PASSWORD, 'i');
const bare = (text: string) => text.replace(/^[\s>"'\x60*_~|(\[]+|[\s"'\x60*_~|)\].,;!?]+$/g, '');
const OFTEN = new RegExp(`^${ORDINARY}${SAYS_NOTHING}`, 'i');
/** A word as it stands in any sentence. Whoever issues a key makes none like it, and under the head of what lets somebody in a whole sentence may stand. */
const isOrdinary = (text: string) => /^\p{L}\p{Ll}*$/u.test(text);
const [KEY, ENTRY] = [/(?:token|cookie|authorization|key)[^\n:=]{0,6}[:=][>\s*_~]*$/i, new RegExp(WAY_IN, 'i')];
/** What was found there, taken apart: each line as a whole, what stands behind a sign in it, the first word of both, and every word that looks like a password. Of a table it is the column of the passwords. `keep` is null where only the shape of it told that it is one. */
function valuesIn(found: string, keep: string | null): string[] {
  const looksLikeOne = found.match(/[^\s"'\x60,;|()]{6,200}/g)?.map(bare).filter((one) => /\d/.test(one) && /[a-z]/i.test(one)) ?? [];
  if (keep === null) return looksLikeOne;
  const place = keep.trimEnd().includes('\n') ? (keep.split('\n')[0] ?? '').split('|').findIndex((one) => PIECES.test(one)) : -1;
  const lines = found.split('\n').map((line) => place > 0 ? line.split('|')[place] ?? '' : line.replace(/^\s*(?:[-*+\u2022]|\d{1,2}[.)])\s+/, ''));
  const told = lines.flatMap((line) => [line, line.replace(/^[^\s:=]{1,80}\s*[:=]\s*/, '')]).map(bare);
  const first = told.map((one) => bare(one.split(/[\s"'\x60,;]/)[0] ?? '')).filter((one) => OFTEN.test(one));
  const isKey = KEY.test(keep);
  return [...told.filter((one) => !(isKey && isOrdinary(one))), ...first.filter((one) => !((isKey || ENTRY.test(keep)) && isOrdinary(one))), ...looksLikeOne].filter((one) => /[\p{L}\d]/u.test(one) && one.length >= SHORTEST && one.length <= LONGEST);
}
const SIGNS = /[\\^$.*+?()[\]{}|/]/g;
/** So many different ones are looked for in the rest of a text, and none that is shorter than four letters: it would stand in every second word. */
const [MANY, SHORTEST, LONGEST] = [200, 4, 200];
/** Finds this value wherever it stands by itself, and digits also when they are set apart in another way. */
const wherever = (value: string) => new RegExp(/^\d[\d -]*$/.test(value) ? `(?<!\\d)${[...value.replace(/\D/g, '')].join('[ -]?')}(?!\\d)` : `(?<![\\p{L}\\d])${value.replace(SIGNS, '\\$&')}(?![\\p{L}\\d])`, 'gu');
/** The same text with a black bar in the place of every secret, and of whatever may be one, wherever it stands once more. */
export function blackedOut(text: string): string {
  const values = new Set<string>();
  const once = [...SHAPES, ...IN_A_TALK].reduce((left, one) => left.replace(new RegExp(one, `${one.flags}g`), (found: string, ...more: unknown[]) => {
    const groups = more.at(-1);
    const keep = typeof groups === 'object' && groups !== null && 'keep' in groups ? String(groups.keep) : null;
    for (const value of valuesIn(found.slice(keep?.length ?? 0), keep)) if (values.size < MANY && !value.includes('\u2588')) values.add(value);
    return `${keep ?? ''}${BLACK}`;
  }), text);
  return [...values].toSorted((one, other) => other.length - one.length).reduce((left, value) => left.replace(wherever(value), BLACK), once);
}
