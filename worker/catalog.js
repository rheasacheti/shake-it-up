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

// Initial title/page provenance is retained internally. Recipe quantities are not inferred.
// Soundtracks are editable app suggestions inspired by the cocktail names, not transcriptions.
// French 89 uses Blank Space as a curated 1989-era suggestion.
// Preserve the original ten IDs so existing logs, photos, and favorites still work.
const PUBLISHER_IDS = new Set(["lemon-drop-on-my-guitar", "fiftini", "bitter-than-revenge", "be-gin-again", "new-rum-antics", "king-of-my-bar-cart", "me-jito", "the-last-great-american-daiquiri", "fizz-the-damn-season", "lavender-hazy"]);
const SOUNDTRACKS = {
  "tim-mcstraw": [
    "Tim McGraw",
    "Taylor Swift",
    "GkD20ajVxnY"
  ],
  "lemon-drop-on-my-guitar": [
    "Teardrops on My Guitar",
    "Taylor Swift",
    "xKCek6_dB0M"
  ],
  "should-ve-said-prosecco": [
    "Should've Said No",
    "Taylor Swift",
    "dUisZV--Nbs"
  ],
  "whisky-sour-song": [
    "Our Song",
    "Taylor Swift",
    "Jb2stN7kH28"
  ],
  "paloma-me-when-i-m-with-you": [
    "I'm Only Me When I'm With You",
    "Taylor Swift",
    "AlTfYj7q5gQ"
  ],
  "fiftini": [
    "Fifteen",
    "Fearless",
    "Pb-K2tXWK4w"
  ],
  "white-russian-horse": [
    "White Horse",
    "Fearless",
    "D1Xr-JFLxik"
  ],
  "you-be-long-island-iced-tea-with-me": [
    "You Belong With Me",
    "Fearless",
    "VuNIsY6JdUw"
  ],
  "mr-perfectly-wine": [
    "Mr. Perfectly Fine (Taylor's Version)",
    "Fearless (Taylor's Version)",
    "rFjJs6ZjPe8"
  ],
  "back-to-decemberry": [
    "Back to December",
    "Speak Now",
    "QUwxKWT6m7U"
  ],
  "dear-john-collins": [
    "Dear John (Taylor's Version)",
    "Speak Now (Taylor's Version)",
    "N-FYySSy0rM"
  ],
  "bitter-than-revenge": [
    "Better Than Revenge",
    "Speak Now (2010)",
    "R5tuYi0bKuQ",
    "https://music.apple.com/us/song/better-than-revenge/1440920711"
  ],
  "shake-of-grace": [
    "State of Grace (Taylor's Version)",
    "Red (Taylor's Version)",
    "-mrC5tRkxrY"
  ],
  "red-raspberry-martini": [
    "Red",
    "Red",
    "Zlot0i3Zykw"
  ],
  "i-knew-you-were-double": [
    "I Knew You Were Trouble",
    "Red",
    "vNoKguSdy4Y"
  ],
  "we-are-never-ever-getting-back-tequila": [
    "We Are Never Ever Getting Back Together",
    "Red",
    "WA4iX5D9Z64"
  ],
  "the-last-thyme": [
    "The Last Time",
    "Red",
    "QuijXg8wm28"
  ],
  "holy-grounds": [
    "Holy Ground (Taylor's Version)",
    "Red (Taylor's Version)",
    "S4PuN-IWi2g"
  ],
  "starlight-spritz": [
    "Starlight (Taylor's Version)",
    "Red (Taylor's Version)",
    "lPvcwgEuKTg"
  ],
  "be-gin-again": [
    "Begin Again",
    "Red",
    "cMPEd8m79Hw"
  ],
  "the-moment-i-blue": [
    "The Moment I Knew (Taylor's Version)",
    "Red (Taylor's Version)",
    "LmXn6BU16e0"
  ],
  "i-bet-you-drink-about-me": [
    "I Bet You Think About Me (Taylor's Version)",
    "Red (Taylor's Version)",
    "5UMCrq-bBCg"
  ],
  "all-too-well-10-mint-julep-version": [
    "All Too Well (10 Minute Version) (Taylor's Version)",
    "Red (Taylor's Version)",
    "sRxrwjOtIag"
  ],
  "french-89": [
    "Blank Space",
    "1989",
    "e-ORhEE9VVg"
  ],
  "welcome-to-manhattan": [
    "Welcome to New York (Taylor's Version)",
    "1989 (Taylor's Version)",
    "FsGdznlfE2U"
  ],
  "old-style": [
    "Style",
    "1989",
    "-CmadmM5cOk"
  ],
  "all-you-had-to-do-was-shake": [
    "All You Had to Do Was Stay (Taylor's Version)",
    "1989 (Taylor's Version)",
    "cEUCx9x8G_0"
  ],
  "i-whiskey-you-would": [
    "I Wish You Would (Taylor's Version)",
    "1989 (Taylor's Version)",
    "89aQIli8aVU"
  ],
  "bad-bloody-mary": [
    "Bad Blood",
    "1989",
    "QcIy9NiNbmo"
  ],
  "how-you-get-the-gimlet": [
    "How You Get the Girl (Taylor's Version)",
    "1989 (Taylor's Version)",
    "rnwD7veCoFQ"
  ],
  "new-rum-antics": [
    "New Romantics",
    "1989",
    "wyK7YuwUWsU"
  ],
  "flamingo-pink-gin": [
    "“Slut!” (Taylor's Version)",
    "1989 (Taylor's Version)",
    "qrxsceexTBw"
  ],
  "now-that-we-don-t-tonic": [
    "Now That We Don't Talk (Taylor's Version)",
    "1989 (Taylor's Version)",
    "yF4ulRTCn44"
  ],
  "subourbon-legends": [
    "Suburban Legends (Taylor's Version)",
    "1989 (Taylor's Version)",
    "ZGBPKYbzSXs"
  ],
  "fizz-it-over-now": [
    "Is It Over Now? (Taylor's Version)",
    "1989 (Taylor's Version)",
    "tNxUxm3-658"
  ],
  "sloe-it-goes": [
    "So It Goes…",
    "reputation",
    "iAv1Y1YIwm8"
  ],
  "look-what-you-made-me-brew": [
    "Look What You Made Me Do",
    "reputation",
    "3tmd-ClpJxA"
  ],
  "getaway-sidecar": [
    "Getaway Car",
    "reputation",
    "FhPLQVlUiNQ"
  ],
  "king-of-my-bar-cart": [
    "King of My Heart",
    "reputation",
    "edMdYbbtBys"
  ],
  "this-is-why-we-can-t-have-nice-gins": [
    "This Is Why We Can't Have Nice Things",
    "reputation",
    "6Z3QJ4L1Bg0"
  ],
  "cruel-slammer": [
    "Cruel Summer",
    "Lover",
    "ic8j13piAhQ"
  ],
  "miss-american-fizz-sc-the-heartbreak-prince": [
    "Miss Americana & The Heartbreak Prince",
    "Lover",
    "Kwf7P2GNAVw"
  ],
  "death-by-a-thousand-shots": [
    "Death by a Thousand Cuts",
    "Lover",
    "GTEFSuFfgnU"
  ],
  "london-gin-boy": [
    "London Boy",
    "Lover",
    "VsKoOH6DVys"
  ],
  "you-need-amaret-to-calm-down": [
    "You Need to Calm Down",
    "Lover",
    "Dkk9gvTmCXY"
  ],
  "me-jito": [
    "ME!",
    "Lover",
    "FuXNumBwDOM"
  ],
  "negroni-the-young": [
    "Only the Young",
    "Only the Young",
    "GJU-S1t2r1M"
  ],
  "cardi-rita": [
    "cardigan",
    "folklore",
    "K-a8s8OLBSE"
  ],
  "the-last-great-american-daiquiri": [
    "the last great american dynasty",
    "folklore",
    "2s5xdY6MCeI"
  ],
  "mirror-highball": [
    "mirrorball",
    "folklore",
    "KaM1bCuG4xo"
  ],
  "mai-tai-ricochet": [
    "my tears ricochet",
    "folklore",
    "OWbDJFtHl3w"
  ],
  "august-wine-spritz": [
    "august",
    "folklore",
    "nn_0zPAfyo8"
  ],
  "betty-ni": [
    "betty",
    "folklore",
    "6TAPqXkZW_I"
  ],
  "champagne-julep-problems": [
    "champagne problems",
    "evermore",
    "wMpqCRF7TKg"
  ],
  "fizz-the-damn-season": [
    "’tis the damn season",
    "evermore",
    "WuvhOD-mP8M"
  ],
  "no-brandy-no-crime": [
    "no body, no crime",
    "evermore",
    "IEPomqor2A8"
  ],
  "coney-island-iced-tea": [
    "coney island",
    "evermore",
    "c_p_TBaHvos"
  ],
  "long-story-shot": [
    "long story short",
    "evermore",
    "rqQHa2HcGtM"
  ],
  "lavender-hazy": [
    "Lavender Haze",
    "Midnights",
    "h8DLofLM7No"
  ],
  "sloe-on-the-beach": [
    "Snow on the Beach",
    "Midnights",
    "ycE7bUq3-2k"
  ],
  "midnight-champagne": [
    "Midnight Rain",
    "Midnights",
    "Odh9ddPUkEY"
  ],
  "vigilante-shot": [
    "Vigilante Shit",
    "Midnights",
    "Uoey4W_3bos"
  ],
  "karma-pirinha": [
    "Karma",
    "Midnights",
    "rg18Kf4en2o"
  ],
  "sweet-vermouth-nothing": [
    "Sweet Nothing",
    "Midnights",
    "rn0brgg2BpI"
  ],
  "the-great-wallbanger": [
    "The Great War",
    "Midnights (3am Edition)",
    "iFX6_9h7th0"
  ]
};

