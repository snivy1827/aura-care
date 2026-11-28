import { config } from "./config.mjs";
import { openStore, validPassword } from "./store.mjs";
const [action, username, hospital = "qingchuan", persona = "nurse"] =
  process.argv.slice(2);
async function secret(prompt) {
  if (!process.stdin.isTTY)
    throw new Error("Use an interactive terminal to enter a password");
  process.stdout.write(prompt);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.setEncoding("utf8");
  return new Promise((resolve, reject) => {
    let value = "";
    const done = () => {
      process.stdin.off("data", listener);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
    };
    const listener = (chunk) => {
      for (const c of chunk) {
        if (c === "\u0003") {
          done();
          reject(new Error("Cancelled"));
          return;
        }
        if (c === "\r" || c === "\n") {
          done();
          resolve(value);
          return;
        }
        if (c === "\u007f" || c === "\b") {
          value = [...value].slice(0, -1).join("");
        } else if (c >= " ") value += c;
      }
    };
    process.stdin.on("data", listener);
  });
}
let store;
try {
  if (action === "init") {
    config({ initialize: true });
    console.log(
      "Initialized private local storage. No account/default password created. See docs/ACCOUNT-SERVER.md for production key management.",
    );
  } else if (action === "add-user" || action === "reset-password") {
    const first = await secret("New password (15–128 characters, hidden): "),
      second = await secret("Repeat password (hidden): ");
    if (!validPassword(first) || first !== second)
      throw new Error("Passwords must match and contain 15–128 characters");
    store = openStore(config());
    if (action === "reset-password") {
      if (!(await store.resetPassword(username, first))) throw new Error();
      console.log("Password reset; all sessions for this account revoked.");
    } else {
      const user = await store.addUser(username, first, hospital, persona);
      console.log(
        `Created ${user.username} in ${user.hospital}/${user.persona}.`,
      );
    }
  } else
    throw new Error(
      "Usage: node server/manage.mjs init | add-user USERNAME HOSPITAL_ID nurse|admin | reset-password USERNAME",
    );
} catch {
  console.error(
    "Account setup failed. Check command, uniqueness, storage initialization and matching 15–128 character passwords. No password was logged.",
  );
  process.exitCode = 1;
} finally {
  store?.close();
}
