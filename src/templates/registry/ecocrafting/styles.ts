/**
 * Scoped CSS for the EcoCrafting certificate. The same markup (Certificate.tsx)
 * is used by the web page and the A4 print layout:
 *
 *  - Page:  portrait stack on phones, A4-proportioned one-screen layout on
 *           landscape screens (--u = min(1vw, 1.414vh)).
 *  - Print: always the landscape layout, sized from its own container width
 *           (--u = 1cqw) in the dashboard preview, and from the paper
 *           (--u = 2.97mm) when printed.
 */

const MEDIA = '/api/media/file'

export const ASSETS = {
  logo: `${MEDIA}/ecocrafting_logo.webp`,
  artwork: `${MEDIA}/ecocrafting_artwork.webp`,
  paper: `${MEDIA}/ecocrafting_paper.webp`,
  startOng: `${MEDIA}/ecocrafting_startong.webp`,
  aft: `${MEDIA}/ecocrafting_aft.webp`,
  kaufland: `${MEDIA}/ecocrafting_kaufland.webp`,
  alacrity: `${MEDIA}/ecocrafting_alacrity.webp`,
}

const FONTS = `
@font-face{font-family:"Lexend";font-style:normal;font-display:swap;font-weight:100 900;src:url(${MEDIA}/ecocrafting_lexend-latin-ext.woff2) format("woff2");unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:"Lexend";font-style:normal;font-display:swap;font-weight:100 900;src:url(${MEDIA}/ecocrafting_lexend-latin.woff2) format("woff2");unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
`

