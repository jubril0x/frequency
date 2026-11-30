import { Link } from '@tanstack/react-router';
import { RadioTower, Search, UserRound, ArrowUpRight, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from './theme';
import type { ReactNode } from 'react';
export function FrequencyShell({ children }: { children: ReactNode }) {
  const { toggleTheme } = useTheme();
  return <div className="frequency-app"><header className="site-header"><Link to="/" className="wordmark"><span className="brand-mark"><RadioTower/></span>frequency<span className="brand-period">.</span></Link><nav aria-label="Main navigation"><Link to="/" activeProps={{ className: 'nav-active' }} activeOptions={{ exact: true }}>Explore</Link><Link to="/discover" activeProps={{ className: 'nav-active' }}>Discover</Link><Link to="/favorites" activeProps={{ className: 'nav-active' }}>Favorites</Link></nav><div className="header-tools"><Button variant="ghost" size="icon" className="theme-toggle" aria-label="Switch between light and dark mode" onClick={toggleTheme}><Sun className="theme-icon-sun"/><Moon className="theme-icon-moon"/></Button><Button asChild variant="ghost" size="icon" aria-label="Search stations"><Link to="/search"><Search/></Link></Button><span className="header-rule"/><Button asChild variant="ghost" className="signin-link"><Link to="/profile"><UserRound/> <span>Sign in</span><ArrowUpRight size={13}/></Link></Button></div></header>{children}</div>;
}
