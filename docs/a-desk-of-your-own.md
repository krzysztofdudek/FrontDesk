# A desk of your own

This guide goes from a clone to the first consent that an agent uses. There are two ways:

- **With a server.** The desk runs on a computer that is always on, and you answer on your phone. Follow the steps from 1 to 9.
- **On one computer alone.** You answer in a browser of the computer where your agents work. You need no certificate, and no phone reaches the page. Do step 1 and go on at [One computer alone](#one-computer-alone).

Keep the desk in a private network. Nobody has built or tried it for the open internet.

**The page asks nobody who they are.** Whoever reaches its address sees the questions of every area, and what they answer there stands as the word of the person who runs the page. So nobody may be in the network of the desk who must not answer, programs included, but for the computers that the desk refuses ([below](#a-computer-that-must-not-see-the-page)).

Each computer needs Linux or macOS, git, and Node 24 or newer. With a server you also need:

- a private network in which your computers and your phone find the server by a name
- [Caddy](#3-put-a-web-server-in-front) on the server, for the certificate

The names here are invented: the server is `desk.hanna.example`, the network is `hanna.example`, and the page belongs to Hanna Wilk. Write your own in their place.

## 1. Install the program

Clone the repository on each computer, and install it out of its folder:

```
npm install -g .
```

You now have the commands `front-desk` and `front-desk-service`. Both point into this folder, so leave it where it is. When Node belongs to the system, the line needs `sudo`.

Take the same version on all computers.

## 2. Write the settings

Use the account in which your agents work. On the server type:

```
$ front-desk setup --desk https://desk.hanna.example --name Server
```

On the other computer type the same with its own name:

```
$ front-desk setup --desk https://desk.hanna.example --name Laptop
Made a key in ~/.oma/front-desk/data/computer/key, for this account alone.
~/.oma/front-desk/config/computer.json says now: this computer is "Laptop" in the area "Home", and its questions go to https://desk.hanna.example, the desk "desk".

Next, the same on every other computer where agents work, that of the desk too. Then, on that of the desk, with one --computer for each other one:
  front-desk setup <folder> --person <name> --computer "Laptop=BF1LtX1PQz1g…@Home"
On that of the desk itself leave its own out.
Changed: yes
```

The part from `--computer` on holds the public key of the laptop. Type it on the server, with a folder for the desk and your name:

```
$ front-desk setup ~/.oma/front-desk/data/desk --person "Hanna Wilk" --computer "Laptop=BF1LtX1PQz1g…@Home"
…/.oma/front-desk/data/desk/desk.json says now: the desk "desk" at https://desk.hanna.example listens on port 4600 of this computer and takes questions from Server, Laptop. Hanna Wilk runs the page.
Changed: yes
```

It then lists what is left to do, and the next steps say how.

- The desk has its name from the first part of the address. For another name add `--called` with it to the first line on every computer.
- When another program has the port 4600, add `--port` with a free one to the line with your name, and write that port into the settings of the web server too.
- The same line typed again changes nothing. A line that says something else changes nothing either. With `--exactly` the settings of the desk say what the line says. To begin again, move `~/.oma/front-desk/config/computer.json` and the folder of the desk away.
- A computer may belong to another area, which learns nothing of yours. Add `--area` with its name to its first line, and the line that it prints for the server names it.

## 3. Put a web server in front

A phone needs an address with a certificate that it trusts. This is the whole `/etc/caddy/Caddyfile`:

```
desk.hanna.example {
	tls internal
	reverse_proxy 127.0.0.1:4600
}
```

The web server writes the address of each device at the end of the header `X-Forwarded-For`. Caddy does so by itself, and another web server has to be told. **Nothing else is served at the name and port of the desk, under no path,** for a browser takes whatever stands there for the page of the desk.

**With `tls internal` Caddy makes the certificate itself,** and every device has to trust Caddy first. After the start of Caddy its root lies on the server. When Caddy came as a package of Debian, this copies it to a place where every account can read it:

```
sudo install -m 644 /var/lib/caddy/.local/share/caddy/pki/authorities/local/root.crt /etc/front-desk-root.crt
```

- Copy that file to the same place on each other computer. On all of them put `export NODE_EXTRA_CA_CERTS=/etc/front-desk-root.crt` into the profile of the account in which your agents work, and open a new terminal.
- Install it on your phone as a root certificate that the phone trusts, and in each other browser that opens the page.

When you have a certificate for this name that your devices trust already, write `tls` with the paths of the certificate and of its key in place of `tls internal`. The account of Caddy has to be able to read both files. Then there is nothing to copy.

## 4. Start the desk and open the page

On the server:

```
$ front-desk-service ~/.oma/front-desk/data/desk
2026-12-28T05:51:21.531Z The desk "desk" is open at https://desk.hanna.example, on port 4600 of this computer.
```

Open `https://desk.hanna.example` on your phone, and the page is there. On an iPhone put it on the Home Screen first and open it there, or you get no notifications. Then press **Turn on notifications**.

## 5. Bring in the other computer

Start the service there, without a folder:

```
$ front-desk-service
2026-12-28T05:51:34.169Z No letters, or not all: T3 cannot be reached. This service finds no program t3 on its path, or cannot read ~/.t3/userdata.
```

It is all right on a computer without T3 Code. Answers then do not come into a thread by themselves, and your agent waits for each with `front-desk wait`.

## 6. Ask a first question

With one consent you try everything at once. On the laptop write a text into `hello.txt`, and this into `question.json`:

```json
{
  "kind": "consent",
  "project": "First try",
  "short": "A first try",
  "text": "Can this text go out?",
  "context": "This is a try. Nothing goes out.",
  "details": "The text lies in hello.txt.",
  "agree": "hello.txt",
  "to": "Nobody",
  "place": "Nowhere",
  "does": "Nothing happens after the yes."
}
```

```
$ front-desk ask question.json
1. Go on with what does not wait for it. The answer cannot come to you by itself here: front-desk wait 1
```

On your phone open the question and press **Agree and send**. Then:

```
$ front-desk wait 1
$ front-desk use 1 --for "a first try" --text hello.txt
YES. Hanna Wilk agreed 2026-12-28 05:52 UTC to exactly this text. Checked on this computer.
It answers question 1: A first try
It goes to Nobody: Nowhere
This counts once, and it was now. Afterwards: front-desk done 1, or with --unknown when nobody can tell whether it worked.
```

With this YES the certificate, the web server and the page all work.

## 7. Let the desk start by itself

Do this on each computer. First end the service in its terminal, for a second one beside it does nothing.

**Linux with systemd.** Write `/etc/systemd/system/front-desk.service` and put your own account in place of `hanna`:

```ini
[Unit]
Description=Front Desk
Wants=network-online.target
After=network-online.target

[Service]
User=hanna
WorkingDirectory=~
Environment=NODE_EXTRA_CA_CERTS=/etc/front-desk-root.crt
ExecStart=/usr/local/bin/front-desk-service .oma/front-desk/data/desk
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

`.oma/front-desk/data/desk` is the folder of the desk in the home of that account. On the other computer take that word away. A desk that lies in another folder, such as `~/desk`, stays there: name that one. `command -v front-desk-service` prints the path for `ExecStart`. When `node` or `t3` lies outside `/usr/bin` and `/usr/local/bin`, add a line `Environment=PATH=` with their folders.

```
sudo systemctl daemon-reload
sudo systemctl enable --now front-desk
journalctl -u front-desk
```

**macOS with launchd.** Write `~/Library/LaunchAgents/front-desk.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>front-desk</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/zsh</string>
    <string>-lc</string>
    <string>exec front-desk-service >> ~/Library/Logs/front-desk.log 2>&amp;1</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>ThrottleInterval</key>
  <integer>30</integer>
</dict>
</plist>
```

This is the one for a computer without the desk. Where the desk runs, write `front-desk-service ~/.oma/front-desk/data/desk`. It takes the path and `NODE_EXTRA_CA_CERTS` from `~/.zprofile`, and it runs while you are logged in.

```
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/front-desk.plist
```

## 8. Tell your agents

The plugin tells an agent when to ask you and how. In Claude Code, from the folder of step 1:

```
claude plugin marketplace add ./
claude plugin install front-desk@front-desk-marketplace
```

## 9. Talk with a coordinator, when you use T3 Code

One thread of T3 Code can look after all your projects. Your page then opens on the talk with it: you write there, and its answers come back. Name that thread in both files, by its whole title. In `desk.json`, with the computer on which it lies:

```json
"areas": [{ "name": "Home", "first": 1, "coordinator": { "on": "Laptop", "title": "All projects lead" } }]
```

And in `computer.json` of that computer:

```json
"coordinator": "All projects lead"
```

Start the services again. `front-desk status` on that computer then has this line:

```
The page talks with the thread "All projects lead" on this computer.
```

What you type to it in T3 Code stands on the page too. The computer blacks out what looks like a password or a key before it sends anything to the desk.

## One computer alone

The page stands at `http://localhost` and a port. **Choose this way only for a computer that one person uses.** Anybody on that computer can open the page and answer. While the desk is off, any other account there could also show you a page of its own at this address.

Do step 1 here. Then take a port that nothing else uses, and not 4610, where the demo runs (`node sim/main.ts`, a page with invented projects to try):

```
$ front-desk setup --desk http://localhost:4710 --name Laptop
$ front-desk setup ~/.oma/front-desk/data/desk --person "Hanna Wilk"
$ front-desk-service ~/.oma/front-desk/data/desk
2026-12-28T05:50:20.193Z The desk "Laptop" is open at http://localhost:4710, on port 4710 of this computer.
```

Open `http://localhost:4710` in a browser of this computer, and go on with steps 6 to 9. The desk and the agents are on the same computer. In the file for systemd leave out the line with `NODE_EXTRA_CA_CERTS`.

What to keep in mind:

- **Let the desk start with the computer and stay on.** When the browser or the page says that nothing answers there, start the desk before you answer.
- **Never pass the port on to another computer,** with SSH for example.
- **Safari may show no notification** from this address. Take another browser then.

## A computer that must not see the page

One on which a client's work is done, for example. Name it in `desk.json` on the server by its address in the network, or by each of its addresses:

```json
"no_page_for": ["192.0.2.31", "2001:db8::31"]
```

Start the desk again. A browser of that computer then finds nothing at the address of the desk, as if no desk had ever been there. Its agents ask and get their answers as before: `front-desk status` there still says "The desk answers."

- A desk with several areas and no `"no_page_for"` opens its page for nobody. `[]` says that every computer may see it. `front-desk status` on the server says when this is what is in the way.
- `front-desk setup <folder> --person <name> --no-page-for <address>…` writes the list for you, and `--no-page-for nobody` writes `[]`. It adds addresses; with `--exactly` the list is what the line says.
- A container or a virtual machine without an address of its own comes under that of the computer on which it runs.
- A program on the computer of the desk can name any address, and it could read the files there too.

## When something goes wrong

`front-desk status` says where the questions of a computer go and what is in the way. **Without T3 Code two of its lines are all right:** that no answer comes into a thread, and that `computer.json` names no "lasting". Your agents fetch each answer with `front-desk wait`, and each question names its project, as the one in step 6 does.

| You see | What it is |
|---|---|
| `desk.json, line 6: "port" has to be …` | The desk names the first thing that is wrong, and its line. Mend it and start again. |
| `its certificate does not prove to this computer that it is the desk` | With `tls internal` this computer lacks the root of Caddy. Copy it as in step 3, and see that `NODE_EXTRA_CA_CERTS` is set in this terminal. |
| `Ignoring extra certs from /etc/front-desk-root.crt, load failed` | This account cannot read the file. Copy it again with the line from step 3. |
| "The page opens for nobody" | See [A computer that must not see the page](#a-computer-that-must-not-see-the-page). |
| An answer stays at "On its way" | Without T3 Code nobody brings it. `front-desk wait` fetches it, and then the page says "Arrived". |

## When another computer comes later

Do steps 1 and 2 on it, and give it Caddy's root as in step 3. The first line of `front-desk setup` prints its key. On the server type your line again, with this computer alone behind it:

```
$ front-desk setup ~/.oma/front-desk/data/desk --person "Hanna Wilk" --computer "Studio=BF1LtX1PQz1g…@Home"
…/.oma/front-desk/data/desk/desk.json has "Studio" now, in the area "Home". Nothing else in it was changed.
Start the desk again, for it reads this file only then.
Changed: yes
```

The computers that the line does not name stay. Start the desk again, and go on with step 5 on the new computer.

## Copy your desk

Everything that the desk keeps lies in one folder on one disk. Let another computer fetch a copy of it every day.

**First choose the computer.** It has to know the desk already, as in step 5. Whoever can open the copy reads every question of every area, so let the system there lock its disk. It should not share a disk with the server. Two virtual machines on one computer often do, and then one broken disk takes the desk and its copies.

1. Give this version to every computer, the server last, as under "When you update". An older one does not start with the settings below.
2. On the computer that keeps the copies, make a folder for them. The service must run under the account to which it belongs. On a disk that you plug in, make it inside that disk, such as `/srv/copies/front-desk` when the disk is `/srv/copies`. While the disk is out, that folder is missing, and nothing is written in its place.
3. Name the folder in `~/.oma/front-desk/config/computer.json` there, and start its service again:

```json
"copies": "/srv/copies/front-desk"
```

4. Name that computer in `desk.json` on the server, as it is called under `"computers"`, and start the desk again:

```json
"copies": "Studio"
```

Within ten minutes the first copy begins. Then see on the computer that keeps it whether it is there:

```
$ front-desk status
…
This computer keeps 1 copy of the desk "ask" in /srv/copies/front-desk. The last one is of 2026-12-28 00:03 UTC and was read back whole.
On a disk that knows no accounts, such as most sticks, everybody on this computer can read them.
```

Fourteen copies stay. When none holds, `front-desk status` ends with 5 on both computers and says why on that one, and after 50 hours without a good copy the page says it too.

**When you take lines out of a journal by hand,** no new copy holds, because one line is fewer than before. Move the older copies to another place, and the next one begins anew.

In no copy are the folder `secrets`, the web server with its certificate, and the start of the service.

**With one computer alone** end the service, copy the whole folder of the desk, `~/.oma/front-desk/data/desk`, to another disk, and start the service again. Keep the folder `secrets` in it, or the desk will not start on that copy. Such a copy is no way back: a yes that was taken back or used after it was made would count again.

**A program of your own** can make the copy instead. At the end of each try it writes the file `copied.json` into the folder of the desk, and `front-desk status` on the server goes by that. [The architecture](architecture.md#9-data) says under "What came of the last copy" in which order to copy and what stands in the file. Leave `"copies"` out of `desk.json` then.

## When the server is lost

A new computer can go on with the newest copy that another computer fetched.

1. Give the new computer the address of the desk, and install Front Desk as in step 1, in the version of the computer that kept the copies.
2. Put the web server in front, as in step 3. No copy holds its certificate. With `tls internal` Caddy makes a new root, and every computer and device has to trust that one.
3. Bring the whole folder of the copies there, such as on the disk on which it lies.
4. Type this with the name that the lost server had:

```
front-desk go-back /srv/copies/front-desk ~/.oma/front-desk/data/desk --name Server
```

5. Do what it prints under "Next". Above all, the old server never starts the desk with its disk again.
6. See that `"copies"` in `desk.json` names a computer that still exists. When the one that kept the copies is the server now, choose another as under [Copy your desk](#copy-your-desk), and start the desk again.

What came after the copy is lost. No answer that the copy held lets an agent act any more, so your agents ask those questions anew.

A computer that has asked this desk before has the files `~/.oma/front-desk/config/computer.json` and `~/.oma/front-desk/data/computer/key`. Before it can become the server, end its service and move both away.

## When you update

Type `git pull` in the folder of step 1 on every computer. Then start the services again, first on the other computers and last on the server.

---

Tried as written only in part. Not tried: macOS, where only the form of the launchd file was checked, a real phone with its notifications, Safari, and step 9 with a real T3 Code.
