import { Button } from "@/components/ui/button";
import { ArrowDown } from "lucide-react";
import { profile } from "@/data/portfolio";
import heroImage from "@/assets/hero-bg.jpg";

const HeroSection = () => {
  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
      });
    }
  };

  return (
    <section 
      className="min-h-screen flex items-center justify-center relative overflow-hidden hero-background"
      style={{
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0.8)), url(${heroImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}
    >
      <div className="container mx-auto px-6 text-center relative z-10">
        <div className="animate-fade-in">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            Hi, I'm {profile.shortName}
          </h1>
          
          <p className="text-xl md:text-2xl text-foreground/80 mb-4 max-w-3xl mx-auto">
            {profile.tagline}
          </p>
          
          <p className="text-lg text-foreground/60 mb-8 max-w-2xl mx-auto">
            {profile.intro}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button 
              size="lg" 
              className="bg-gradient-accent text-black font-medium hover:shadow-glow transition-all duration-300 min-w-[200px]"
              onClick={() => scrollToSection('experience')}
            >
              View My Experience
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              className="border-primary/50 text-primary hover:bg-primary/10 min-w-[200px]"
              onClick={() => scrollToSection('contact')}
            >
              Get In Touch
            </Button>
          </div>
        </div>
        
        {/* Scroll indicator */}
        <div className="flex justify-center mt-12">
          <button 
            onClick={() => scrollToSection('about')}
            className="text-foreground/40 hover:text-foreground/70 transition-colors cursor-pointer"
            aria-label="Scroll to next section"
          >
            <ArrowDown size={24} className="animate-bounce" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;