// Recipe details transcribed from the supplied page photos, preserving source quantities.
const RECIPE_DETAILS = {
  "tim-mcstraw": {
    "ingredients": [
      {
        "name": "Bourbon",
        "amount": "2 oz. (60 ml / 4 tbsp.)"
      },
      {
        "name": "Fresh lemon juice",
        "amount": "1 oz. (30 ml / 2 tbsp.)"
      },
      {
        "name": "Gomme syrup",
        "amount": "½ oz. (15 ml / 1 tbsp.)"
      },
      {
        "name": "Grenadine",
        "amount": "1 dash"
      }
    ],
    "method": "Shake the ingredients, then strain into an ice-filled old-fashioned glass.\nAdd a straw to serve.",
    "glass": "Old-fashioned glass",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8721.HEIC"
    }
  },
  "lemon-drop-on-my-guitar": {
    "ingredients": [
      {
        "name": "Lemon wedge",
        "amount": "1"
      },
      {
        "name": "Sugar",
        "amount": "1 tsp."
      },
      {
        "name": "Vodka",
        "amount": "1 oz. (30 ml / 2 tbsp.)"
      }
    ],
    "method": "Dip the lemon wedge in the sugar and pour the vodka into a shot glass.\nDrink the vodka first, then suck the lemon.",
    "glass": "Shot glass",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8722.HEIC"
    }
  },
  "should-ve-said-prosecco": {
    "ingredients": [
      {
        "name": "Campari",
        "amount": "1 oz. (30 ml / 2 tbsp.)"
      },
      {
        "name": "Sweet vermouth",
        "amount": "½ oz. (15 ml / 1 tbsp.)"
      },
      {
        "name": "Champagne or Prosecco",
        "amount": "To top up"
      }
    ],
    "method": "Shake the Campari and sweet vermouth, then pour into a champagne flute.\nFill up with Champagne or Prosecco and serve.",
    "glass": "Champagne flute",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8723.HEIC"
    }
  },
  "whisky-sour-song": {
    "ingredients": [
      {
        "name": "Whisky",
        "amount": "2 oz. (60 ml / 4 tbsp.)"
      },
      {
        "name": "Fresh lemon juice",
        "amount": "1 oz. (30 ml / 2 tbsp.)"
      },
      {
        "name": "Gomme syrup",
        "amount": "½ oz. (15 ml / 1 tbsp.)"
      }
    ],
    "method": "Shake the whisky, lemon juice and syrup, then pour into an old-fashioned glass and serve.",
    "glass": "Old-fashioned glass",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8724.HEIC"
    }
  },
  "paloma-me-when-i-m-with-you": {
    "ingredients": [
      {
        "name": "Tequila",
        "amount": "2 oz. (60 ml / 4 tbsp.)"
      },
      {
        "name": "Grapefruit juice",
        "amount": "2 oz. (60 ml / 4 tbsp.)"
      },
      {
        "name": "Agave syrup",
        "amount": "1 oz. (30 ml / 2 tbsp.)"
      },
      {
        "name": "Lime juice",
        "amount": "Juice of 1 lime"
      },
      {
        "name": "Soda water",
        "amount": "To top up"
      },
      {
        "name": "Grapefruit slice",
        "amount": "1, to garnish"
      }
    ],
    "method": "Shake all of the ingredients, except the soda water, in a shaker with ice.\nStrain into a salt-rimmed margarita glass.\nTop with the soda water and garnish with the grapefruit slice and serve.",
    "glass": "Salt-rimmed margarita glass",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8725.HEIC"
    }
  },
  "fiftini": {
    "ingredients": [
      {
        "name": "Noilly Prat vermouth",
        "amount": "½ oz. (15 ml; conflicting source conversion: 1 tsp.)"
      },
      {
        "name": "Chilled dry gin",
        "amount": "3 oz. (90 ml / 6 tbsp.)"
      },
      {
        "name": "Olive or lemon twist",
        "amount": "To garnish"
      }
    ],
    "method": "Place the vermouth in a shaker with ice. Shake and strain away the excess.\nAdd the gin. Stir and strain into a pre-chilled cocktail glass.\nAdd the olive or lemon twist. Serve.\nYou can vary the amount of vermouth to taste, but the principle remains the same.",
    "glass": "Pre-chilled cocktail glass",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8727.webp"
    }
  },
  "white-russian-horse": {
    "ingredients": [
      {
        "name": "Vodka",
        "amount": "1 oz. (30 ml / 2 tbsp.)"
      },
      {
        "name": "Kahlúa",
        "amount": "1 oz. (30 ml / 2 tbsp.)"
      },
      {
        "name": "Heavy (double) cream",
        "amount": "1 oz. (30 ml / 2 tbsp.)"
      }
    ],
    "method": "Shake the ingredients, then strain into a martini glass and serve.\nAlternatively, layer the ingredients in an ice-filled old-fashioned glass.",
    "glass": "Martini glass, or old-fashioned glass",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8728.webp"
    }
  },
  "you-be-long-island-iced-tea-with-me": {
    "ingredients": [
      {
        "name": "Lime juice",
        "amount": "Juice of 1 lime"
      },
      {
        "name": "Light rum",
        "amount": "½ oz. (15 ml / 1 tbsp.)"
      },
      {
        "name": "Vodka",
        "amount": "½ oz. (15 ml / 1 tbsp.)"
      },
      {
        "name": "Gin",
        "amount": "½ oz. (15 ml / 1 tbsp.)"
      },
      {
        "name": "Tequila",
        "amount": "½ oz. (15 ml / 1 tbsp.)"
      },
      {
        "name": "Triple sec",
        "amount": "½ oz. (15 ml / 1 tbsp.)"
      },
      {
        "name": "Cola",
        "amount": "To top up"
      }
    ],
    "method": "Squeeze the lime into a highball glass, then add ice cubes and the spirits and triple sec.\nStir and fill up with cola. Serve with straws.",
    "glass": "Highball glass",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8729.webp"
    }
  },
  "mr-perfectly-wine": {
    "ingredients": [
      {
        "name": "Fresh lemon juice",
        "amount": "¾ oz. (22 ml / 1½ tbsp.)"
      },
      {
        "name": "Campari",
        "amount": "¼ oz. (8 ml / ½ tbsp.)"
      },
      {
        "name": "Cordial Campari",
        "amount": "¾ oz. (22 ml / 1½ tbsp.)"
      },
      {
        "name": "Champagne",
        "amount": "To top up"
      }
    ],
    "method": "Shake the lemon juice and both Camparis, then strain into a champagne flute.\nFill with Champagne, stir and serve.",
    "glass": "Champagne flute",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8730.webp"
    }
  },
  "back-to-decemberry": {
    "ingredients": [
      {
        "name": "Brown sugar",
        "amount": "1 tbsp."
      },
      {
        "name": "Small limes",
        "amount": "2, diced"
      },
      {
        "name": "Raspberries",
        "amount": "A few"
      },
      {
        "name": "Blueberries",
        "amount": "A few"
      },
      {
        "name": "Strawberries",
        "amount": "6, hulled and diced"
      },
      {
        "name": "Cachaça",
        "amount": "2 oz. (60 ml / 4 tbsp.)"
      }
    ],
    "method": "Add the sugar and the pieces of lime to the bottom of a small bowl. Muddle the lime, releasing the juices, then add the berries.\nMuddle some more. Place a scoop of this mixture into an old-fashioned glass.\nAdd the cachaça and crushed ice and stir. Serve with a stirrer and a straw.",
    "glass": "Old-fashioned glass",
    "recipeSource": {
      "type": "user-supplied-photo",
      "filename": "IMG_8731.webp"
    }
  },
  "dear-john-collins": {
    "ingredients": [
      {
        "name": "Gin",
        "amount": "2 oz. (60 ml / 4 tbsp.)"
      },
      {
        "name": "Fresh lemon juice",
        "amount": "1 oz. (30 ml / 2 tbsp.)"
      },
      {
        "name": "Superfine (caster) sugar",
        "amount": "1 tsp."
      },
      {
        "name": "Angostura bitters (optional)",
        "amount": "1 dash"
      },
      {
        "name": "Soda water",
        "amount": "To top up"
      }
    ],
    "method": "Place the first four ingredients in an ice-filled highball glass, then stir to mix.\nFill up with soda water.\nStir gently to serve.",
    "glass": "Highball glass",
    "recipeSource": {
      "type": "user-provided-text"
    }
  }
};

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
  ...entry, index, collection: 'book', catalogId: entry.id, aliases: [], notes: '', ingredients: [], method: '', glass: '',
  song: { title: SOUNDTRACKS[entry.id][0], artist: 'Taylor Swift', album: SOUNDTRACKS[entry.id][1], url: SOUNDTRACKS[entry.id][3]||'', youtubeUrl: 'https://www.youtube.com/watch?v='+SOUNDTRACKS[entry.id][2], suggested: true }, confirmed: false,
  ...(RECIPE_DETAILS[entry.id]||{}),
  titleSource: PUBLISHER_IDS.has(entry.id) ? BOOK.source : BOOK.catalogSource,
  pageSource: BOOK.catalogSource
}));
