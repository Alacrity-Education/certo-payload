/**
 * Scoped CSS for the volunteer certificate. The same markup (Certificate.tsx)
 * is used by the web page and the A4 print layout:
 *
 *  - Page:  stacked on phones; on landscape screens, one A4-proportioned screen
 *           (--u = min(1cqw, 1.414svh), centred with --gutter). Widths come
 *           from the page box, not the viewport, so the scaled-down preview in
 *           the dashboard's template picker lays out like the real page.
 *  - Print: always the landscape layout, sized from its own container width
 *           (--u = 1cqw) in the dashboard preview, and from the paper
 *           (--u = 2.97mm) when printed.
 *
 * Brand: alacrity.education (purples, Lexend Deca for display, Lexend for
 * text, the line-drawn raven).
 */

const MEDIA = '/api/media/file'

const LATIN_EXT =
  'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'

const face = (family: string, file: string, range: string) =>
  `@font-face{font-family:"${family}";font-style:normal;font-display:swap;font-weight:100 900;src:url(${MEDIA}/${file}) format("woff2");unicode-range:${range}}`

const FONTS = [
  face('Lexend Deca', 'alacrity_lexend-deca-latin-ext.woff2', LATIN_EXT),
  face('Lexend Deca', 'alacrity_lexend-deca-latin.woff2', LATIN),
  face('Lexend', 'alacrity_lexend-latin-ext.woff2', LATIN_EXT),
  face('Lexend', 'alacrity_lexend-latin.woff2', LATIN),
].join('\n')

const DISPLAY = '"Lexend Deca","Lexend",system-ui,-apple-system,"Segoe UI",sans-serif'

