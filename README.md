# Free Fire File Vault

Bghit maw9i3 nrf3 fih milfat dyali li saybthom ana, mt3l9in b Free Fire.
- Sf7a raisiya fiha 4 jihat: 3D, Aim Drag, OBB, More.
- Kol jiha fiha lista dyal lmilfat: smiya, tswira, wasf sghir, l7ajm, w 3adad tcharji.
- Zzowar ma kay7tajoch 7sab.
- Mli zzayer idghat 3la «Tcharji», khasso ichouf ichhar darori; zzer dyal tcharji kayb9a m9foul 7tta ikml l'ichhar, 3ad ibda tnzil.
- Lou7at t7kkom dyali bo7di (b 7sab): nrf3 milf, nkhtar jiha, nzid smiya w tswira, nbddel, nms7, w nchouf ch7al tcharja kol milf.
- Chr7 liya ach mn charika dyal ichharat kat9bel «chouf l'ichhar 9bel tcharji» w kifach nsjjel 3ndha.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://free-fire-file-vault.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/57b6ca59-4514-40b6-9a2d-2d839da52842).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### Environment variables

Copy `.env.example` to `.env.local` and fill in the values:

| Name | Used by | Notes |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser | Public values, safe to ship |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Server | Visitor reads and signed links |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Bypasses row-level security. Never expose it to the browser |
| `LOVABLE_CRON_SECRET` | Server only | Protects cron routes. Previous value kept in `LOVABLE_CRON_SECRET_PREVIOUS` during rotation |

### Checks

```sh
npm run typecheck   # TypeScript
npm run lint        # ESLint + Prettier
npm test            # Vitest
npm run build       # Production build
```

CI (`.github/workflows/ci.yml`) runs all four on every push and pull request.

The repository has two lockfiles, `package-lock.json` (used by CI) and `bun.lock`. Use npm so that installs match CI.

Generated files (`src/integrations/supabase/types.ts`, `client.server.ts`, `cloud-audience.ts`, `cron-auth.ts`) are excluded from lint and formatting. Change them through the generator, not by hand.

