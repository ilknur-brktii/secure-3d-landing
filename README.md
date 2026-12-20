# secure-3d-landing

[![deploy](https://github.com/ilknur-brktii/secure-3d-landing/actions/workflows/pages.yml/badge.svg)](https://github.com/ilknur-brktii/secure-3d-landing/actions/workflows/pages.yml)

A 3D product landing page built with **Three.js** and **GSAP ScrollTrigger**, set up to pass a
security audit with no findings at all.

**[Live demo →](https://ilknur-brktii.github.io/secure-3d-landing/)**

![Hero section](docs/hero.jpg)

Most 3D and animation-heavy sites load scripts from several CDNs, use inline scripts and styles, and
end up with no Content-Security-Policy, because adding one later breaks everything. This project
starts from the opposite end: the strict policy comes first, and the 3D work has to fit inside it.

*Nova Ring is a made-up product. The page is a portfolio demo.*

## What's in it

- **Real-time 3D**: a ring modelled in code (a lathe of a rounded profile), physically based metal
  materials, environment lighting, emissive sensors and a particle field.
- **Scroll storytelling**: GSAP ScrollTrigger moves and turns the ring through six sections.
- **Interactive finishes**: titanium, gold and stealth, blended smoothly on the live material.
- **Responsive**: on phones the ring sits small above the text.
- **Accessible**: honours `prefers-reduced-motion`, the content is readable without JavaScript, and
  the finish picker is a labelled radio group with visible focus.
- **Graceful fallback**: without WebGL the page shows a pre-rendered image instead of a blank canvas.
- **Light on the device**: the animation loop pauses when the tab is hidden, and the pixel ratio is capped at 2.

![Finish picker](docs/finishes.jpg)

## Security

| Measure | How |
|---|---|
| Strict CSP | `default-src 'self'`, no `unsafe-inline`, no `unsafe-eval`, `object-src 'none'`, `frame-ancestors 'none'` |
| No third-party scripts | Three.js and GSAP are bundled by esbuild and served from the same origin, so there is no CDN to compromise and no SRI hashes to maintain |
| No inline code | One JS file and one CSS file. Animations change styles through the CSSOM, which CSP allows |
| Transport | HSTS for one year, including subdomains |
| Other headers | `X-Frame-Options: DENY`, `nosniff`, strict Referrer-Policy, a Permissions-Policy that switches off camera, microphone, location, payment and USB, and `Cross-Origin-Opener-Policy` |
| Disclosure | `/.well-known/security.txt` |
| Caching | Hashed assets are cached for one year as immutable |

The same policy ships for every common host:

| Host | File |
|---|---|
| Netlify, Cloudflare Pages | `public/_headers` (copied to `dist/`) |
| Vercel | `public/vercel.json` |
| nginx | `security/nginx.conf` + `security/security-headers.conf` |

The nginx example works around a classic trap. nginx drops inherited `add_header` lines in any block
that sets its own, so the security headers are included again in the `/assets/` location.

### Audit result

Scanned with [site-audit](https://github.com/ilknur-brktii/site-audit), served locally with the
production headers:

![site-audit: grade A, 100/100](docs/audit.png)

The certificate check was skipped in this local run because a self-signed certificate is used. On a
real host with a Let's Encrypt certificate that check passes too.

> **About the live demo:** GitHub Pages cannot send custom headers, so the demo there only has the
> `<meta>` CSP fallback and will not score an A. Deploy `dist/` to Netlify, Cloudflare Pages or
> Vercel (or use the nginx config) to get the full set of headers.

## Run it

```bash
npm install
npm run build        # bundles src/ into dist/
npm run serve        # serves dist/ with the production headers on http://127.0.0.1:8080
npm run dev          # rebuilds on every change
```

To check the security score yourself:

```bash
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=localhost -keyout k.pem -out c.pem
python3 serve.py --port 8443 --cert c.pem --key k.pem
pip install git+https://github.com/ilknur-brktii/site-audit
site-audit https://localhost:8443 --no-tls --no-dns
```

## Project layout

```
src/index.html     markup, no inline scripts or styles
src/styles.css
src/main.js        scroll timeline, finish picker, fallbacks
src/scene.js       Three.js scene: ring, materials, lights, particles
public/            static files copied as-is (_headers, vercel.json, security.txt, poster)
security/          nginx configuration
serve.py           local server that applies dist/_headers
build.mjs          esbuild bundling
```

## License

The code in this repository is MIT licensed. Three.js is MIT licensed. GSAP is used under its
[standard no-charge license](https://gsap.com/standard-license).

---

I build fast, secure 3D websites. Reach out on [Fiverr](https://www.fiverr.com/lknurbereket).
