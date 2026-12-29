/* Public palettes are kept independent; CMS hex colors are validated server-side. */
const keys=['navy','accent','blue','background','text','surface','muted','border'];
export function themeVariables(theme){
 const vars={'--radius':theme.radius+'px'};
 for(const key of keys){vars['--ic12-light-'+key]=theme[key];vars['--ic12-dark-'+key]=theme.dark[key];}
 vars['--ic12-light-button']=theme.accent;
 vars['--ic12-dark-button']=theme.dark.button;
 return vars;
}
export const THEME_KEY='ic-v12-appearance';
export function resolvedMode(theme,stored){
 return theme.allowThemeSwitch&&['light','dark'].includes(stored)?stored:theme.defaultMode;
}
function luminance(hex){
 if(!/^#[0-9a-f]{6}$/i.test(hex))return NaN;
 const values=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return values[0]*.2126+values[1]*.7152+values[2]*.0722;
}
export function contrastRatio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
export function paletteContrast(p){
 return [
  {label:'Body on background',ratio:contrastRatio(p.text,p.background)},
  {label:'Body on card',ratio:contrastRatio(p.text,p.surface)},
  {label:'Headings on background',ratio:contrastRatio(p.blue,p.background)},
  {label:'Headings on card',ratio:contrastRatio(p.blue,p.surface)},
  {label:'Secondary text on card',ratio:contrastRatio(p.muted,p.surface)},
  {label:'Accent on card',ratio:contrastRatio(p.accent,p.surface)},
  {label:'White action text',ratio:contrastRatio('#ffffff',p.button||p.accent)},
  {label:'White chrome text',ratio:contrastRatio('#ffffff',p.navy)},
 ];
}
