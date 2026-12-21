const { expect } = require('chai');
const _ = require('lodash');

const { htmlToText } = require('../../utils/html-to-text');

describe('htmlToText', () => {
  it('turns paragraphs into blank-line separated text and drops tags', () => {
    expect(htmlToText('<p>Anna moved <strong>Card</strong>.</p><p>Second</p>')).to.equal(
      'Anna moved Card.\n\nSecond',
    );
  });

  it('turns <br> into a line break', () => {
    expect(htmlToText('one<br>two<br />three')).to.equal('one\ntwo\nthree');
  });

  it('keeps the blank lines a user typed in a comment', () => {
    expect(htmlToText('<p>a<br><br><br>b</p>')).to.equal('a\n\n\nb');
  });

  it('decodes the entities that _.escape produces', () => {
    expect(htmlToText(_.escape(`Tom & "Jerry" <it's>`))).to.equal(`Tom & "Jerry" <it's>`);
  });

  it('keeps an escaped tag in a name as text instead of removing it', () => {
    expect(htmlToText(`<strong>${_.escape('<b>Card</b>')}</strong>`)).to.equal('<b>Card</b>');
  });

  it('does not decode twice', () => {
    expect(htmlToText('&amp;lt;')).to.equal('&lt;');
  });
});
