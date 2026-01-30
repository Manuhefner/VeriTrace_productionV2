import { useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeft, 
  ArrowRight,
  User,
  MapPin,
  Home,
  Award,
  CheckCircle2,
  Upload,
  Loader2,
  Sparkles
} from "lucide-react";

type OnboardingStep = "personal" | "location" | "apiary" | "certifications" | "complete";

interface PersonalInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  yearsExperience: number;
  bio: string;
  story: string;
}

interface LocationInfo {
  address: string;
  city: string;
  region: string;
  country: string;
}

interface ApiaryInfo {
  name: string;
  description: string;
  address: string;
  city: string;
  region: string;
  country: string;
  numberOfHives: number;
  floralSources: string[];
  terrain: string;
  organicCertified: boolean;
  pesticideFree: boolean;
}

interface CertificationInfo {
  certificationType: string;
  name: string;
  issuingAuthority: string;
  certificateNumber: string;
  issueDate: string;
  expiryDate: string;
}

const STEPS: { id: OnboardingStep; title: string; icon: React.ReactNode }[] = [
  { id: "personal", title: "Personal Info", icon: <User className="h-5 w-5" /> },
  { id: "location", title: "Location", icon: <MapPin className="h-5 w-5" /> },
  { id: "apiary", title: "Apiary Details", icon: <Home className="h-5 w-5" /> },
  { id: "certifications", title: "Certifications", icon: <Award className="h-5 w-5" /> },
  { id: "complete", title: "Complete", icon: <CheckCircle2 className="h-5 w-5" /> },
];

const FLORAL_OPTIONS = [
  "Acacia", "Wildflower", "Clover", "Manuka", "Orange Blossom",
  "Lavender", "Buckwheat", "Eucalyptus", "Heather", "Linden"
];

const TERRAIN_OPTIONS = [
  "Forest edge", "Meadow", "Orchard", "Mountain", "Coastal",
  "Urban garden", "Agricultural", "Wetland"
];

