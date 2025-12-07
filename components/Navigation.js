'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { Menu, X, Home, Users, Shield, UserCheck, UserCog } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UserButton } from '@clerk/nextjs';

const Navigation = () => {
  const pathname = usePathname();
  const { user, isLoaded } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (isLoaded && user) {
      setIsAdmin(user.publicMetadata.role === 'admin');
    }
  }, [user, isLoaded]);

  const links = [
    { href: '/', label: 'Dashboard', icon: Home },
    { href: '/leads', label: 'Leads', icon: Users },
  ];

  const adminLinks = [
    { href: '/admin/users', label: 'Users', icon: UserCheck },
    { href: '/admin/verification', label: 'Verifications', icon: Shield },
    { href: '/assignment', label: 'Assignment', icon: UserCog },
  ];

  const isActive = (path) => pathname === path;

  return (
    <nav className="bg-background/95 backdrop-blur-sm border-b shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and Navigation Links */}
          <div className='flex items-center'>
              <div className="bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                <Link href="/"><span className="text-xl font-bold tracking-tight">CRM</span></Link>
              </div>
          </div>
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:ml-8 md:flex md:space-x-1">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`group inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                      isActive(link.href)
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-foreground/70 hover:text-foreground hover:bg-accent/50'
                    }`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {link.label}
                  </Link>
                );
              })}
              
              {/* Admin Links with Separator */}
              {isAdmin && (
                <>
                  <div className="w-px h-6 bg-border mx-2 self-center" />
                  {adminLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={`group inline-flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                          isActive(link.href)
                            ? 'bg-orange-500 text-white shadow-sm'
                            : 'text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:text-orange-400 dark:hover:text-orange-300 dark:hover:bg-orange-950'
                        }`}
                      >
                        <Icon className="w-4 h-4 mr-2" />
                        {link.label}
                      </Link>
                    );
                  })}
                </>
              )}
            </div>
          </div>

          {/* User Button and Mobile Menu */}
          <div className="flex items-center space-x-3">
            <div className="flex-shrink-0">
              <UserButton 
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    avatarBox: "w-8 h-8",
                  }
                }}
              />
            </div>
            
            {/* Mobile menu button */}
            <div className="md:hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(!isOpen)}
                className="inline-flex items-center justify-center rounded-lg transition-colors"
              >
                <span className="sr-only">Open main menu</span>
                {isOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu with slide animation */}
      <div className={`md:hidden transition-all duration-300 ease-in-out ${
        isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0 overflow-hidden'
      }`}>
        <div className="px-4 pt-2 pb-4 space-y-2 bg-background/95 backdrop-blur-sm border-t">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center px-4 py-3 rounded-lg text-base font-medium transition-colors ${
                  isActive(link.href)
                    ? 'bg-primary text-primary-foreground'
                    : 'text-foreground/70 hover:text-foreground hover:bg-accent/50'
                }`}
                onClick={() => setIsOpen(false)}
              >
                <Icon className="w-5 h-5 mr-3" />
                {link.label}
              </Link>
            );
          })}
          
          {/* Admin section in mobile */}
          {isAdmin && (
            <>
              <div className="h-px bg-border my-2" />
              <div className="text-xs font-semibold text-orange-600 dark:text-orange-400 px-4 py-1 uppercase tracking-wide">
                Admin
              </div>
              {adminLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center px-4 py-3 rounded-lg text-base font-medium transition-colors ${
                      isActive(link.href)
                        ? 'bg-orange-500 text-white'
                        : 'text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:text-orange-400 dark:hover:text-orange-300 dark:hover:bg-orange-950'
                    }`}
                    onClick={() => setIsOpen(false)}
                  >
                    <Icon className="w-5 h-5 mr-3" />
                    {link.label}
                  </Link>
                );
              })}
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
