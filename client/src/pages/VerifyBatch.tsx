import { useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle2, 
  MapPin, 
  Calendar, 
  Droplets, 
  User, 
  Shield,
  FlaskConical,
  ArrowLeft,
  Award
} from "lucide-react";

export default function VerifyBatch() {
  const [, params] = useRoute("/verify/:batchNumber");
  const [, setLocation] = useLocation();
  const batchNumber = params?.batchNumber;

  // Mock batch data - will be replaced with tRPC query
  const batch = {
    batchNumber: batchNumber || "VT-2024-001",
    floralType: "Acacia",
    harvestDate: "2024-03-15",
    verificationStatus: "VERIFIED",
    blockchainHash: "0x7a8f9b2c4d5e6f1a3b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a",
    quantity: "50.5 kg",
    location: {
      address: "Wildflower Meadows, Vermont, USA",
      lat: 44.5588,
      lng: -72.5778,
    },
    beekeeper: {
      id: "BK-2024-001",
      name: "John Smith",
      photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
      story: "I've been keeping bees in the Vermont mountains for over 20 years. Our hives are located in pristine wildflower meadows, producing some of the finest honey in New England. Each batch is harvested with care and respect for the bees and their environment.",
    },
    supplyChain: [
      {
        event: "HARVEST",
        date: "2024-03-15",
        location: "Wildflower Meadows, Vermont",
        description: "Honey harvested from 12 hives in peak bloom season",
      },
      {
        event: "PROCESSING",
        date: "2024-03-16",
        location: "Smith Family Honey Farm, Vermont",
        description: "Cold-extracted and filtered to preserve natural enzymes",
      },
      {
        event: "PACKAGING",
        date: "2024-03-18",
        location: "Smith Family Honey Farm, Vermont",
        description: "Packaged in glass jars with tamper-proof seals",
      },
      {
        event: "DISTRIBUTION",
        date: "2024-03-20",
        location: "Regional Distribution Center, Boston",
        description: "Shipped to retail partners across New England",
      },
    ],
    labResults: {
      labName: "Vermont Honey Testing Laboratory",
      testDate: "2024-03-17",
      verificationStatus: "VERIFIED",
      pollenCount: 45000,
      moistureContent: 17.2,
      purityScore: 98,
      authenticityScore: 99,
    },
  };

  return (
    <div className="min-h-screen bg-hero-gradient">
      {/* Mobile-optimized header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container flex h-16 items-center justify-between">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setLocation("/")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-primary" />
            <span className="font-semibold text-gradient-gold">VeriTrace</span>
          </div>
        </div>
      </header>

      <div className="container py-8 max-w-4xl">
        {/* Certificate of Authenticity Badge */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-accent/10 mb-4">
            <Award className="h-12 w-12 text-accent" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Certificate of Authenticity</h1>
          <p className="text-muted-foreground">Batch #{batch.batchNumber}</p>
          <Badge className="mt-3 bg-accent text-accent-foreground text-lg px-4 py-1">
            <CheckCircle2 className="h-4 w-4 mr-2" />
            {batch.verificationStatus}
          </Badge>
        </div>

        {/* Batch Details */}
        <Card className="glass-card border-0 mb-6 animate-slide-up">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              Batch Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <Droplets className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Floral Type</p>
                  <p className="font-semibold">{batch.floralType}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Calendar className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Harvest Date</p>
                  <p className="font-semibold">
                    {new Date(batch.harvestDate).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Origin</p>
                  <p className="font-semibold">{batch.location.address}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Quantity</p>
                  <p className="font-semibold">{batch.quantity}</p>
                </div>
              </div>
            </div>
            
            <div className="pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground mb-2">Blockchain Hash</p>
              <code className="text-xs bg-muted px-2 py-1 rounded break-all">
                {batch.blockchainHash}
              </code>
            </div>
          </CardContent>
        </Card>

        {/* Animated Timeline */}
        <Card className="glass-card border-0 mb-6 animate-slide-up">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Journey from Hive to Home
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {batch.supplyChain.map((event, index) => (
                <div key={index} className="flex gap-4 animate-fade-in" style={{ animationDelay: `${index * 0.1}s` }}>
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                      {index + 1}
                    </div>
                    {index < batch.supplyChain.length - 1 && (
                      <div className="w-0.5 h-full bg-primary/30 mt-2"></div>
                    )}
                  </div>
                  <div className="flex-1 pb-6">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{event.event}</h3>
                      <Badge variant="outline" className="text-xs">
                        {new Date(event.date).toLocaleDateString()}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">{event.location}</p>
                    <p className="text-sm">{event.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Lab Results */}
        <Card className="glass-card border-0 mb-6 animate-slide-up">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-primary" />
              Laboratory Test Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg bg-accent/10">
              <span className="font-medium">Verification Status</span>
              <Badge className="bg-accent text-accent-foreground">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                {batch.labResults.verificationStatus}
              </Badge>
            </div>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-1">Purity Score</p>
                <p className="text-2xl font-bold text-primary">{batch.labResults.purityScore}%</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-1">Authenticity Score</p>
                <p className="text-2xl font-bold text-accent">{batch.labResults.authenticityScore}%</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-1">Pollen Count</p>
                <p className="text-xl font-semibold">{batch.labResults.pollenCount.toLocaleString()}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-1">Moisture Content</p>
                <p className="text-xl font-semibold">{batch.labResults.moistureContent}%</p>
              </div>
            </div>

            <div className="pt-3 border-t border-border text-sm text-muted-foreground">
              <p>Tested by: {batch.labResults.labName}</p>
              <p>Test Date: {new Date(batch.labResults.testDate).toLocaleDateString()}</p>
            </div>
          </CardContent>
        </Card>

        {/* Beekeeper Profile */}
        <Card className="glass-card border-0 mb-6 animate-slide-up">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              Meet Your Beekeeper
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-shrink-0">
                <img
                  src={batch.beekeeper.photo}
                  alt={batch.beekeeper.name}
                  className="w-32 h-32 rounded-full object-cover border-4 border-primary/20"
                />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2">{batch.beekeeper.name}</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Beekeeper ID: {batch.beekeeper.id}
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  {batch.beekeeper.story}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Trust Indicators */}
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground mb-4">
            This honey has been verified through blockchain technology and independent laboratory testing
          </p>
          <Button onClick={() => setLocation("/")} variant="outline">
            Verify Another Batch
          </Button>
        </div>
      </div>
    </div>
  );
}
