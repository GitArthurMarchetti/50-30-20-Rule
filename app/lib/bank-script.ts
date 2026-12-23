/**
 * The Google Apps Script that sends the Scotiabank emails to Gold Rule. It sends the last days every
 * time, the oldest first, because the server ignores what it already has. A day that failed is sent
 * again on the next run.
 */
export function getBankScript(origin: string, startDay: string): string {
  return `const URL = "${origin}/api/capture/bank";
const START_DAY = "${startDay}";
const SENDER = "infoalerts@scotiabank.com";

// Run this one once. It sends the emails now and then every morning.
function start() {
  ScriptApp.getProjectTriggers().forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  ScriptApp.newTrigger("sendBankEmails").timeBased().everyDays(1).atHour(8).create();
  sendBankEmails();
}

function sendBankEmails() {
  const key = PropertiesService.getScriptProperties().getProperty("CAPTURE_KEY");
  if (!key) throw new Error("Add CAPTURE_KEY in Project Settings, Script Properties.");

  const emails = GmailApp.search("from:" + SENDER + " newer_than:10d", 0, 100)
    .flatMap((thread) => thread.getMessages())
    .filter((message) => message.getFrom().includes(SENDER))
    .map((message) => ({
      date: message.getDate(),
      day: getDay(message.getDate()),
      text: message.getPlainBody().replace(/[\\s*]+/g, " "),
    }))
    .filter(({ day }) => day >= START_DAY)
    .sort((a, b) => a.date - b.date);

  const balances = {};
  emails.forEach(({ day, text }) => {
    const found = text.match(/The balance for account ([\\d ]+) is (-?\\$ ?-?[\\d,]+\\.\\d{2})/);
    if (found) balances[day + getAccount(found[1])] = Number(found[2].replace(/[^\\d.-]/g, ""));
  });

  emails.forEach(({ date, day, text }) => {
    const lists = text.matchAll(/last 5 transactions on account ([\\d ]+) are:(.*?)For more information/g);
    for (const [, number, movements] of lists) {
      const account = getAccount(number);
      const response = UrlFetchApp.fetch(URL, {
        method: "post",
        contentType: "application/json",
        headers: { Authorization: "Bearer " + key.replace(/^Bearer\\s+/i, "").trim() },
        payload: JSON.stringify({
          account,
          receivedAt: date.toISOString(),
          movements: movements.trim(),
          balance: balances[day + account] ?? null,
        }),
      });
      console.log(day + ": " + response.getContentText());
    }
  });
}

function getDay(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function getAccount(number) {
  return number.replace(/\\D/g, "").slice(-4);
}
`;
}