export default function BeekeeperOnboarding() {
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState<OnboardingStep>("personal");
  const [beekeeperId, setBeekeeperId] = useState<number | null>(null);
  
  const [personalInfo, setPersonalInfo] = useState<PersonalInfo>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    yearsExperience: 0,
    bio: "",
    story: "",
  });

  const [locationInfo, setLocationInfo] = useState<LocationInfo>({
    address: "",
    city: "",
    region: "",
    country: "Belgium",
  });

  const [apiaryInfo, setApiaryInfo] = useState<ApiaryInfo>({
    name: "",
    description: "",
    address: "",
    city: "",
    region: "",
    country: "Belgium",
    numberOfHives: 1,
    floralSources: [],
    terrain: "",
    organicCertified: false,
    pesticideFree: false,
  });

  const [certifications, setCertifications] = useState<CertificationInfo[]>([]);
  const [currentCert, setCurrentCert] = useState<CertificationInfo>({
    certificationType: "",
    name: "",
    issuingAuthority: "",
    certificateNumber: "",
    issueDate: "",
    expiryDate: "",
  });

  const createBeekeeperMutation = trpc.beekeepers.create.useMutation();
  const createApiaryMutation = trpc.apiaries.create.useMutation();
  const createCertMutation = trpc.certifications.create.useMutation();
  const completeOnboardingMutation = trpc.beekeepers.completeOnboarding.useMutation();

  const currentStepIndex = STEPS.findIndex(s => s.id === currentStep);
  const progress = ((currentStepIndex + 1) / STEPS.length) * 100;

  const handleNext = async () => {
    const stepIndex = STEPS.findIndex(s => s.id === currentStep);
    
    if (currentStep === "personal") {
      if (!personalInfo.firstName || !personalInfo.lastName) {
        toast.error("Please fill in your first and last name");
        return;
      }
      setCurrentStep("location");
    } else if (currentStep === "location") {
      // Create beekeeper with personal + location info
      try {
        const result = await createBeekeeperMutation.mutateAsync({
          ...personalInfo,
          ...locationInfo,
        });
        setBeekeeperId(result.id);
        toast.success("Profile created successfully!");
        setCurrentStep("apiary");
      } catch (error) {
        toast.error("Failed to create profile");
        return;
      }
    } else if (currentStep === "apiary") {
      if (!beekeeperId) {
        toast.error("Profile not created yet");
        return;
      }
      if (!apiaryInfo.name || !apiaryInfo.address) {
        toast.error("Please fill in apiary name and address");
        return;
      }
      try {
        await createApiaryMutation.mutateAsync({
          beekeeperId,
          ...apiaryInfo,
        });
        toast.success("Apiary registered successfully!");
        setCurrentStep("certifications");
      } catch (error) {
        toast.error("Failed to register apiary");
        return;
      }
    } else if (currentStep === "certifications") {
      // Save any pending certifications
      if (beekeeperId && certifications.length > 0) {
        for (const cert of certifications) {
          try {
            await createCertMutation.mutateAsync({
              beekeeperId,
              certificationType: cert.certificationType as any,
              name: cert.name,
              issuingAuthority: cert.issuingAuthority,
              certificateNumber: cert.certificateNumber || undefined,
              issueDate: cert.issueDate,
              expiryDate: cert.expiryDate || undefined,
            });
          } catch (error) {
            console.error("Failed to save certification:", error);
          }
        }
      }
      
      // Complete onboarding
      if (beekeeperId) {
        try {
          await completeOnboardingMutation.mutateAsync({ beekeeperId });
          toast.success("Onboarding completed!");
        } catch (error) {
          console.error("Failed to complete onboarding:", error);
        }
      }
      setCurrentStep("complete");
    } else if (stepIndex < STEPS.length - 1) {
      setCurrentStep(STEPS[stepIndex + 1].id);
    }
  };

  const handleBack = () => {
    const stepIndex = STEPS.findIndex(s => s.id === currentStep);
    if (stepIndex > 0) {
      setCurrentStep(STEPS[stepIndex - 1].id);
    }
  };

  const addCertification = () => {
    if (!currentCert.certificationType || !currentCert.name || !currentCert.issuingAuthority || !currentCert.issueDate) {
      toast.error("Please fill in all required certification fields");
      return;
    }
    setCertifications([...certifications, currentCert]);
    setCurrentCert({
      certificationType: "",
      name: "",
      issuingAuthority: "",
      certificateNumber: "",
      issueDate: "",
      expiryDate: "",
    });
    toast.success("Certification added!");
  };

  const toggleFloralSource = (source: string) => {
    if (apiaryInfo.floralSources.includes(source)) {
      setApiaryInfo({
        ...apiaryInfo,
        floralSources: apiaryInfo.floralSources.filter(s => s !== source),
      });
    } else {
      setApiaryInfo({
        ...apiaryInfo,
        floralSources: [...apiaryInfo.floralSources, source],
      });
    }
  };

  const isLoading = createBeekeeperMutation.isPending || createApiaryMutation.isPending || 
                    createCertMutation.isPending || completeOnboardingMutation.isPending;

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-green-50">
      {/* Header */}
      <header className="border-b border-amber-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </Button>
            </Link>
            <div className="h-6 w-px bg-amber-200" />
            <h1 className="text-xl font-semibold text-forest-800">Beekeeper Onboarding</h1>
          </div>
        </div>
      </header>

      <main className="container py-8 max-w-4xl">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between mb-4">
            {STEPS.map((step, index) => (
              <div 
                key={step.id}
                className={`flex flex-col items-center ${
                  index <= currentStepIndex ? "text-amber-600" : "text-gray-400"
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${
                  index < currentStepIndex 
                    ? "bg-green-500 text-white" 
                    : index === currentStepIndex 
                      ? "bg-amber-500 text-white" 
                      : "bg-gray-200"
                }`}>
                  {index < currentStepIndex ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    step.icon
                  )}
                </div>
                <span className="text-xs font-medium hidden sm:block">{step.title}</span>
              </div>
            ))}
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {currentStep === "personal" && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800 flex items-center gap-2">
                    <User className="h-5 w-5 text-amber-500" />
                    Personal Information
                  </CardTitle>
                  <CardDescription>
                    Tell us about yourself. This information will be shown to consumers to build trust.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name *</Label>
                      <Input
                        id="firstName"
                        value={personalInfo.firstName}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, firstName: e.target.value })}
                        placeholder="Enter your first name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name *</Label>
                      <Input
                        id="lastName"
                        value={personalInfo.lastName}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, lastName: e.target.value })}
                        placeholder="Enter your last name"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={personalInfo.email}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, email: e.target.value })}
                        placeholder="your@email.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        value={personalInfo.phone}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, phone: e.target.value })}
                        placeholder="+32 xxx xxx xxx"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="yearsExperience">Years of Beekeeping Experience</Label>
                    <Input
                      id="yearsExperience"
                      type="number"
                      min="0"
                      value={personalInfo.yearsExperience}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, yearsExperience: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">Short Bio</Label>
                    <Textarea
                      id="bio"
                      value={personalInfo.bio}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, bio: e.target.value })}
                      placeholder="A brief introduction about yourself..."
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="story">Your Beekeeping Story</Label>
                    <Textarea
                      id="story"
                      value={personalInfo.story}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, story: e.target.value })}
                      placeholder="Share your journey into beekeeping. What inspired you? What makes your honey special?"
                      rows={5}
                    />
                    <p className="text-xs text-muted-foreground">
                      This story will be shown to consumers when they scan your honey's QR code.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {currentStep === "location" && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800 flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-amber-500" />
                    Your Location
                  </CardTitle>
                  <CardDescription>
                    Where are you based? This helps us connect you with local producers.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="address">Street Address</Label>
                    <Input
                      id="address"
                      value={locationInfo.address}
                      onChange={(e) => setLocationInfo({ ...locationInfo, address: e.target.value })}
                      placeholder="Enter your street address"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        value={locationInfo.city}
                        onChange={(e) => setLocationInfo({ ...locationInfo, city: e.target.value })}
                        placeholder="e.g., Ghent"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="region">Region/Province</Label>
                      <Input
                        id="region"
                        value={locationInfo.region}
                        onChange={(e) => setLocationInfo({ ...locationInfo, region: e.target.value })}
                        placeholder="e.g., East Flanders"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="country">Country</Label>
                    <Select 
                      value={locationInfo.country} 
                      onValueChange={(v) => setLocationInfo({ ...locationInfo, country: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Belgium">Belgium</SelectItem>
                        <SelectItem value="Netherlands">Netherlands</SelectItem>
                        <SelectItem value="Germany">Germany</SelectItem>
                        <SelectItem value="France">France</SelectItem>
                        <SelectItem value="Luxembourg">Luxembourg</SelectItem>
                        <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                    <p className="text-sm text-amber-800">
                      <strong>Note:</strong> Your address will be automatically geocoded to display your location on the supply chain map.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {currentStep === "apiary" && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800 flex items-center gap-2">
                    <Home className="h-5 w-5 text-amber-500" />
                    Apiary Details
                  </CardTitle>
                  <CardDescription>
                    Tell us about your bee yard. You can add more apiaries later.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="apiaryName">Apiary Name *</Label>
                      <Input
                        id="apiaryName"
                        value={apiaryInfo.name}
                        onChange={(e) => setApiaryInfo({ ...apiaryInfo, name: e.target.value })}
                        placeholder="e.g., Sunny Meadow Apiary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="numberOfHives">Number of Hives</Label>
                      <Input
                        id="numberOfHives"
                        type="number"
                        min="1"
                        value={apiaryInfo.numberOfHives}
                        onChange={(e) => setApiaryInfo({ ...apiaryInfo, numberOfHives: parseInt(e.target.value) || 1 })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="apiaryDescription">Description</Label>
                    <Textarea
                      id="apiaryDescription"
                      value={apiaryInfo.description}
                      onChange={(e) => setApiaryInfo({ ...apiaryInfo, description: e.target.value })}
                      placeholder="Describe your apiary location and environment..."
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="apiaryAddress">Apiary Address *</Label>
                    <Input
                      id="apiaryAddress"
                      value={apiaryInfo.address}
                      onChange={(e) => setApiaryInfo({ ...apiaryInfo, address: e.target.value })}
                      placeholder="Enter the apiary location"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-2">
                      <Label htmlFor="apiaryCity">City</Label>
                      <Input
                        id="apiaryCity"
                        value={apiaryInfo.city}
                        onChange={(e) => setApiaryInfo({ ...apiaryInfo, city: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="apiaryRegion">Region</Label>
                      <Input
                        id="apiaryRegion"
                        value={apiaryInfo.region}
                        onChange={(e) => setApiaryInfo({ ...apiaryInfo, region: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="apiaryCountry">Country</Label>
                      <Select 
                        value={apiaryInfo.country} 
                        onValueChange={(v) => setApiaryInfo({ ...apiaryInfo, country: v })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Belgium">Belgium</SelectItem>
                          <SelectItem value="Netherlands">Netherlands</SelectItem>
                          <SelectItem value="Germany">Germany</SelectItem>
                          <SelectItem value="France">France</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Floral Sources</Label>
                    <div className="flex flex-wrap gap-2">
                      {FLORAL_OPTIONS.map((source) => (
                        <Button
                          key={source}
                          type="button"
                          variant={apiaryInfo.floralSources.includes(source) ? "default" : "outline"}
                          size="sm"
                          onClick={() => toggleFloralSource(source)}
                          className={apiaryInfo.floralSources.includes(source) ? "bg-amber-500 hover:bg-amber-600" : ""}
                        >
                          {source}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="terrain">Terrain Type</Label>
                    <Select 
                      value={apiaryInfo.terrain} 
                      onValueChange={(v) => setApiaryInfo({ ...apiaryInfo, terrain: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select terrain type" />
                      </SelectTrigger>
                      <SelectContent>
                        {TERRAIN_OPTIONS.map((terrain) => (
                          <SelectItem key={terrain} value={terrain}>{terrain}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-6">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="organicCertified"
                        checked={apiaryInfo.organicCertified}
                        onCheckedChange={(checked) => setApiaryInfo({ ...apiaryInfo, organicCertified: !!checked })}
                      />
                      <Label htmlFor="organicCertified" className="cursor-pointer">Organic Certified</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="pesticideFree"
                        checked={apiaryInfo.pesticideFree}
                        onCheckedChange={(checked) => setApiaryInfo({ ...apiaryInfo, pesticideFree: !!checked })}
                      />
                      <Label htmlFor="pesticideFree" className="cursor-pointer">Pesticide-Free Area</Label>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {currentStep === "certifications" && (
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="text-forest-800 flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-500" />
                    Certifications
                  </CardTitle>
                  <CardDescription>
                    Add your beekeeping certifications and licenses. These help verify your credentials.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {certifications.length > 0 && (
                    <div className="space-y-2">
                      <Label>Added Certifications</Label>
                      <div className="space-y-2">
                        {certifications.map((cert, index) => (
                          <div key={index} className="p-3 bg-green-50 rounded-lg border border-green-200 flex items-center justify-between">
                            <div>
                              <p className="font-medium text-green-800">{cert.name}</p>
                              <p className="text-sm text-green-600">{cert.issuingAuthority}</p>
                            </div>
                            <CheckCircle2 className="h-5 w-5 text-green-500" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-4 border border-dashed border-amber-300 rounded-lg space-y-4">
                    <h4 className="font-medium text-forest-800">Add New Certification</h4>
                    
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Certification Type *</Label>
                        <Select 
                          value={currentCert.certificationType} 
                          onValueChange={(v) => setCurrentCert({ ...currentCert, certificationType: v })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="ORGANIC">Organic Certification</SelectItem>
                            <SelectItem value="BEEKEEPING_LICENSE">Beekeeping License</SelectItem>
                            <SelectItem value="FOOD_SAFETY">Food Safety Certificate</SelectItem>
                            <SelectItem value="QUALITY_ASSURANCE">Quality Assurance</SelectItem>
                            <SelectItem value="TRAINING_CERTIFICATE">Training Certificate</SelectItem>
                            <SelectItem value="ASSOCIATION_MEMBERSHIP">Association Membership</SelectItem>
                            <SelectItem value="OTHER">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Certificate Name *</Label>
                        <Input
                          value={currentCert.name}
                          onChange={(e) => setCurrentCert({ ...currentCert, name: e.target.value })}
                          placeholder="e.g., Organic Honey Producer"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Issuing Authority *</Label>
                        <Input
                          value={currentCert.issuingAuthority}
                          onChange={(e) => setCurrentCert({ ...currentCert, issuingAuthority: e.target.value })}
                          placeholder="e.g., Belgian Beekeepers Association"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Certificate Number</Label>
                        <Input
                          value={currentCert.certificateNumber}
                          onChange={(e) => setCurrentCert({ ...currentCert, certificateNumber: e.target.value })}
                          placeholder="Optional"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>Issue Date *</Label>
                        <Input
                          type="date"
                          value={currentCert.issueDate}
                          onChange={(e) => setCurrentCert({ ...currentCert, issueDate: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Expiry Date</Label>
                        <Input
                          type="date"
                          value={currentCert.expiryDate}
                          onChange={(e) => setCurrentCert({ ...currentCert, expiryDate: e.target.value })}
                        />
                      </div>
                    </div>

                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={addCertification}
                      className="w-full"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Add Certification
                    </Button>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    You can skip this step and add certifications later. Certifications are optional but help build trust with consumers.
                  </p>
                </CardContent>
              </Card>
            )}

            {currentStep === "complete" && (
              <Card className="glass-card text-center">
                <CardContent className="pt-12 pb-8">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", duration: 0.5 }}
                    className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
                  >
                    <Sparkles className="h-12 w-12 text-green-600" />
                  </motion.div>
                  
                  <h2 className="text-3xl font-bold text-forest-800 mb-4">
                    Welcome to VeriTrace!
                  </h2>
                  <p className="text-lg text-muted-foreground mb-8 max-w-md mx-auto">
                    Your beekeeper profile has been created successfully. You're now part of our trusted network of honey producers.
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2 max-w-md mx-auto">
                    <Button 
                      onClick={() => setLocation("/dashboard")}
                      className="bg-amber-500 hover:bg-amber-600"
                    >
                      Go to Dashboard
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => setLocation("/")}
                    >
                      Back to Home
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        {currentStep !== "complete" && (
          <div className="flex justify-between mt-8">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === "personal" || isLoading}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <Button
              onClick={handleNext}
              disabled={isLoading}
              className="bg-amber-500 hover:bg-amber-600"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : currentStep === "certifications" ? (
                <>
                  Complete Setup
                  <CheckCircle2 className="h-4 w-4 ml-2" />
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