const BASE = `
.eco{--purple:#281464;--purple-2:#3B2A80;--muted:#4F447F;--green:#4CBF84;--green-ink:#1F7A4D;--band-deep:#2E8B5E;--orange:#FF8226;--paper-img:url(${ASSETS.paper});
  position:relative;font-family:"Lexend",system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--purple);line-height:1.5;
  background:#F7F7F5 var(--paper-img) center top/cover;-webkit-font-smoothing:antialiased;-webkit-print-color-adjust:exact;print-color-adjust:exact;
  display:flex;flex-direction:column;min-height:100svh;overflow:hidden}
.eco *,.eco *::before,.eco *::after{box-sizing:border-box}
:where(.eco) p{margin:0}
.eco img{display:block;max-width:100%}
.eco a{color:var(--purple)}
.eco-band{position:relative;flex:none;height:80px;display:flex;align-items:stretch;color:#fff;background-color:var(--band-deep);background-image:var(--paper-img);background-size:cover;background-blend-mode:multiply}
.eco-band__mark{flex:none;height:90%;width:auto;max-width:none;align-self:flex-end}
.eco-band__main{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:6px;padding:8px 12px;text-align:right}
.eco-band__label{font-size:11px;font-weight:700;line-height:1.25}
.eco-band__desc{display:none;font-size:10px;line-height:1.35;font-weight:500}
.eco-band__url{font-size:10px;font-weight:600}
.eco-band__url a{color:#fff;text-decoration:none}
.eco-band__logos{flex:none;display:flex;align-items:center;gap:10px}
.eco-band__logos .eco-aft{height:24px;width:auto}
.eco-band__logos .eco-kau{height:26px;width:auto}
.eco-body{flex:1;display:flex;flex-direction:column;align-items:center;text-align:center;padding:28px 20px;width:100%;max-width:640px;margin:0 auto}
.eco-col-art,.eco-col-main{display:contents}
.eco-logo{order:-2;width:min(88%,460px);height:auto}
.eco-art{order:-1;width:min(70%,340px);height:auto;margin-top:22px}
.eco-title{margin:24px 0 0;font-size:clamp(28px,8vw,40px);line-height:1.05;font-weight:800;letter-spacing:.08em;padding-left:.08em}
.eco-kicker{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:clamp(11px,3vw,14px);font-weight:700;letter-spacing:.3em;padding-left:.3em}
.eco-kicker::before,.eco-kicker::after{content:"";display:block;width:clamp(18px,5vw,30px);height:3px;border-radius:2px;background:var(--green)}
.eco-lead{margin-top:22px;font-size:14px;font-weight:500;color:var(--muted)}
.eco-name{margin-top:8px;font-size:clamp(26px,7.4vw,40px);line-height:1.15;font-weight:700;text-wrap:balance;max-width:100%;overflow-wrap:anywhere}
.eco-underline{display:block;width:min(80%,420px);height:3px;margin-top:10px;border-radius:2px;background:var(--orange)}
.eco-text{margin-top:18px;max-width:520px;font-size:15px;line-height:1.6;text-wrap:pretty}
.eco-text b{font-weight:700}
.eco-detail{margin-top:8px;max-width:520px;font-size:13px;line-height:1.55;color:var(--muted);text-wrap:pretty;white-space:pre-line;
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}
.eco-detail--criteria{font-size:12px;-webkit-line-clamp:3}
.eco-detail--criteria b{font-weight:700;color:var(--purple)}
.eco-foot{order:9;width:100%;margin-top:28px;display:grid;gap:24px 16px;align-items:center;grid-template-columns:1fr;justify-items:center}
.eco-sig{order:1;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}
.eco-sig__value{font-size:14px;font-weight:700;line-height:1.3}
.eco-sig__label{font-size:11px;font-weight:500;color:var(--muted)}
.eco-qr{order:2;display:flex;align-items:center;gap:14px;text-align:left}
.eco-qr__box{width:88px;aspect-ratio:1;flex:none;background:#fff;border-radius:10px;padding:7px;box-shadow:0 0 0 2px var(--purple)}
.eco-qr__box img{width:100%;height:100%}
.eco-qr__info{display:flex;flex-direction:column;align-items:flex-start;gap:5px}
.eco-qr__k{font-size:12px;font-weight:700;line-height:1.3}
.eco-qr__id{font-size:10.5px;color:var(--muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;overflow-wrap:anywhere}
.eco-status{display:inline-flex;align-items:center;gap:6px;padding:3px 10px 3px 8px;border-radius:999px;background:#E3F5EB;color:var(--green-ink);font-size:12px;font-weight:700;line-height:1.3;white-space:nowrap}
.eco-status__dot{width:7px;height:7px;border-radius:50%;background:var(--green);flex:none}
.eco-status[data-state="revoked"]{background:#FDECEC;color:#B71C1C}
.eco-status[data-state="revoked"] .eco-status__dot{background:#C62828}
.eco-status[data-state="expired"]{background:#FFF1E3;color:#A04A00}
.eco-status[data-state="expired"] .eco-status__dot{background:var(--orange)}
.eco-org{order:3;display:flex;align-items:center;gap:10px;text-align:left}
.eco-org img{width:40px;height:auto}
.eco-org__k{font-size:11px;color:var(--muted);font-weight:500}
.eco-org__n{font-size:14px;font-weight:700;line-height:1.3}
.eco-actions{width:100%;margin-top:24px}
.eco-actions__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%;max-width:360px;margin:0 auto}
.eco-actions__grid .btn{width:100%;padding-inline:8px;white-space:nowrap}
.eco-fineprint{order:12;margin-top:24px;max-width:460px;font-size:10px;line-height:1.45;color:var(--muted)}
.eco-fineprint a{color:var(--muted)}
@media (min-width:480px){
  .eco-band{height:100px}
  .eco-band__main{flex-direction:row;align-items:center;justify-content:space-between;padding:0 20px 0 14px;text-align:left}
  .eco-band__label{font-size:12px}
  .eco-band__url{font-size:11px;margin-top:3px}
  .eco-band__logos{gap:14px}.eco-band__logos .eco-aft{height:32px}.eco-band__logos .eco-kau{height:36px}
  .eco-body{padding:40px 32px}
}
@keyframes eco-enter{from{opacity:0}to{opacity:1}}
.eco--page .eco-body{animation:eco-enter .6s cubic-bezier(.2,.8,.2,1) both}
@media (prefers-reduced-motion:reduce){.eco--page .eco-body{animation:none}}
`

/**
 * Landscape (A4-proportioned) layout. `S` is the scope selector that switches
 * it on: `.eco--page` inside a media query for the web page, `.eco--print`
 * unconditionally for print.
 */
