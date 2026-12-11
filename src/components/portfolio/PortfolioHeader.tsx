import { Button } from "@/components/ui/button";
import { Menu, X, Download, Github, Linkedin, Mail, Gamepad2 } from "lucide-react";
import { Link } from "react-router-dom";
import { setViewPreference } from "@/gallery/viewPreference";
import { useState } from "react";
import { profile } from "@/data/portfolio";

const PortfolioHeader = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navigation = [
    { name: "About", href: "#about" },
    { name: "Experience", href: "#experience" },
    { name: "Projects", href: "#projects" },
    { name: "Contact", href: "#contact" },
  ];

  const socialLinks = {
    github: profile.github,
    linkedin: profile.linkedin,
    email: `mailto:${profile.email}`,
    resume: profile.resume
  };

  const handleResumeDownload = () => {
    const link = document.createElement('a');
    link.href = socialLinks.resume;
    link.download = 'resume.pdf';
    link.click();
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo - Headshot with shake animation */}
          <div className="flex items-center">
            <img
              src={profile.headshot}
              alt={profile.name}
              className="w-12 h-12 rounded-full object-cover border-2 border-primary/20 hover:border-primary/40 cursor-pointer transition-all duration-300 hover:animate-shake"
              onError={(e) => {
                e.currentTarget.src = '/placeholder.svg';
              }}
            />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {navigation.map((item) => (
              <a
                key={item.name}
                href={item.href}
                className="text-foreground/80 hover:text-primary transition-colors duration-300 relative group"
              >
                {item.name}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-accent group-hover:w-full transition-all duration-300" />
              </a>
            ))}
          </nav>

          {/* Social Links & CTA */}
          <div className="hidden md:flex items-center space-x-4">
            <a 
              href={socialLinks.github} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-foreground/60 hover:text-primary transition-colors"
              aria-label="GitHub Profile"
            >
              <Github size={20} />
            </a>
            <a 
              href={socialLinks.linkedin} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-foreground/60 hover:text-primary transition-colors"
              aria-label="LinkedIn Profile"
            >
              <Linkedin size={20} />
            </a>
            <a 
              href={socialLinks.email} 
              className="text-foreground/60 hover:text-primary transition-colors"
              aria-label="Email Contact"
            >
              <Mail size={20} />
            </a>
            <Link
              to="/"
              onClick={() => setViewPreference("gallery")}
              className="inline-flex items-center gap-2 rounded-md border border-primary/50 px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 transition-colors"
            >
              <Gamepad2 size={16} />
              3D Gallery
            </Link>
            <Button 
              onClick={handleResumeDownload}
              className="bg-gradient-accent text-black font-medium hover:shadow-glow transition-all duration-300"
            >
              <Download size={16} className="mr-2" />
              Resume
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden text-foreground"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-border">
            <nav className="flex flex-col space-y-4 mt-4">
              {navigation.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  className="text-foreground/80 hover:text-primary transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.name}
                </a>
              ))}
              <div className="flex items-center space-x-4 pt-4">
                <a 
                  href={socialLinks.github} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-foreground/60 hover:text-primary transition-colors"
                  aria-label="GitHub Profile"
                >
                  <Github size={20} />
                </a>
                <a 
                  href={socialLinks.linkedin} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-foreground/60 hover:text-primary transition-colors"
                  aria-label="LinkedIn Profile"
                >
                  <Linkedin size={20} />
                </a>
                <a 
                  href={socialLinks.email} 
                  className="text-foreground/60 hover:text-primary transition-colors"
                  aria-label="Email Contact"
                >
                  <Mail size={20} />
                </a>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default PortfolioHeader;