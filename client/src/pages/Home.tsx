import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Shield, MapPin, FlaskConical, QrCode, CheckCircle2, Leaf, Droplets, Users } from "lucide-react";

export default function Home() {
  const [, setLocation] = useLocation();
  const [batchNumber, setBatchNumber] = useState("");

  const handleVerify = () => {
    if (batchNumber.trim()) {
      setLocation(`/verify/${batchNumber.trim()}`);
    }
  };

  return (
    <div className="min-h-screen bg-hero-gradient">
      {/* Navigation */}
      <nav className="container py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold text-gradient-gold">VeriTrace</span>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => setLocation("/")}>
              Home
            </Button>
            <Button variant="ghost" onClick={() => setLocation("/beekeepers")}>
              <Users className="h-4 w-4 mr-2" />
              Beekeepers
            </Button>
            <Button variant="ghost" onClick={() => setLocation("/explorer")}>
              Explore Honey
            </Button>
            <Button onClick={() => setLocation("/dashboard")}>
              Producer Login
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container py-20 md:py-32">
        <div className="mx-auto max-w-4xl text-center animate-fade-in">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
            <Shield className="h-4 w-4" />
            Blockchain-Verified Authenticity
          </div>
          
          <h1 className="mb-6 text-5xl md:text-7xl font-bold tracking-tight">
            VeriTrace: The Standard for{" "}
            <span className="text-gradient-gold">Honey Authenticity</span>
          </h1>
          
          <p className="mb-12 text-xl text-muted-foreground max-w-2xl mx-auto">
            Combat honey fraud with blockchain-verified traceability. Track your honey's journey from hive to jar with lab-tested purity and complete transparency.
          </p>

          {/* Verify Input - Prominent */}
          <div className="mb-16 glass-card rounded-2xl p-8 max-w-2xl mx-auto animate-slide-up">
            <h2 className="text-2xl font-semibold mb-4 text-foreground">Verify Your Jar</h2>
            <p className="text-muted-foreground mb-6">
              Enter your batch number or scan the QR code on your honey jar
            </p>
            <div className="flex gap-3">
              <Input
                placeholder="Enter batch number (e.g., VT-2024-001)"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleVerify()}
                className="flex-1 h-12 text-lg bg-background/50"
              />
              <Button 
                size="lg" 
                onClick={handleVerify}
                className="h-12 px-8"
              >
                Verify
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Value Propositions */}
      <section className="container py-20">
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <Card className="glass-card p-8 border-0 transition-smooth hover:scale-105">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <h3 className="mb-3 text-xl font-semibold">Blockchain-Verified</h3>
            <p className="text-muted-foreground">
              Every batch is cryptographically secured on the blockchain, ensuring immutable records and complete authenticity verification.
            </p>
          </Card>

          <Card className="glass-card p-8 border-0 transition-smooth hover:scale-105">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10">
              <MapPin className="h-6 w-6 text-accent" />
            </div>
            <h3 className="mb-3 text-xl font-semibold">From Hive to Home</h3>
            <p className="text-muted-foreground">
              Track the complete supply chain journey with GPS-verified locations from harvest through processing to your table.
            </p>
          </Card>

          <Card className="glass-card p-8 border-0 transition-smooth hover:scale-105">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <FlaskConical className="h-6 w-6 text-primary" />
            </div>
            <h3 className="mb-3 text-xl font-semibold">Lab-Tested Purity</h3>
            <p className="text-muted-foreground">
              Independent laboratory analysis verifies pollen count, moisture content, and authenticity with detailed purity scores.
            </p>
          </Card>
        </div>
      </section>

      {/* How It Works */}
      <section className="container py-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-16">
            How <span className="text-gradient-gold">VeriTrace</span> Works
          </h2>
          
          <div className="space-y-12">
            <div className="flex gap-6 items-start animate-slide-up">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
                1
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Harvest & Registration</h3>
                <p className="text-muted-foreground">
                  Beekeepers register each batch with harvest date, location, and floral type. GPS coordinates and beekeeper profiles create an authentic origin story.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start animate-slide-up">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-accent flex items-center justify-center text-accent-foreground font-bold text-lg">
                2
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Lab Testing & Verification</h3>
                <p className="text-muted-foreground">
                  Independent laboratories test pollen count, moisture, and sugar profiles. Results are uploaded and permanently linked to the batch with VERIFIED or FLAGGED status.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start animate-slide-up">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
                3
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Supply Chain Tracking</h3>
                <p className="text-muted-foreground">
                  Every step from processing to packaging to distribution is recorded with timestamps and locations, creating a complete audit trail.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start animate-slide-up">
              <div className="flex-shrink-0 w-12 h-12 rounded-full bg-accent flex items-center justify-center text-accent-foreground font-bold text-lg">
                4
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Consumer Verification</h3>
                <p className="text-muted-foreground">
                  Scan the QR code on your jar to instantly access the complete journey, lab results, and Certificate of Authenticity. Meet your beekeeper and verify purity.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="container py-20">
        <div className="glass-card rounded-3xl p-12 max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-8">Trusted by Premium Honey Producers</h2>
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="text-4xl font-bold text-primary mb-2">10,000+</div>
              <div className="text-muted-foreground">Batches Verified</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-accent mb-2">500+</div>
              <div className="text-muted-foreground">Producers</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary mb-2">98%</div>
              <div className="text-muted-foreground">Verification Rate</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-accent mb-2">50+</div>
              <div className="text-muted-foreground">Partner Labs</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container py-20">
        <div className="bg-forest-gradient rounded-3xl p-12 max-w-4xl mx-auto text-center text-white">
          <Leaf className="h-16 w-16 mx-auto mb-6 opacity-90" />
          <h2 className="text-4xl font-bold mb-4">Join the Authenticity Revolution</h2>
          <p className="text-xl mb-8 opacity-90">
            Protect your brand and build consumer trust with blockchain-verified traceability
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Button 
              size="lg" 
              variant="secondary"
              onClick={() => setLocation("/dashboard")}
              className="h-14 px-8 text-lg"
            >
              Get Started as a Producer
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              onClick={() => setLocation("/beekeeper-onboarding")}
              className="h-14 px-8 text-lg border-white/30 text-white hover:bg-white/10"
            >
              Register as a Beekeeper
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="container py-12 border-t border-border/50">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Droplets className="h-6 w-6 text-primary" />
            <span className="font-semibold">VeriTrace</span>
          </div>
          <div className="text-sm text-muted-foreground">
            © 2024 VeriTrace. Blockchain-verified honey authenticity.
          </div>
          <div className="flex gap-6 text-sm">
            <a href="#" className="text-muted-foreground hover:text-foreground transition-smooth">
              Privacy
            </a>
            <a href="#" className="text-muted-foreground hover:text-foreground transition-smooth">
              Terms
            </a>
            <a href="#" className="text-muted-foreground hover:text-foreground transition-smooth">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
