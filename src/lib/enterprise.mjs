export function visibleBanners(site,day=new Date().toISOString().slice(0,10)){
 const h=site.home.hero, main={...h,mobileImage:site.banners.mobileImage};
 const list=site.banners.slides.filter(b=>b.enabled&&b.image&&(!b.startDate||b.startDate<=day)&&(!b.endDate||b.endDate>=day));
 return [...(site.banners.includeMain?[main]:[]),...list].length ? [...(site.banners.includeMain?[main]:[]),...list] : [main];
}
