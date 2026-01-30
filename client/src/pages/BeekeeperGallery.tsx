import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Search, 
  MapPin, 
  Flower2, 
  Award,
  ChevronRight,
  Users,
  Hexagon,
  Heart,
  ArrowLeft
} from "lucide-react";

// Type definitions based on schema
interface Beekeeper {
  id: number;
  userId: number | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  photoUrl: string | null;
  bio: string | null;
  story: string | null;
  yearsExperience: number | null;
  address: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  coordinates: { lat: number; lng: number } | null;
  certifications: Array<{
    name: string;
    issuedBy: string;
    issueDate: string;
    expiryDate?: string;
    documentUrl?: string;
  }> | null;
  primaryBrandId: number | null;
  status: "PENDING" | "APPROVED" | "SUSPENDED";
  onboardingCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface Apiary {
  id: number;
  beekeeperId: number;
  name: string;
  description: string | null;
  address: string;
  city: string | null;
  region: string | null;
  country: string | null;
  coordinates: { lat: number; lng: number };
  hiveCount: number | null;
  floralSources: string | null;
  terrain: string | null;
  altitude: number | null;
  organicCertified: boolean | null;
  pesticideFree: boolean | null;
  photos: string[] | null;
  status: "ACTIVE" | "INACTIVE" | "SEASONAL";
  createdAt: Date;
  updatedAt: Date;
}

export default function BeekeeperGallery() {
  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: beekeepers, isLoading } = trpc.beekeepers.getAll.useQuery();
  const { data: apiaries } = trpc.apiaries.getAll.useQuery();

  // Get unique regions from beekeepers
  const regions = beekeepers 
    ? Array.from(new Set((beekeepers as Beekeeper[]).map(b => b.region).filter(Boolean)))
    : [];

  // Filter beekeepers - only show approved ones publicly
  const filteredBeekeepers = beekeepers?.filter((beekeeper) => {
    const b = beekeeper as Beekeeper;
    const fullName = `${b.firstName} ${b.lastName}`.toLowerCase();
    const matchesSearch = fullName.includes(searchQuery.toLowerCase());
    const matchesRegion = regionFilter === "all" || b.region === regionFilter;
    const matchesStatus = statusFilter === "all" || b.status === statusFilter;
    // Only show approved beekeepers publicly
    return matchesSearch && matchesRegion && matchesStatus && b.status === "APPROVED";
  }) || [];

  // Get apiaries for a beekeeper
  const getBeekeeperApiaries = (beekeeperId: number): Apiary[] => {
    return (apiaries as Apiary[] | undefined)?.filter(a => a.beekeeperId === beekeeperId) || [];
  };

  // Calculate total hives for a beekeeper
  const getTotalHives = (beekeeperId: number): number => {
    const beekeeperApiaries = getBeekeeperApiaries(beekeeperId);
    return beekeeperApiaries.reduce((sum, a) => sum + (a.hiveCount || 0), 0);
  };

  // Get floral sources for a beekeeper
  const getFloralSources = (beekeeperId: number): string[] => {
    const beekeeperApiaries = getBeekeeperApiaries(beekeeperId);
    const sources = beekeeperApiaries
      .flatMap(a => a.floralSources?.split(",").map(s => s.trim()) || [])
      .filter(Boolean);
    return Array.from(new Set(sources)).slice(0, 3);
  };

