export const BOOK = {
  title: 'Shake It Up',
  subtitle: 'Delicious cocktails inspired by the music of Taylor Swift',
  publisher: 'Welbeck',
  isbn: '9781035419869',
  total: 65,
  source: 'https://www.hachette.co.uk/titles/none/shake-it-up/9781035419869/'
};

// The publisher confirms these titles, but does not supply their recipes or
// suggested listening. Deliberately leave those fields empty until transcribed.
export const CATALOG = [
  ['lemon-drop-on-my-guitar', 'Lemon Drop on My Guitar'],
  ['fiftini', 'Fiftini'],
  ['bitter-than-revenge', 'Bitter Than Revenge'],
  ['be-gin-again', 'Be-Gin Again'],
  ['new-rum-antics', 'New Rum-antics'],
  ['king-of-my-bar-cart', 'King of My Bar Cart'],
  ['me-jito', 'ME!jito'],
  ['the-last-great-american-daiquiri', 'The Last Great American Daiquiri'],
  ['fizz-the-damn-season', 'Fizz The Damn Season'],
  ['lavender-hazy', 'Lavender Hazy']
].map(([id, name], index) => ({
  id, name, index, page: '', ingredients: [], method: '', glass: '',
  song: { title: '', album: '', url: '', youtubeUrl: '' }, confirmed: false,
  titleSource: BOOK.source
}));
