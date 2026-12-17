const { expect } = require('chai');
const defaultTheme = require('../../config/default-theme.json');

describe('default theme', () => {
  // Every locale falls back to `default`, so a non-empty list anywhere brings back the support
  // button, which only shows when there is a real link behind it.
  it('does not ship support button items', () => {
    Object.values(defaultTheme.feedback || {}).forEach((localeFeedback) => {
      expect(localeFeedback.items || []).to.have.lengthOf(0);
    });
  });
});
