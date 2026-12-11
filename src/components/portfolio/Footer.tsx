import { Github, Linkedin, Mail } from "lucide-react";
import { profile } from "@/data/portfolio";

const Footer = () => {
  const socialLinks = [
    { icon: Github, href: profile.github, label: "GitHub" },
    { icon: Linkedin, href: profile.linkedin, label: "LinkedIn" },
    { icon: Mail, href: `mailto:${profile.email}`, label: "Email" }
  ];

  const quickLinks = [
    { name: "About", href: "#about" },
    { name: "Experience", href: "#experience" },
    { name: "Projects", href: "#projects" },
    { name: "Contact", href: "#contact" }
  ];

  return (
    <footer className="bg-gradient-card border-t border-border/50">
      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* Brand */}
          <div className="animate-fade-in">
            <div className="text-2xl font-bold bg-gradient-hero bg-clip-text text-transparent mb-4">
              {profile.name}
            </div>
            <p className="text-foreground/70 mb-4">
              Developer passionate about learning and building cool software that makes a difference.
            </p>
            <div className="flex gap-4">
              {socialLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    aria-label={link.label}
                    className="p-2 bg-muted/50 rounded-lg text-foreground/60 hover:text-primary hover:bg-primary/20 transition-all duration-300"
                  >
                    <Icon size={20} />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Quick Links */}
          <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <h4 className="text-lg font-semibold mb-4 text-foreground">Quick Links</h4>
            <nav className="space-y-2">
              {quickLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  className="block text-foreground/70 hover:text-primary transition-colors duration-300"
                >
                  {link.name}
                </a>
              ))}
            </nav>
          </div>

          {/* Contact Info */}
          <div className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <h4 className="text-lg font-semibold mb-4 text-foreground">Let's Connect</h4>
            <div className="space-y-2 text-foreground/70">
              <p>Looking to grow 🤖</p>
              <p>Based in {profile.location}</p>
              <p>Open to remote work</p>
            </div>
            <div className="mt-4">
              <a 
                href={`mailto:${profile.email}`}
                className="inline-flex items-center gap-2 text-primary hover:text-accent transition-colors"
              >
                <Mail size={16} />
                {profile.email}
              </a>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;