# Smart_Station_FrontEnd

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

## Journey API

Journey submissions are sent to the backend using the shared Axios client:

```http
POST /api/journeys
```

Before saving, the frontend asks the backend for a Rejseplanen-style plan:

```http
POST /api/journeys/plan
```

The current backend uses a dummy planner. It can later be replaced by the real
Rejseplanen client without changing the frontend endpoint.

Set `VITE_API_URL` in `.env.local` when the backend URL differs from
`http://localhost:5143/api`. Restart Vite after changing environment values.
The backend owns any subsequent communication with the Raspberry Pi.
