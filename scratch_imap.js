const { ImapFlow } = require('imapflow');

async function test() {
  const client = new ImapFlow({
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: {
      user: 'merjaprince1020@gmail.com',
      pass: 'txbi pghx mjgx bhmk' // from .env.local
    },
    logger: false
  });

  try {
    await client.connect();
    console.log("IMAP Connection successful!");
    
    let lock = await client.getMailboxLock('INBOX');
    try {
      console.log("Mailbox selected");
      const searchCriteria = { unseen: true };
      let count = 0;
      for await (let msg of client.fetch(searchCriteria, { envelope: true })) {
        console.log("Unseen email found:", msg.envelope.subject);
        count++;
      }
      console.log("Total unseen:", count);
    } finally {
      lock.release();
    }
  } catch (err) {
    console.error("IMAP Error:", err);
  } finally {
    await client.logout();
  }
}

test();
