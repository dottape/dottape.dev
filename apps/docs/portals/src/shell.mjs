export const shellCSS = `
*,*::before,*::after{box-sizing:border-box}
body{display:flex;flex-direction:column;min-height:100vh;color:var(--ink);background:var(--paper);font:1rem/1.48 var(--sans);-webkit-text-size-adjust:100%}
main{flex:1;padding-block:var(--block-space);min-width:0}
a{color:inherit;text-underline-offset:.2em}
a:hover{text-decoration-thickness:2px}
:focus-visible{outline:2px solid var(--ink);outline-offset:4px}
h1,h2,h3,p,figure,dl,dd{margin:0}
h1{font-size:clamp(2.85rem,6.6vw,6.2rem);font-weight:700;letter-spacing:var(--display-tracking);line-height:.98;margin:1.15rem 0;text-wrap:balance;overflow-wrap:anywhere}
h2,h3{line-height:1.15;letter-spacing:-.035em}
button,input,select{font:inherit;color:inherit}
.eyebrow{font:500 .78rem/1.35 var(--mono);letter-spacing:var(--label-tracking);color:var(--soft);text-transform:uppercase}
.portal-skip{position:fixed;left:1rem;top:1rem;z-index:5;transform:translateY(-200%);color:var(--paper);background:var(--ink);padding:.75rem}
.portal-skip:focus{transform:none}
.portal-header,.portal-footer,.portal-header nav,.portal-footer nav,.portal-preferences{display:flex;align-items:center}
.portal-header{gap:clamp(1.25rem,2.7vw,2.75rem);padding:1.05rem 0;border-bottom:var(--plate-rule)}
.portal-header .dt-brand{margin-right:auto}
.portal-tabs{gap:clamp(1rem,2.5vw,2.75rem)}
.portal-tabs a,.portal-footer nav a{padding:.5rem 0;text-decoration:none}
.portal-tabs a[aria-current]{font-weight:700}
.portal-tabs a:is([aria-current],:hover),.portal-footer a:hover{text-decoration:underline;text-underline-offset:.28em}
.portal-preferences{gap:1.2rem}
.portal-footer{border-top:var(--plate-rule);justify-content:space-between;padding:1.5rem 0;gap:1rem;flex-wrap:wrap;font:500 .75rem/1.5 var(--mono);text-transform:uppercase;letter-spacing:var(--label-tracking);color:var(--soft)}
.portal-signature{display:inline-flex;align-items:center;gap:.65rem}
.portal-signature:before{content:'';width:1.25em;height:1.25em;background:currentColor;mask:url('/favicon.svg') center/contain no-repeat}
.portal-footer nav{flex-wrap:wrap;column-gap:1.5rem}
.portal-hero{margin-bottom:var(--block-space)}
.portal-hero .dt-kicker{color:var(--ink);margin:0;line-height:1.4}
.portal-hero .portal-lead{font-size:clamp(1.05rem,1.6vw,1.25rem);line-height:1.48;letter-spacing:-.015em;max-width:38ch;text-wrap:pretty;margin:0}
@media(max-width:60rem){
  .portal-header{flex-wrap:wrap;padding:1rem 0 .45rem;gap:.65rem}
  .portal-tabs{order:3;flex:0 0 100%;justify-content:space-between;gap:.6rem;flex-wrap:wrap;font-size:clamp(.69rem,2.6vw,.8rem);border-top:1px solid var(--rule);padding-top:.45rem}
  .portal-preferences{gap:.65rem}
  .portal-footer{align-items:flex-start;flex-direction:column;gap:.4rem}
  .portal-footer nav{column-gap:1rem}
}
@media(max-width:30rem){
  .portal-header .dt-brand{font-size:1.45rem}
  .portal-preferences :is(.dt-theme,.dt-languages){font-size:.73rem}
  .portal-preferences .dt-languages a{padding-inline:.33rem}
  .portal-tabs{display:grid;grid-template-columns:repeat(2,auto);gap:.2rem 1rem;font-size:.75rem}
  .portal-tabs a:nth-child(even){text-align:right}
}
`;