const BASE = `
.vol{--paper:#fbfbfd;--raven:#241c42;--purple:#3f3170;--iris:#6550a3;--lilac:#d8d2ea;--mist:#eeebf6;--ink:#16141f;--muted:#55525f;--line:#c4bbe0;
  position:relative;display:flex;flex-direction:column;min-height:100svh;overflow:hidden;padding:20px 20px 24px;
  background:var(--paper);color:var(--ink);font-family:"Lexend",system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.5;
  -webkit-font-smoothing:antialiased;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.vol *,.vol *::before,.vol *::after{box-sizing:border-box}
:where(.vol) p,:where(.vol) h1{margin:0}

.vol-top{order:0}
.vol-lockup{display:inline-flex;align-items:center;gap:10px;color:var(--purple)}
.vol-lockup__mark{flex:none;width:42px;height:auto}
.vol-lockup__bar{flex:none;width:2px;align-self:stretch;background:currentColor}
.vol-lockup__name{font-family:${DISPLAY};font-weight:600;font-size:15px;line-height:1.15}

.vol-art{order:1;align-self:flex-end;width:min(56%,260px);margin:-36px -4px 0 0;color:var(--line)}
.vol-raven{display:block;width:100%;height:auto;overflow:visible}

.vol-main{order:2;margin-top:4px}
.vol-title{font-family:${DISPLAY};font-weight:600;font-size:16px;line-height:1.3;color:var(--purple)}
.vol-name{width:fit-content;max-width:100%;margin-top:10px;padding-bottom:.1em;
  font-family:${DISPLAY};font-weight:700;font-size:clamp(34px,10.5vw,52px);line-height:1.04;letter-spacing:-.025em;
  text-wrap:balance;overflow-wrap:anywhere;color:var(--purple);
  background:linear-gradient(105deg,var(--purple) 0%,var(--iris) 48%,var(--raven) 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.vol-name[data-size="l"]{font-size:clamp(30px,9vw,44px)}
.vol-name[data-size="xl"]{font-size:clamp(26px,7.6vw,38px)}
.vol-lead{margin-top:16px;font-size:15px;color:var(--muted)}
.vol-activity{margin-top:2px;font-family:${DISPLAY};font-weight:600;font-size:20px;line-height:1.3;color:var(--raven);text-wrap:balance}
.vol-desc{margin-top:12px;max-width:60ch;font-size:14px;line-height:1.6;color:var(--muted);white-space:pre-line;text-wrap:pretty}
.vol-criteria{margin-top:10px;max-width:60ch;padding-left:12px;border-left:2px solid var(--lilac);font-size:13px;line-height:1.55;color:var(--muted);white-space:pre-line;text-wrap:pretty}

.vol-actions{margin-top:24px}
.vol-actions__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 10px;max-width:420px}
.vol-actions__grid .btn{height:40px;min-height:0;padding-inline:10px;border:2px solid var(--purple);border-radius:6px;
  background:#fff;color:var(--purple);font-family:${DISPLAY};font-weight:600;font-size:13px;white-space:nowrap;
  box-shadow:3px 3px 0 var(--purple);transition:transform .12s ease,box-shadow .12s ease,background-color .12s ease}
.vol-actions__grid .btn:hover{transform:translate(2px,2px);box-shadow:1px 1px 0 var(--purple);background:var(--mist)}
.vol-actions__grid .btn:active{transform:translate(3px,3px);box-shadow:0 0 0 var(--purple)}
.vol-actions__grid .btn:focus-visible{outline:2px solid var(--iris);outline-offset:3px}
.vol-actions__grid > .btn:first-child{background:var(--purple);color:#fff;box-shadow:3px 3px 0 var(--raven)}
.vol-actions__grid > .btn:first-child:hover{background:var(--raven);box-shadow:1px 1px 0 var(--raven)}

.vol-band{order:3;display:grid;gap:18px;margin-top:32px;padding:22px 20px;border-radius:16px;background:var(--purple);color:#fff}
.vol-band__k{font-size:12px;line-height:1.35;color:var(--lilac)}
.vol-band__v{font-family:${DISPLAY};font-weight:600;font-size:15px;line-height:1.3;color:#fff}
.vol-qr{display:flex;align-items:center;gap:14px}
.vol-qr__box{flex:none;width:92px;aspect-ratio:1;padding:6px;border-radius:10px;background:#fff}
.vol-qr__box img{display:block;width:100%;height:100%}
.vol-qr__info{display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.vol-qr__id{font-variant-numeric:tabular-nums;letter-spacing:.02em}
.vol-status{display:inline-flex;align-items:center;gap:6px;padding:2px 10px 2px 8px;border-radius:999px;background:#e3f3ea;color:#1f7a4d;
  font-size:12px;font-weight:600;line-height:1.5;white-space:nowrap}
.vol-status__dot{flex:none;width:7px;height:7px;border-radius:50%;background:currentColor}
.vol-status[data-state="revoked"]{background:#fbe9e7;color:#b3261e}
.vol-status[data-state="expired"]{background:#fff0dc;color:#a85a00}

@keyframes vol-draw{to{stroke-dashoffset:0}}
@keyframes vol-fade{from{opacity:0}}
.vol--page .vol-raven path{stroke-dasharray:1;stroke-dashoffset:1;animation:vol-draw .9s cubic-bezier(.55,.1,.25,1) forwards;animation-delay:calc(var(--d,0) * .11s + .15s)}
.vol--page .vol-raven .vol-raven__detail{stroke-dasharray:none;stroke-dashoffset:0;animation:vol-fade .5s ease .95s both}
@media (prefers-reduced-motion:reduce){
  .vol--page .vol-raven path,.vol--page .vol-raven .vol-raven__detail{animation:none;stroke-dasharray:none;stroke-dashoffset:0}
  .vol-actions__grid .btn{transition:none}
}
`

/**
 * Landscape (A4-proportioned) layout. `S` is the scope selector that switches
 * it on: `.vol.vol--page` inside a media query for the web page,
 * `.vol.vol--print` unconditionally for print. The doubled class matters: the
 * credential page carries both stylesheets, so the base `.vol` rules appear
 * again after these and would win a tie.
 */
