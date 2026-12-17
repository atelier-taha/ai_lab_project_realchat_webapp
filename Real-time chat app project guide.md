# Real-time chat app: project guide

Dec 17, 2026 · @Taha

## What we are building

We are building a chat website like Slack, where people sign up, join channels and message each other live. It is Project 4 from the course handout, worth 15 marks, and we have 2 weeks.

A user should be able to:

- Sign up, log in, edit their profile and see who is online
- Chat in public channels, private channels and direct messages
- See new messages instantly and see when someone is typing
- Scroll through old messages, search them, edit them and delete them
- Send files and images
- See unread counts and get notifications

The **challenge part** (compulsory) has three things: send a message live to many users in the right room, reconnect properly if the connection drops, and keep messages in the correct order.

## How it works

React shows the screens, FastAPI does all the logic, and PostgreSQL stores the data.

| Part | Tool | Its job |
| --- | --- | --- |
| Frontend | React, Vite, Tailwind | Everything the user sees and clicks |
| Backend | Python, FastAPI | Login, permissions, channels, messages |
| Live connection | FastAPI WebSockets | Keeps a connection open so messages arrive without refreshing |
| Database | PostgreSQL, SQLAlchemy | Saves users, channels, messages and files info |
| Login | JWT + hashed passwords | Proves who the user is on every request |
| Testing | pytest | Checks that the main logic works |

Example: Ali sends “hello” in the #python channel.

1. React sends the message to FastAPI over the WebSocket.
2. FastAPI checks that Ali is logged in and is a member of #python.
3. It saves the message in the database, which gives it an ID number. That number decides the order.
4. It sends the message to everyone connected to the #python room.
5. Their React apps show it on screen right away.
6. If Sara was offline, her app asks for all messages after the last ID she has when she reconnects.

## Database and folders

We need at least 5 related tables, and we will have 6.

| Table | What it stores | Owner |
| --- | --- | --- |
| `users` | Name, email, hashed password, role | Member 2 |
| `channels` | Channel name, public / private / DM | Member 2 |
| `channel_members` | Which user is in which channel | Member 2 |
| `messages` | Text, sender, channel, time, edited or deleted | Taha |
| `attachments` | File name, path, the message it belongs to | Member 3 |
| `read_receipts` | Last message each user has read in each channel | Member 3 |

A DM is just a private channel with 2 members.

The handout requires separate folders, so the repo will look like this:

```
chat-app/
  backend/
    app/
      routes/      # API endpoints and WebSocket endpoint
      services/    # business logic
      models/      # database tables
      utils/       # helpers, logging, config
    tests/         # pytest tests
    seed.py        # demo users and data
    requirements.txt
    .env.example
  frontend/
    src/
      pages/
      components/
      api/
  README.md
```

## Member 1: Taha (real-time chat, )

Taha builds the core of the app, including the challenge part.

- [ ] Create the GitHub repo, folder structure and database connection
- [ ] Build the WebSocket endpoint
- [ ] Build room management, so a message only goes to members of that channel
- [ ] Save messages and load old ones with pagination
- [ ] Edit and delete messages
- [ ] Handle reconnects and fetch missed messages in the right order
- [ ] Add typing indicators and online / offline status
- [ ] Build the main chat screen in React
- [ ] Write at least 4 tests (ordering, rooms, reconnect)
- [ ] Review and merge everyone’s pull requests

**Done when:** two browsers can chat live, and after the server restarts both get their missed messages in order.

**Learn for the viva:** how a WebSocket differs from a normal API call, what a room is, how reconnect works.

## Member 2 (users and channels,)

Member 2 decides who can enter the app and which channels they can see. Login must be working by Day 4, because the live chat needs it.

- [ ] Create the `users`, `channels` and `channel_members` tables
- [ ] Build register and login APIs with hashed passwords and JWT
- [ ] Add two roles: admin and user
- [ ] Build APIs to create, join and leave channels
- [ ] Block non-members from private channels and DMs
- [ ] Build the React pages: signup, login, profile, channel list, create channel
- [ ] Write the seed script with demo users, channels and messages
- [ ] Write at least 3 tests (wrong password, duplicate email, private channel access)

**Done when:** a new user can sign up, log in and join a public channel, but cannot open a private channel they are not in.

**Learn for the viva:** why we hash passwords, what a JWT is, how roles and permissions are checked.

## Member 3 (files, search, notifications)

Member 3 builds the features that sit on top of the chat once basic messaging works.

- [ ] Create the `attachments` and `read_receipts` tables
- [ ] Build file and image upload, with a size limit and allowed file types
- [ ] Show image previews and file download links in the chat
- [ ] Build message search, only inside channels the user can see
- [ ] Build unread counters for each channel
- [ ] Build a basic notification bell for new DMs and mentions
- [ ] Write at least 3 tests (file validation, search, unread count)
- [ ] Write the README: setup steps, demo logins, who built what

**Done when:** a user can send an image, find an old message by searching, and see a red unread number that clears when they open the channel.

**Learn for the viva:** how a file travels from the browser to the server, how search queries the database, how unread messages are counted.

## Timeline and rules

Basic features must work by Day 7, because the instructor may check our repo that day.

| Days | Taha | Member 2 | Member 3 |
| --- | --- | --- | --- |
| 1 to 2 | Repo, skeleton, database plan | User and channel tables | File and read receipt tables |
| 3 to 7 | WebSockets, rooms, messages | Login by Day 4, then channels | Uploads, search |
| 8 to 12 | Reconnect, ordering, typing, presence | Roles, profile, connect frontend | Unread counts, notifications |
| 13 to 14 | Bug fixes, merging | Seed script, demo practice | README, demo practice |

### GitHub rules

- Each member makes at least 8 meaningful commits from their own account.
- Work on your own branch and merge through a pull request. We need at least 3 merged.
- Never push the `.env` file, passwords or API keys. Marks are cut for this.

### Viva

The viva is 4 of the 15 marks and is marked individually. You may be asked to explain a random module, fix a bug or add a small feature live, so read the other members’ code too. On Day 12, each of us will explain our part to the other two.

### Before we submit

- [ ] All required features work in the demo
- [ ] At least 10 pytest tests pass
- [ ] The project runs on a fresh laptop using only the README steps
- [ ] The seed script fills enough data to show every feature
- [ ] README has demo logins and who built which part
- [ ] Repo link is submitted and the instructor has access
- [ ] Everyone can explain the full message flow from “How it works”
