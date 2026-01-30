import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  Filter,
  MapPin,
  Calendar,
  Droplets,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ChevronRight,
} from "lucide-react";
import { useLocation } from "wouter";

export default function Explorer() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [floralTypeFilter, setFloralTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: batches, isLoading } = trpc.batches.getAll.useQuery();

  // Filter batches based on search and filters
  const filteredBatches = batches?.filter((batch) => {
    const matchesSearch =
      batch.batchNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.floralType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (typeof batch.location === "object" && 
       batch.location.address?.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesFloralType =
      floralTypeFilter === "all" || batch.floralType === floralTypeFilter;

    const matchesStatus =
      statusFilter === "all" || batch.verificationStatus === statusFilter;

    return matchesSearch && matchesFloralType && matchesStatus;
  });

  // Get unique floral types for filter
  const floralTypes = Array.from(new Set(batches?.map((b) => b.floralType) || []));

  return (
    <div className="min-h-screen bg-hero-gradient">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setLocation("/")}>
            <Droplets className="h-5 w-5 text-primary" />
            <span className="font-semibold text-gradient-gold">VeriTrace</span>
          </div>
          <nav className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => setLocation("/")}>
              Home
            </Button>
            <Button variant="ghost" onClick={() => setLocation("/explorer")}>
              Explorer
            </Button>
          </nav>
        </div>
      </header>

      <div className="container py-12 max-w-7xl">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Explore Verified Honey Batches
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Browse our collection of blockchain-verified, lab-tested honey from trusted producers
            around the world
          </p>
        </div>

        {/* Search and Filters */}
        <Card className="glass-card border-0 mb-8">
          <CardContent className="pt-6">
            <div className="grid md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Search by batch number, type, or location..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="floral-type">Floral Type</Label>
                <Select value={floralTypeFilter} onValueChange={setFloralTypeFilter}>
                  <SelectTrigger id="floral-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    {floralTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="status">Verification Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="VERIFIED">Verified</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="FLAGGED">Flagged</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results Summary */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-muted-foreground">
            {isLoading ? (
              "Loading batches..."
            ) : (
              <>
                Showing <span className="font-semibold text-foreground">{filteredBatches?.length || 0}</span> of{" "}
                <span className="font-semibold text-foreground">{batches?.length || 0}</span> batches
              </>
            )}
          </p>
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            More Filters
          </Button>
        </div>

        {/* Batch Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="glass-card border-0 animate-pulse">
                <CardContent className="p-6">
                  <div className="h-32 bg-muted rounded" />
                </CardContent>
              </Card>
            ))
          ) : filteredBatches && filteredBatches.length > 0 ? (
            filteredBatches.map((batch) => (
              <Card
                key={batch.id}
                className="glass-card border-0 hover:shadow-lg transition-shadow cursor-pointer group"
                onClick={() => setLocation(`/verify/${batch.batchNumber}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2 group-hover:text-primary transition-colors">
                        {batch.batchNumber}
                      </CardTitle>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                        <Droplets className="h-4 w-4 text-primary" />
                        <span className="font-medium">{batch.floralType}</span>
                      </div>
                    </div>
                    <Badge
                      className={
                        batch.verificationStatus === "VERIFIED"
                          ? "bg-accent text-accent-foreground"
                          : batch.verificationStatus === "FLAGGED"
                          ? "bg-destructive text-destructive-foreground"
                          : "bg-primary text-primary-foreground"
                      }
                    >
                      {batch.verificationStatus === "VERIFIED" && (
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                      )}
                      {batch.verificationStatus === "FLAGGED" && (
                        <AlertTriangle className="h-3 w-3 mr-1" />
                      )}
                      {batch.verificationStatus === "PENDING" && (
                        <Clock className="h-3 w-3 mr-1" />
                      )}
                      {batch.verificationStatus}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>
                      Harvested{" "}
                      {new Date(batch.harvestDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>

                  {typeof batch.location === "object" && batch.location.address && (
                    <div className="flex items-start gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <span className="line-clamp-2">{batch.location.address}</span>
                    </div>
                  )}

                  {batch.quantity && (
                    <div className="flex items-center gap-2 text-sm">
                      <Droplets className="h-4 w-4 text-muted-foreground" />
                      <span>{batch.quantity}</span>
                    </div>
                  )}

                  <div className="pt-3 border-t border-border">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full group-hover:bg-primary/10"
                    >
                      View Details
                      <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full">
              <Card className="glass-card border-0">
                <CardContent className="py-12 text-center">
                  <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    No batches found matching your search criteria
                  </p>
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => {
                      setSearchQuery("");
                      setFloralTypeFilter("all");
                      setStatusFilter("all");
                    }}
                  >
                    Clear Filters
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
