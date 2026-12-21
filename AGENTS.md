<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Skills obligatoires

Avant toute génération ou modification d'interface, de route API ou de page publique, lire et appliquer les skills suivants :

- `.claude/skills/frontend-design/SKILL.md` (excellence UI/UX FailleLab : zéro dégradé, aplats nets #1769FF / #111827, hiérarchie typographique stricte, icônes Tabler, micro-interactions utiles, mode clair/sombre irréprochable)
- `.claude/skills/appsec-audit/SKILL.md` (blindage sécurité : secrets jamais exposés, montants Saspay côté serveur, webhook HMAC timingSafeEqual + idempotence, quotas Groq 5/jour FREE, balises `<user_code>`, Zod, en-têtes HTTP)
- `.claude/skills/seo-optimizer/SKILL.md` (SEO technique : metadata + canonical + OG par page publique, sitemap.ts dynamique, robots.ts, JSON-LD WebSite / Course / SoftwareApplication, sémantique HTML)
