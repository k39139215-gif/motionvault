/** Shared URL/CSS guards for selected-component exports. Network URLs are never executed as code. */
export function motionAssetUrl(input: string, base: string): string | undefined {
  if (/^#[\w:.-]+$/.test(input)) return input;
  if (/^data:(?:image\/(?:png|jpeg|webp|gif|avif)|font\/(?:woff2?|ttf|otf));base64,[\w+/=]+$/i.test(input) && input.length < 4_000_000) return input;
  if (/^data:image\/svg\+xml[,;]/i.test(input) && input.length < 500_000) {
    try {
      const comma=input.indexOf(',');
      const svg=/;base64$/i.test(input.slice(0,comma))?atob(input.slice(comma+1)):decodeURIComponent(input.slice(comma+1));
      // SVG is accepted only as an image and must not contain scripts, links, external URLs or embedded HTML.
      if (!/^\s*<svg[\s>]/i.test(svg) || /<!|<\?|<\/?(?:script|foreignObject|iframe|image|use|a|animate|set)\b|\bon\w+\s*=|(?:href|src)\s*=|url\s*\(|javascript\s*:/i.test(svg)) return;
      return 'data:image/svg+xml,'+encodeURIComponent(svg);
    } catch { return; }
  }
  try {const url=new URL(input,base);if(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password)return url.href;}catch{}
}
export function motionCssValue(value:string,base:string):string|undefined {
  if (/[<>]|expression\s*\(|javascript\s*:|@import|behavior\s*:|-moz-binding/i.test(value)) return;
  // Reject escaped URL function names; ordinary CSS string escapes remain valid.
  if (/\\(?:[0-9a-f]{1,6}\s?|[a-z])/i.test(value) && /(?:url|\\).*\(/i.test(value)) return;
  let invalid=false;
  const result=value.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi,(_all,a,b,c)=>{
    const url=motionAssetUrl(String(a??b??c).trim(),base);
    if(!url){invalid=true;return '';}
    return `url("${url.replace(/"/g,'%22')}")`;
  });
  return invalid?undefined:result;
}
export function probeMotionSelector(selector:string):string {
  return selector.replace(/:not\(\s*:(?:hover|active|focus-visible|focus-within|focus)\s*\)/g,'')
    .replace(/:(?:hover|active|focus-visible|focus-within|focus)(?![\w-])/g,':where(*)')
    .replace(/(^|[,\s>(+~])::(?:before|after|marker|first-letter|first-line)(?![\w-])/g,'$1*')
    .replace(/::(?:before|after|marker|first-letter|first-line)(?![\w-])/g,'');
}
/** Keep authored shorthands: CSSOM longhand enumeration loses var() shorthand values. */
export function motionDeclarations(cssText:string,base:string):string {
  const items:string[]=[];let start=0,depth=0,quote='',escaped=false;
  for(let i=0;i<=cssText.length;i++){
    const c=cssText[i];
    if(escaped){escaped=false;continue;}
    if(c==='\\'){escaped=true;continue;}
    if(quote){if(c===quote)quote='';continue;}
    if(c==='"'||c==="'"){quote=c;continue;}
    if(c==='('||c==='['||c==='{')depth++;
    if(c===')'||c===']'||c==='}')depth--;
    if((c===';'&&depth===0)||i===cssText.length){items.push(cssText.slice(start,i));start=i+1;}
  }
  return items.map(item=>{const at=item.indexOf(':');if(at<0)return '';const key=item.slice(0,at).trim();if(!/^(?:--)?[a-zA-Z][\w-]*$/.test(key)||['behavior','-moz-binding'].includes(key))return '';const value=motionCssValue(item.slice(at+1).trim(),base);return value?`${key}:${value};`:'';}).join('');
}

