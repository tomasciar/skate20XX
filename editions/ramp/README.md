# Ramp edition

The invitation build opens in New York City with Tony Stock and the Ramp Yellow deck. Bam Margera, Eric Glyman and Veeral Patel are selectable in the Rider menu. Beat Eric’s time is a fictional 250 m time trial. The clock runs during play and Tab starts another attempt.

## Play locally

Run `npm run dev` from the game repository and open `/ramp/` on the printed URL. For a local production preview on port 8787, use `npm run preview:ramp`. Run `npm run test:ramp` to exercise the guest edition.

## Host both games on one site

Run these commands from the game checkout with your Cloudflare account selected.

```sh
npm run build
npx wrangler deploy
```

The main build writes the regular game to `dist/` and the guest game to `dist/ramp/`. Share the deployed site’s `/ramp/` URL with the hiring team. The regular game's menu keeps its usual roster. Existing scripts that run `npm run build:ramp` can still read the combined build from `.local/dist-ramp/`.

The deck uses Ramp’s black logomark from the [dashboard-icons vector](https://github.com/homarr-labs/dashboard-icons/blob/main/svg/ramp.svg). Both faces use the solar yellow finish.

The rooftop posters reinterpret the “Modern finance runs on Ramp” subway campaign, Colossal’s Manhattan wrecking-ball mural, and the Tony Stock trading floor. Case File 900 comes from the campaign’s safe house. [Subway campaign](https://www.linkedin.com/posts/karina-armstrong_modern-finance-runs-on-ramp-moved-to-activity-7161733280197767168-m0HY) · [Treasury mural](https://www.colossalmedia.com/case-studies/ramp) · [Tony Stock](https://tonystockprotrader.com/)