  // Check if beekeeper has organic certified apiaries
  const hasOrganicApiaries = (beekeeperId: number): boolean => {
    const beekeeperApiaries = getBeekeeperApiaries(beekeeperId);
    return beekeeperApiaries.some(a => a.organicCertified);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-green-50">
      {/* Header */}
      <header className="border-b border-amber-100 bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Hexagon className="h-6 w-6 text-amber-500 fill-amber-100" />
              <span className="text-xl font-bold text-amber-600">VeriTrace</span>
            </div>
          </div>
          <nav className="flex items-center gap-6">
            <Link href="/" className="text-gray-600 hover:text-amber-600 transition-colors">
              Home
            </Link>
            <Link href="/explorer" className="text-gray-600 hover:text-amber-600 transition-colors">
              Explore Honey
            </Link>
            <Link href="/beekeeper-onboarding">
              <Button className="bg-amber-500 hover:bg-amber-600">
                Join as Beekeeper
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 bg-gradient-to-b from-amber-100/50 to-transparent">
        <div className="container text-center">
          <Badge className="bg-green-100 text-green-700 mb-4">
            <Users className="h-3 w-3 mr-1" />
            Meet Our Beekeepers
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            The Guardians of
            <span className="text-amber-500"> Pure Honey</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
            Discover the passionate beekeepers behind every jar. Their dedication to sustainable 
            practices and traditional methods ensures the highest quality honey.
          </p>
          
          {/* Stats */}
          <div className="flex justify-center gap-12 mb-8">
            <div className="text-center">
              <p className="text-3xl font-bold text-amber-600">{filteredBeekeepers.length}</p>
              <p className="text-sm text-gray-500">Verified Beekeepers</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{apiaries?.length || 0}</p>
              <p className="text-sm text-gray-500">Active Apiaries</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-amber-600">
                {filteredBeekeepers.reduce((sum, b) => sum + getTotalHives((b as Beekeeper).id), 0)}
              </p>
              <p className="text-sm text-gray-500">Total Hives</p>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 border-b border-amber-100">
        <div className="container">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search beekeepers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={regionFilter} onValueChange={setRegionFilter}>
                <SelectTrigger className="w-48">
                  <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                  <SelectValue placeholder="All Regions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Regions</SelectItem>
                  {regions.map((region) => (
                    <SelectItem key={region as string} value={region as string}>{region as string}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-sm text-gray-500">
              Showing {filteredBeekeepers.length} verified beekeepers
            </p>
          </div>
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="py-12">
        <div className="container">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="glass-card animate-pulse">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="w-20 h-20 rounded-full bg-amber-100" />
                      <div className="flex-1 space-y-2">
                        <div className="h-5 bg-amber-100 rounded w-3/4" />
                        <div className="h-4 bg-amber-50 rounded w-1/2" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredBeekeepers.length === 0 ? (
            <div className="text-center py-16">
              <Hexagon className="h-16 w-16 mx-auto mb-4 text-amber-200" />
              <h3 className="text-xl font-semibold text-gray-700 mb-2">No beekeepers found</h3>
              <p className="text-gray-500 mb-6">Try adjusting your search or filters</p>
              <Button variant="outline" onClick={() => {
                setSearchQuery("");
                setRegionFilter("all");
              }}>
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBeekeepers.map((beekeeperData) => {
                const beekeeper = beekeeperData as Beekeeper;
                const beekeeperApiaries = getBeekeeperApiaries(beekeeper.id);
                const totalHives = getTotalHives(beekeeper.id);
                const floralSources = getFloralSources(beekeeper.id);
                const isOrganic = hasOrganicApiaries(beekeeper.id);
                const fullName = `${beekeeper.firstName} ${beekeeper.lastName}`;

                return (
                  <Card 
                    key={beekeeper.id} 
                    className="glass-card hover:shadow-lg transition-all duration-300 group overflow-hidden"
                  >
                    <CardContent className="p-0">
                      {/* Header with photo */}
                      <div className="relative h-32 bg-gradient-to-br from-amber-400 to-amber-600">
                        <div className="absolute -bottom-10 left-6">
                          {beekeeper.photoUrl ? (
                            <img
                              src={beekeeper.photoUrl}
                              alt={fullName}
                              className="w-20 h-20 rounded-full border-4 border-white object-cover shadow-lg"
                            />
                          ) : (
                            <div className="w-20 h-20 rounded-full border-4 border-white bg-amber-100 flex items-center justify-center shadow-lg">
                              <Hexagon className="h-10 w-10 text-amber-500" />
                            </div>
                          )}
                        </div>
                        {isOrganic && (
                          <Badge className="absolute top-3 right-3 bg-green-500">
                            <Award className="h-3 w-3 mr-1" />
                            Organic
                          </Badge>
                        )}
                      </div>

                      {/* Content */}
                      <div className="pt-12 px-6 pb-6">
                        <h3 className="text-xl font-bold text-gray-900 mb-1">{fullName}</h3>
                        <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                          <MapPin className="h-4 w-4" />
                          <span>{beekeeper.region || beekeeper.city || beekeeper.country || "Belgium"}</span>
                          {beekeeper.yearsExperience && (
                            <>
                              <span className="text-gray-300">•</span>
                              <span>{beekeeper.yearsExperience} years experience</span>
                            </>
                          )}
                        </div>

                        {/* Bio/Story excerpt */}
                        {(beekeeper.bio || beekeeper.story) && (
                          <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                            {beekeeper.bio || beekeeper.story}
                          </p>
                        )}

                        {/* Stats row */}
                        <div className="flex items-center gap-4 mb-4 text-sm">
                          <div className="flex items-center gap-1 text-amber-600">
                            <Hexagon className="h-4 w-4" />
                            <span className="font-medium">{totalHives} hives</span>
                          </div>
                          <div className="flex items-center gap-1 text-green-600">
                            <MapPin className="h-4 w-4" />
                            <span className="font-medium">{beekeeperApiaries.length} apiaries</span>
                          </div>
                        </div>

                        {/* Floral sources */}
                        {floralSources.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {floralSources.map((source, idx) => (
                              <Badge key={idx} variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                <Flower2 className="h-3 w-3 mr-1" />
                                {source}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {/* Action */}
                        <Link href={`/beekeeper/${beekeeper.id}`}>
                          <Button 
                            variant="outline" 
                            className="w-full group-hover:bg-amber-50 group-hover:border-amber-300"
                          >
                            View Profile
                            <ChevronRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-br from-amber-500 to-amber-600">
        <div className="container text-center">
          <Heart className="h-12 w-12 mx-auto mb-4 text-white/80" />
          <h2 className="text-3xl font-bold text-white mb-4">
            Are You a Beekeeper?
          </h2>
          <p className="text-xl text-white/90 max-w-2xl mx-auto mb-8">
            Join our community of passionate beekeepers. Share your story, showcase your apiaries, 
            and connect with consumers who value authentic, traceable honey.
          </p>
          <Link href="/beekeeper-onboarding">
            <Button size="lg" className="bg-white text-amber-600 hover:bg-amber-50">
              <Hexagon className="h-5 w-5 mr-2" />
              Register Your Apiary
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-amber-100 bg-white/50">
        <div className="container text-center text-sm text-gray-500">
          <p>© 2024 VeriTrace. Blockchain-verified honey authenticity from hive to home.</p>
        </div>
      </footer>
    </div>
  );
}
