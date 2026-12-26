# Hourglass

A mobile app that tracks events in gacha games, so you don't miss the ones about to end. It covers Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Wuthering Waves, Honkai Impact 3rd and Punishing: Gray Raven.

There's also a [web version](https://hourglass.gaborgabriel.com).

## Features

- **Current and upcoming events**, sorted by what ends first
- **Recurring events:** weekly and monthly resets and end-game modes, calculated in the app
- **Reminders** 3 days, 1 day and 2 hours before an event ends, set per game and event type. Events of one game that end together share a notification
- **Notification history**
- **Server regions:** Europe, America and Asia, each with its own reset time
- **Filters** by game, time left, type and dates, plus search
- **Themes:** light, dark, black, or the same as the phone
- **What's new:** a popup after each update, and the full history in the settings
- **Admin screens** for adding events and games, only after an admin login

## The project

| Repository | What it is |
|---|---|
| **Hourglass** (this one) | Mobile app |
| [Hourglass-API](https://github.com/Gaboruuu/Hourglass-API) | REST API, and the job that collects new events |
| [Hourglass-Web](https://github.com/Gaboruuu/Hourglass-Web) | Website |

```
Event pages ──► Sync job ──► API ──► Mobile app + website
```

## Built with

- React Native 0.76 and Expo SDK 52, in TypeScript
- React Navigation (drawer + stack)
- React Context for state, AsyncStorage for settings
- Expo Notifications for reminders, scheduled on the phone
- Expo SecureStore for the admin session
- Jest for tests, EAS Build for builds

## Structure

```
app/            Screens, and the navigation in _layout.tsx
components/     Cards, layout and UI parts
context/        Theme, user, region, events, filters and notification history
data/           API client, event store, reminders, recurring events, changelog
theme/          Colour palettes
utils/          Game names and icons, logging
assets/         Images and fonts
```

## Run it

```bash
npm install
npm start          # Expo development server
npm run android    # build and run on Android
npm run lint
npx jest           # tests, single run
```

The app uses the live API. The address is `API_URL` in `data/api.ts`.

## License

MIT, see [LICENSE](./LICENSE). Unofficial fan project, not affiliated with any game publisher. Game names and artwork belong to their owners.
