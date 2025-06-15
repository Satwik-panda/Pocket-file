
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTheme } from '../context/AppContext';
import { Sun, Moon } from 'lucide-react';

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();

  const navLinkClass = ({ isActive }) => 
    `text-md font-medium transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`;

  return (
    <nav className="bg-background/80 backdrop-blur-sm border-b border-border w-full fixed top-0 left-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          <div className="flex-shrink-0">
            <NavLink to="/" className="text-2xl font-bold text-foreground tracking-tight">
              Pocket<span className="text-primary">File</span>
            </NavLink>
          </div>

          <div className="hidden md:flex items-center space-x-8">
            <NavLink to="/" className={navLinkClass}>Home</NavLink>
            <NavLink to="/solutions" className={navLinkClass}>Solutions</NavLink>
            <NavLink to="/about" className={navLinkClass}>About</NavLink>
          </div>

          <div className="flex items-center">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full text-muted-foreground hover:bg-muted hover:text-primary transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>

        </div>
      </div>
    </nav>
  );
}