// Search that works directly on the official Uthmani text, with everyday spelling in the query.
// ~ = small alef, H = any hamza, w/y = small waw/yeh, S = sad with a small seen
const MushafSearch = {
  key(t) {
    return t.replace(/[\u06dd\u0660-\u0669\u06de\u06e9]/g, '')
      .replace(/ص[\u064b-\u0652]*[\u06dc\u06e3][\u064b-\u0652\u06e1]*/g, 'S')
      .replace(/و\u0670/g, '~')
      .replace(/ى\u0670(?=[\u064b-\u065f\u06d6-\u06ed]*[\u0621-\u064a])/g, '~')
      .replace(/[أإؤئء\u0654\u0655]/g, 'H').replace(/ٱ/g, 'ا').replace(/\u0670/g, '~')
      .replace(/\u06e5/g, 'w').replace(/\u06e6/g, 'y').replace(/\u06e7/g, 'ي').replace(/\u06e8/g, 'ن')
      .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\u00a0/g, ' ')
      .replace(/[^\u0621-\u063a\u0641-\u064a~HwyS ]/g, '').replace(/ +/g, ' ').trim();
  },
  pattern(q) {
    q = q.replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u08f0-\u08f2]/g, '').replace(/ٱ/g, 'ا')
      .replace(/[^\u0621-\u064a ]/g, ' ').replace(/ +/g, ' ').trim();
    if (q.replace(/ /g, '').length < 2) return null;
    let r = '';
    for (let i = 0; i < q.length; i++) {
      const c = q[i], last = i === q.length - 1 || q[i + 1] === ' ';
      if (c === ' ') r += '[~اwy]* ?';
      else if (c === 'ل' && q[i + 1] === 'ل') { r += 'لل?'; i++; }
      else if (c === 'آ') r += '(?:H[ا~]?|[ا~])';
      else if (c === 'ا') r += '(?:H?[ا~]|H)';
      else if (/[أإؤئء]/.test(c)) r += '[Hا]';
      else if (c === 'ى') r += '[يyا~]';
      else if (c === 'ي') r += '[يyH]';
      else if (c === 'و') r += '[وwH]';
      else if (c === 'ة') r += '[هت]';
      else if (c === 'س') r += '[سS]';
      else if (c === 'ص') r += '[صS]';
      else r += c;
      if (c !== ' ' && !last) r += '[~wy]?';
    }
    return new RegExp(r);
  }
};
if (typeof module !== 'undefined') module.exports = MushafSearch;
