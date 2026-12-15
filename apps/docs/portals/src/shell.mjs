export const shellCSS = `
:root {
  color-scheme:light dark;
  --ink:#181a1b;--paper:#fbfbf8;--rule:#a7aaa6;--soft:#474a48;--subtle:#eeefeb;
  --divider:#d5d7d2;--mono:SFMono-Regular,Menlo,Consolas,monospace;--accent:#b63812;
  font-family:Arial,Helvetica,sans-serif;
  color:var(--ink);background:var(--paper);
  -webkit-text-size-adjust:100%;
}
@media (prefers-color-scheme:dark) {
  :root {
    --ink:#f3f3ee;--paper:#181a1b;--rule:#868983;--soft:#c1c4be;
    --subtle:#242726;--divider:#434643;--accent:#ff9167;
  }
}
*,*::before,*::after{box-sizing:border-box}
body{display:flex;flex-direction:column;margin:0 auto;width:min(1160px,100% - clamp(2rem,8vw,8rem));min-height:100vh;line-height:1.45}
main{flex:1;padding-block:clamp(2.5rem,6.6vw,5.75rem) clamp(4rem,8vw,7.5rem);min-width:0}
a{color:inherit;text-underline-offset:.18em}
a:hover{text-decoration-thickness:2px}
:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
h1,h2,h3,p,figure,dl,dd{margin:0}
h1{font-size:clamp(2.6rem,7.3vw,6.25rem);font-weight:700;letter-spacing:-.06em;line-height:1.01;margin-bottom:1.35rem;text-wrap:balance;overflow-wrap:anywhere}
h2,h3{line-height:1.15;letter-spacing:-.035em}
button,input,select{font:inherit;color:inherit}
.eyebrow{font:500 .78rem/1.35 var(--mono);letter-spacing:.07em;color:var(--soft);text-transform:uppercase}
.portal-skip{position:fixed;left:1rem;top:1rem;z-index:5;transform:translateY(-200%);color:var(--paper);background:var(--ink);padding:.75rem}
.portal-skip:focus{transform:none}
.portal-header,.portal-footer,.portal-header nav,.portal-footer nav{display:flex;align-items:center}
.portal-header{min-height:5.25rem;justify-content:space-between;border-bottom:1px solid var(--ink);column-gap:1.5rem}
.portal-brand{display:inline-block;white-space:nowrap;font:700 2rem/1 var(--mono);letter-spacing:-.055em;text-decoration:none}
.portal-brand span{display:inline-block;width:.5em;height:.5em;vertical-align:-2px;margin-right:-1px;overflow:hidden;text-indent:-2em;background:currentColor;mask:url('/favicon.svg') center/contain no-repeat}
.portal-tabs{gap:clamp(1rem,3.8vw,3rem)}
.portal-tabs a,.portal-lang a,.portal-footer nav a{padding:.75rem 0;text-decoration:none;color:var(--soft)}
.portal-tabs a{font-weight:bold;letter-spacing:-.025em}
.portal-lang{font:.78rem var(--mono);gap:.1rem}
.portal-lang a{padding:.85rem .35rem}
.portal-header nav a:is([aria-current],:hover),.portal-footer nav a:hover{color:var(--ink);text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:.35em}
.portal-header nav a[aria-current]{text-decoration-color:var(--accent)}
.portal-footer{border-top:1px solid var(--ink);justify-content:space-between;padding:1.3rem 0 2rem;gap:1rem;flex-wrap:wrap}
.portal-footer .portal-brand{font-size:1.5rem}
.portal-footer nav{font-size:.9rem;flex-wrap:wrap;column-gap:1.5rem}
@media(max-width:720px){
  .portal-header{flex-wrap:wrap;padding-top:.85rem}
  .portal-tabs{order:3;flex:0 0 100%;justify-content:space-between;gap:.45rem;font-size:clamp(.875rem,3.75vw,1rem)}
  .portal-header .portal-brand{font-size:1.75rem}
  .portal-footer{align-items:flex-start;flex-direction:column;gap:.4rem}
  .portal-footer nav{column-gap:1rem}
}
`;