const landscape = (S: string) => `
${S} .eco-band{height:calc(var(--u)*8.6)}
${S} .eco-band__main{flex-direction:row;align-items:center;justify-content:space-between;gap:calc(var(--u)*3);padding:0 calc(var(--u)*3) 0 calc(var(--u)*2);text-align:left}
${S} .eco-band__label{font-size:calc(var(--u)*1.05)}
${S} .eco-band__desc{display:block;max-width:calc(var(--u)*50);margin-top:calc(var(--u)*.3);font-size:max(9px,calc(var(--u)*.82))}
${S} .eco-band__url{margin-top:calc(var(--u)*.3);font-size:max(9px,calc(var(--u)*.82))}
${S} .eco-band__logos{gap:calc(var(--u)*2)}
${S} .eco-band__logos .eco-aft{height:calc(var(--u)*3.4)}
${S} .eco-band__logos .eco-kau{height:calc(var(--u)*4.2)}
${S} .eco-body{display:grid;grid-template-columns:44fr 56fr;grid-template-rows:minmax(0,1fr) auto;grid-template-areas:"art main" "foot foot";max-width:calc(var(--u)*112);padding:calc(var(--u)*2.2) calc(var(--u)*3) calc(var(--u)*2.8);min-height:0}
${S} .eco-col-art{grid-area:art;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:0}
${S} .eco-col-main{grid-area:main;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;min-height:0}
${S} .eco-art{width:auto;height:calc(var(--u)*40);max-height:100%;max-width:100%;object-fit:contain;margin:0}
${S} .eco-org{grid-area:1/1;justify-self:start;gap:calc(var(--u)*.9)}
${S} .eco-org img{width:calc(var(--u)*3.2)}
${S} .eco-org__k{font-size:max(9px,calc(var(--u)*.82))}
${S} .eco-org__n{font-size:calc(var(--u)*1.1)}
${S} .eco-logo{width:calc(var(--u)*36)}
${S} .eco-title{margin-top:calc(var(--u)*2);font-size:calc(var(--u)*3)}
${S} .eco-kicker{margin-top:calc(var(--u)*.7);gap:calc(var(--u)*1);font-size:calc(var(--u)*1.05)}
${S} .eco-kicker::before,${S} .eco-kicker::after{width:calc(var(--u)*2.4);height:calc(var(--u)*.3)}
${S} .eco-lead{margin-top:calc(var(--u)*2);font-size:calc(var(--u)*1.2)}
${S} .eco-name{margin-top:calc(var(--u)*.5);font-size:calc(var(--u)*3.3);max-width:calc(var(--u)*52)}
${S} .eco-underline{width:calc(var(--u)*32);height:calc(var(--u)*.3);margin-top:calc(var(--u)*.8)}
${S} .eco-text{margin-top:calc(var(--u)*1.4);max-width:calc(var(--u)*50);font-size:calc(var(--u)*1.2)}
${S} .eco-detail{margin-top:calc(var(--u)*.6);max-width:calc(var(--u)*50);font-size:calc(var(--u)*1)}
${S} .eco-detail--criteria{font-size:calc(var(--u)*.9)}
${S} .eco-foot{grid-area:foot;margin-top:calc(var(--u)*1.6);gap:0 calc(var(--u)*2);grid-template-columns:1fr auto 1fr}
${S} .eco-sig{grid-area:1/2;gap:calc(var(--u)*.2)}
${S} .eco-sig__value{font-size:calc(var(--u)*1.1);white-space:nowrap}
${S} .eco-sig__label{font-size:max(9px,calc(var(--u)*.82));white-space:nowrap}
${S} .eco-qr{grid-area:1/3;justify-self:end;gap:calc(var(--u)*1.1)}
${S} .eco-qr__box{width:calc(var(--u)*7);padding:calc(var(--u)*.5);border-radius:calc(var(--u)*.7);box-shadow:0 0 0 max(1.5px,calc(var(--u)*.16)) var(--purple)}
${S} .eco-qr__info{gap:calc(var(--u)*.4)}
${S} .eco-qr__k{font-size:max(9px,calc(var(--u)*.9))}
${S} .eco-qr__id{font-size:max(8.5px,calc(var(--u)*.78))}
${S} .eco-status{gap:calc(var(--u)*.45);padding:calc(var(--u)*.2) calc(var(--u)*.8) calc(var(--u)*.2) calc(var(--u)*.6);font-size:max(9px,calc(var(--u)*.9))}
${S} .eco-status__dot{width:max(6px,calc(var(--u)*.55));height:max(6px,calc(var(--u)*.55))}
${S} .eco-actions{margin-top:calc(var(--u)*1.8)}
${S} .eco-actions__grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(var(--u)*.6);max-width:calc(var(--u)*46)}
${S} .eco-actions__grid .btn{height:max(30px,calc(var(--u)*2.7));min-height:0;padding-inline:calc(var(--u)*.8);font-size:max(12px,calc(var(--u)*.95));border-width:max(1.5px,calc(var(--u)*.14))}
${S} .eco-fineprint{display:none}
`

export const PAGE_CSS = `${FONTS}${BASE}
@media (min-width:760px) and (min-aspect-ratio:1/1){
  .eco--page{--u:min(1vw,1.414svh);height:100svh;min-height:0}
${landscape('.eco--page')}
}
`

export const PRINT_CSS = `${FONTS}${BASE}
.eco-printbox{width:100%;aspect-ratio:297/210;container-type:inline-size;overflow:hidden}
.eco--print{--u:1cqw;width:100%;height:100%;min-height:0}
.eco--print .eco-status{display:none}
${landscape('.eco--print')}
@media print{
  @page{size:A4 landscape;margin:0}
  .eco-printbox{width:297mm;height:210mm;break-inside:avoid;container-type:normal}
  /* Paper is always 297mm wide, so size from that. This layout is hidden on
     screen, where cqw falls back to the window width, and browsers can carry
     that size into print: text then gets cut off. */
  .eco--print{--u:2.97mm}
}
`
