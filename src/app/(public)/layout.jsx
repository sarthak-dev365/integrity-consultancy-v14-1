import {DisplayMode,ThemeBootstrap} from '@/components/layout/display-controls';
import {themeVariables} from '@/lib/theme.mjs';
import PageMetrics from '@/components/layout/page-metrics';
import { Header,Footer } from '@/components/site';
import WelcomeScreen from '@/components/welcome-screen';
import { getPublishedSite } from '@/lib/site-store.mjs';
export default async function Layout({children}){const site=await getPublishedSite();return <div className={'public-shell v11-corporate v12-corporate v13-corporate v14-corporate font-'+site.theme.font+' motion-'+site.theme.motion} data-display-mode={site.theme.defaultMode} suppressHydrationWarning style={themeVariables(site.theme)}><ThemeBootstrap theme={site.theme}/><DisplayMode theme={site.theme}/><PageMetrics/><Header site={site}/><main>{children}</main><Footer site={site}/>{site.welcome.enabled&&<WelcomeScreen config={site.welcome} brand={site.brand}/>}</div>;}
