export const BOOK = {
  title: 'Shake It Up',
  subtitle: 'Delicious cocktails inspired by the music of Taylor Swift',
  publisher: 'Welbeck',
  isbn: '9781035419869',
  total: 65,
  source: 'https://www.hachette.co.uk/titles/none/shake-it-up/9781035419869/',
  catalogSource: 'https://www.betterworldbooks.com/product/detail/shake-it-up-delicious-cocktails-inspired-by-the-music-of-taylor-swift-9781035419869',
  catalogAttribution: 'Book contents metadata supplied by Ingram Syndetics through Better World Books'
};

// Bibliographic title/page metadata only. Ingredients, methods, and song pairings
// are unavailable from the listing and must never be inferred from classic recipes.
// Preserve the original ten IDs so existing logs, photos, and favorites still work.
const PUBLISHER_IDS = new Set(["lemon-drop-on-my-guitar", "fiftini", "bitter-than-revenge", "be-gin-again", "new-rum-antics", "king-of-my-bar-cart", "me-jito", "the-last-great-american-daiquiri", "fizz-the-damn-season", "lavender-hazy"]);
export const CATALOG = [
  {
    "id": "tim-mcstraw",
    "name": "Tim McStraw",
    "page": 32
  },
  {
    "id": "lemon-drop-on-my-guitar",
    "name": "Lemon Drop on My Guitar",
    "page": 34
  },
  {
    "id": "should-ve-said-prosecco",
    "name": "Should've Said Prosecco",
    "page": 36
  },
  {
    "id": "whisky-sour-song",
    "name": "Whisky Sour Song",
    "page": 38
  },
  {
    "id": "paloma-me-when-i-m-with-you",
    "name": "Paloma Me When I'm With You",
    "page": 40
  },
  {
    "id": "fiftini",
    "name": "Fiftini",
    "page": 42
  },
  {
    "id": "white-russian-horse",
    "name": "White Russian Horse",
    "page": 44
  },
  {
    "id": "you-be-long-island-iced-tea-with-me",
    "name": "You Be-long Island Iced Tea With Me",
    "page": 46
  },
  {
    "id": "mr-perfectly-wine",
    "name": "Mr. Perfectly Wine",
    "page": 48
  },
  {
    "id": "back-to-decemberry",
    "name": "Back to Decemberry",
    "page": 52
  },
  {
    "id": "dear-john-collins",
    "name": "Dear John Collins",
    "page": 54
  },
  {
    "id": "bitter-than-revenge",
    "name": "Bitter Than Revenge",
    "page": 56
  },
  {
    "id": "shake-of-grace",
    "name": "Shake of Grace",
    "page": 60
  },
  {
    "id": "red-raspberry-martini",
    "name": "Red Raspberry Martini",
    "page": 62
  },
  {
    "id": "i-knew-you-were-double",
    "name": "I Knew You Were Double",
    "page": 64
  },
  {
    "id": "we-are-never-ever-getting-back-tequila",
    "name": "We Are Never Ever Getting Back Tequila",
    "page": 66
  },
  {
    "id": "the-last-thyme",
    "name": "The Last Thyme",
    "page": 68
  },
  {
    "id": "holy-grounds",
    "name": "Holy Grounds",
    "page": 70
  },
  {
    "id": "starlight-spritz",
    "name": "Starlight Spritz",
    "page": 72
  },
  {
    "id": "be-gin-again",
    "name": "Be-Gin Again",
    "page": 74
  },
  {
    "id": "the-moment-i-blue",
    "name": "The Moment I Blue",
    "page": 76
  },
  {
    "id": "i-bet-you-drink-about-me",
    "name": "I Bet You Drink About Me",
    "page": 78
  },
  {
    "id": "all-too-well-10-mint-julep-version",
    "name": "All Too Well (10-Mint Julep Version)",
    "page": 80
  },
  {
    "id": "french-89",
    "name": "French 89",
    "page": 82
  },
  {
    "id": "welcome-to-manhattan",
    "name": "Welcome to Manhattan",
    "page": 84
  },
  {
    "id": "old-style",
    "name": "Old Style",
    "page": 86
  },
  {
    "id": "all-you-had-to-do-was-shake",
    "name": "All You Had to Do Was Shake",
    "page": 88
  },
  {
    "id": "i-whiskey-you-would",
    "name": "I Whiskey You Would",
    "page": 90
  },
  {
    "id": "bad-bloody-mary",
    "name": "Bad Bloody Mary",
    "page": 92
  },
  {
    "id": "how-you-get-the-gimlet",
    "name": "How You Get the Gimlet",
    "page": 94
  },
  {
    "id": "new-rum-antics",
    "name": "New Rum-antics",
    "page": 96
  },
  {
    "id": "flamingo-pink-gin",
    "name": "Flamingo Pink Gin",
    "page": 98
  },
  {
    "id": "now-that-we-don-t-tonic",
    "name": "Now That We Don't Tonic",
    "page": 100
  },
  {
    "id": "subourbon-legends",
    "name": "Subourbon Legends",
    "page": 102
  },
  {
    "id": "fizz-it-over-now",
    "name": "Fizz It Over Now?",
    "page": 104
  },
  {
    "id": "sloe-it-goes",
    "name": "Sloe It Goes",
    "page": 108
  },
  {
    "id": "look-what-you-made-me-brew",
    "name": "Look What You Made Me Brew",
    "page": 110
  },
  {
    "id": "getaway-sidecar",
    "name": "Getaway Sidecar",
    "page": 112
  },
  {
    "id": "king-of-my-bar-cart",
    "name": "King of My Bar Cart",
    "page": 114
  },
  {
    "id": "this-is-why-we-can-t-have-nice-gins",
    "name": "This Is Why We Can't Have Nice Gins",
    "page": 116
  },
  {
    "id": "cruel-slammer",
    "name": "Cruel Slammer",
    "page": 118
  },
  {
    "id": "miss-american-fizz-sc-the-heartbreak-prince",
    "name": "Miss American Fizz Sc the Heartbreak Prince",
    "page": 120,
    "titleNeedsReview": true,
    "sourceNote": "The online contents listing renders the conjunction as Sc. This title needs checking against page 120; it has not been silently corrected."
  },
  {
    "id": "death-by-a-thousand-shots",
    "name": "Death by a Thousand Shots",
    "page": 122
  },
  {
    "id": "london-gin-boy",
    "name": "London Gin Boy",
    "page": 124
  },
  {
    "id": "you-need-amaret-to-calm-down",
    "name": "You Need Amaret-to Calm Down",
    "page": 126
  },
  {
    "id": "me-jito",
    "name": "ME!jito",
    "page": 128
  },
  {
    "id": "negroni-the-young",
    "name": "Negroni the Young",
    "page": 130
  },
  {
    "id": "cardi-rita",
    "name": "Cardi-rita",
    "page": 132
  },
  {
    "id": "the-last-great-american-daiquiri",
    "name": "The Last Great American Daiquiri",
    "page": 134
  },
  {
    "id": "mirror-highball",
    "name": "Mirror highball",
    "page": 136
  },
  {
    "id": "mai-tai-ricochet",
    "name": "Mai tai ricochet",
    "page": 138
  },
  {
    "id": "august-wine-spritz",
    "name": "August wine spritz",
    "page": 140
  },
  {
    "id": "betty-ni",
    "name": "Betty-ni",
    "page": 142
  },
  {
    "id": "champagne-julep-problems",
    "name": "Champagne julep problems",
    "page": 144
  },
  {
    "id": "fizz-the-damn-season",
    "name": "Fizz The Damn Season",
    "page": 148
  },
  {
    "id": "no-brandy-no-crime",
    "name": "No brandy, no crime",
    "page": 150
  },
  {
    "id": "coney-island-iced-tea",
    "name": "Coney island iced tea",
    "page": 152
  },
  {
    "id": "long-story-shot",
    "name": "Long story shot",
    "page": 154
  },
  {
    "id": "lavender-hazy",
    "name": "Lavender Hazy",
    "page": 158
  },
  {
    "id": "sloe-on-the-beach",
    "name": "Sloe on the Beach",
    "page": 160
  },
  {
    "id": "midnight-champagne",
    "name": "Midnight Champagne",
    "page": 162
  },
  {
    "id": "vigilante-shot",
    "name": "Vigilante Shot",
    "page": 164
  },
  {
    "id": "karma-pirinha",
    "name": "Karma-pirinha",
    "page": 166
  },
  {
    "id": "sweet-vermouth-nothing",
    "name": "Sweet Vermouth Nothing",
    "page": 168
  },
  {
    "id": "the-great-wallbanger",
    "name": "The Great Wallbanger",
    "page": 170
  }
].map((entry, index) => ({
  ...entry, index, ingredients: [], method: '', glass: '',
  song: { title: '', album: '', url: '', youtubeUrl: '' }, confirmed: false,
  titleSource: PUBLISHER_IDS.has(entry.id) ? BOOK.source : BOOK.catalogSource,
  pageSource: BOOK.catalogSource
}));
