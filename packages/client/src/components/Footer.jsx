
import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-background border-t border-border mt-auto">
      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} PocketFile. All Rights Reserved.
          </p>
         
        </div>
      </div>
    </footer>
  );
}