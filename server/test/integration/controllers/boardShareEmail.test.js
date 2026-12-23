// The email a user gets when a board is shared with them.

const { expect } = require('chai');

const BASE_URL = 'http://localhost:1337';

describe('board share email', () => {
  const ACTOR_ID = '4300001';
  const RECIPIENT_ID = '4300002';
  const USER_IDS = [ACTOR_ID, RECIPIENT_ID];

  const PROJECT_ID = '4300010';
  const BOARD_ID = '4300011';

  const BOARD_NAME = 'R&D <Team>';
  const ACTOR_NAME = 'Ann <b>Actor</b>';

  let token;
  let sentEmails;
  let smtp;
  let originalIsActive;
  let originalGetTransporter;

  const share = async () => {
    const response = await fetch(`${BASE_URL}/api/boards/${BOARD_ID}/memberships`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: RECIPIENT_ID, role: 'viewer' }),
    });
    expect(response.status).to.equal(200);

    for (let attempt = 0; attempt < 50 && sentEmails.length < 1; attempt += 1) {
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => {
        setTimeout(resolve, 20);
      });
    }

    expect(sentEmails).to.have.lengthOf(1);

    return sentEmails[0];
  };

  before(async () => {
    await User.createEach(
      USER_IDS.map((id) => ({
        id,
        email: `board-share-${id}@example.net`,
        password: 'board-share-password-1',
        name: id === ACTOR_ID ? ACTOR_NAME : `User ${id}`,
        isAdmin: false,
      })),
    );

    const jwt = sails.helpers.utils.createJwtToken(ACTOR_ID);
    await Session.create({
      accessToken: jwt.token,
      httpOnlyToken: null,
      userId: ACTOR_ID,
      remoteAddress: '127.0.0.1',
    });
    token = jwt.token;

    await Project.create({ id: PROJECT_ID, name: 'Share Project' });
    await Board.create({
      id: BOARD_ID,
      projectId: PROJECT_ID,
      name: BOARD_NAME,
      position: 65535,
      isPublic: false,
    });
  });

  beforeEach(async () => {
    sentEmails = [];
    ({ smtp } = sails.hooks);
    originalIsActive = smtp.isActive;
    originalGetTransporter = smtp.getTransporter;

    smtp.isActive = () => true;
    smtp.getTransporter = () => ({
      sendMail: async (email) => {
        sentEmails.push(email);
        return { messageId: 'test' };
      },
    });

    await BoardMembership.create({
      id: '4300020',
      boardId: BOARD_ID,
      userId: ACTOR_ID,
      role: 'editor',
    });
  });

  afterEach(async () => {
    smtp.isActive = originalIsActive;
    smtp.getTransporter = originalGetTransporter;

    await BoardMembership.destroy({ boardId: BOARD_ID });
    await User.updateOne({ id: RECIPIENT_ID }).set({ language: null });
  });

  after(async () => {
    await Promise.all([
      User.destroy(USER_IDS),
      Session.destroy({ userId: USER_IDS }),
      Project.destroy(PROJECT_ID),
      Board.destroy(BOARD_ID),
      BoardMembership.destroy({ boardId: BOARD_ID }),
    ]);
  });

  it('is in English for a user without a language, with a link to the board', async () => {
    const email = await share();

    expect(email.subject).to.equal(`New board shared: ${BOARD_NAME}`);
    expect(email.html).to.include('<html lang="en">');
    expect(email.html).to.include(`href="${BASE_URL}/boards/${BOARD_ID}"`);
    expect(email.html).to.include('Open board');
    expect(email.text).to.include(`Open board [${BASE_URL}/boards/${BOARD_ID}]`);
  });

  it('is in the language of the recipient', async () => {
    await User.updateOne({ id: RECIPIENT_ID }).set({ language: 'nl-NL' });

    const email = await share();

    expect(email.subject).to.equal(`Nieuw bord gedeeld: ${BOARD_NAME}`);
    expect(email.html).to.include('<html lang="nl">');
    expect(email.text).to.include('Bord openen [');
  });

  it('escapes the names in the html and keeps them as typed in the plain text', async () => {
    const email = await share();

    expect(email.html).to.include('Ann &lt;b&gt;Actor&lt;/b&gt;');
    expect(email.html).to.include('<strong>R&amp;D &lt;Team&gt;</strong>');
    expect(email.html).not.to.include('<b>Actor</b>');
    expect(email.text).to.include('Ann <b>Actor</b> (board-share-4300001@example.net)');
    expect(email.text).to.include('R&D <Team>');
  });

  it('still adds the member when the email cannot be built', async () => {
    const original = sails.helpers.utils.buildEmailHtml;
    sails.helpers.utils.buildEmailHtml = {
      with: () => {
        throw new Error('template broke');
      },
    };

    try {
      const response = await fetch(`${BASE_URL}/api/boards/${BOARD_ID}/memberships`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: RECIPIENT_ID, role: 'viewer' }),
      });

      expect(response.status).to.equal(200);
    } finally {
      sails.helpers.utils.buildEmailHtml = original;
    }

    expect(sentEmails).to.have.lengthOf(0);
    expect(await BoardMembership.count({ boardId: BOARD_ID, userId: RECIPIENT_ID })).to.equal(1);
  });
});