const landscape = (S: string) => `
${S}{display:grid;grid-template-columns:minmax(0,57fr) minmax(0,43fr);grid-template-rows:auto minmax(0,1fr) auto;
  grid-template-areas:"top art" "main art" "band band";column-gap:calc(var(--u)*2);
  padding:calc(var(--u)*3) calc(var(--gutter,0px) + var(--u)*3.6) calc(var(--u)*3.2)}
${S} .vol-top{grid-area:top}
${S} .vol-lockup{gap:calc(var(--u)*1)}
${S} .vol-lockup__mark{width:calc(var(--u)*4)}
${S} .vol-lockup__bar{width:max(1.5px,calc(var(--u)*.17))}
${S} .vol-lockup__name{font-size:calc(var(--u)*1.3)}
${S} .vol-art{grid-area:art;display:flex;align-items:center;justify-content:flex-end;width:auto;min-height:0;margin:0;padding-bottom:calc(var(--u)*1.4)}
${S} .vol-raven{width:auto;height:calc(var(--u)*44);max-height:100%}
${S} .vol-main{grid-area:main;align-self:center;min-height:0;margin:0;padding:calc(var(--u)*1) 0 calc(var(--u)*1.6)}
${S} .vol-title{font-size:calc(var(--u)*1.65)}
${S} .vol-name{margin-top:calc(var(--u)*.8);max-width:calc(var(--u)*56);font-size:calc(var(--u)*6.2)}
${S} .vol-name[data-size="l"]{font-size:calc(var(--u)*5)}
${S} .vol-name[data-size="xl"]{font-size:calc(var(--u)*4.1)}
${S} .vol-lead{margin-top:calc(var(--u)*1.8);font-size:calc(var(--u)*1.3)}
${S} .vol-activity{margin-top:calc(var(--u)*.15);max-width:calc(var(--u)*52);font-size:calc(var(--u)*2.1)}
${S} .vol-desc,${S} .vol-criteria{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
${S} .vol-desc{margin-top:calc(var(--u)*1.1);max-width:calc(var(--u)*50);font-size:calc(var(--u)*1.12);-webkit-line-clamp:3}
${S} .vol-criteria{margin-top:calc(var(--u)*.8);max-width:calc(var(--u)*48);padding-left:calc(var(--u)*1);border-left-width:max(1.5px,calc(var(--u)*.2));font-size:calc(var(--u)*1);-webkit-line-clamp:2}
${S} .vol-actions{margin-top:calc(var(--u)*2)}
${S} .vol-actions__grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(var(--u)*.9) calc(var(--u)*.8);max-width:calc(var(--u)*50)}
${S} .vol-actions__grid .btn{height:max(32px,calc(var(--u)*2.8));padding-inline:calc(var(--u)*.8);font-size:max(12px,calc(var(--u)*.95));border-width:max(1.5px,calc(var(--u)*.14))}
${S} .vol-band{grid-area:band;grid-template-columns:auto auto 1fr;align-items:center;column-gap:calc(var(--u)*4);margin:0;
  padding:calc(var(--u)*1.5) calc(var(--u)*1.6) calc(var(--u)*1.5) calc(var(--u)*2.6);border-radius:calc(var(--u)*1.2)}
${S} .vol-band__date{padding-left:calc(var(--u)*4);border-left:max(1px,calc(var(--u)*.12)) solid rgb(216 210 234 / .4)}
${S} .vol-band__k{font-size:max(9px,calc(var(--u)*.9))}
${S} .vol-band__v{font-size:calc(var(--u)*1.25)}
${S} .vol-qr{justify-self:end;gap:calc(var(--u)*1.2)}
${S} .vol-qr__box{width:calc(var(--u)*7.4);padding:calc(var(--u)*.45);border-radius:calc(var(--u)*.6)}
${S} .vol-qr__info{gap:calc(var(--u)*.35)}
${S} .vol-status{gap:calc(var(--u)*.45);padding:calc(var(--u)*.15) calc(var(--u)*.8) calc(var(--u)*.15) calc(var(--u)*.6);font-size:max(9px,calc(var(--u)*.9))}
${S} .vol-status__dot{width:max(6px,calc(var(--u)*.55));height:max(6px,calc(var(--u)*.55))}
`

export const PAGE_CSS = `${FONTS}${BASE}
.vol-pagebox{container-type:inline-size}
@media (min-width:760px) and (min-aspect-ratio:1/1){
  .vol.vol--page{--u:min(1cqw,1.414svh);--gutter:calc((100cqw - var(--u)*100)/2);height:100svh;min-height:0}
${landscape('.vol.vol--page')}
}
`

export const PRINT_CSS = `${FONTS}${BASE}
.vol-printbox{width:100%;aspect-ratio:297/210;container-type:inline-size;overflow:hidden}
.vol.vol--print{--u:1cqw;width:100%;height:100%;min-height:0}
.vol--print .vol-status{display:none}
/* Chrome's PDF output draws a hairline box around gradient-clipped text, so the
   printed name is solid. */
.vol--print .vol-name{background:none;-webkit-text-fill-color:currentColor;color:var(--purple)}
${landscape('.vol.vol--print')}
@media print{
  @page{size:A4 landscape;margin:0}
  .vol-printbox{width:297mm;height:210mm;break-inside:avoid;container-type:normal}
  /* Paper is always 297mm wide, so size from that. This layout is hidden on
     screen, where cqw falls back to the window width, and browsers can carry
     that size into print: text then gets cut off. */
  .vol.vol--print{--u:2.97mm}
}
`
