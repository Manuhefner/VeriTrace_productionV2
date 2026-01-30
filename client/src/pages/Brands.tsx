import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Building2,
  Plus,
  Globe,
  Calendar,
  FileText,
  ChevronRight,
  Network,
  Loader2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Link } from "wouter";
import BrandLogoUpload from "@/components/BrandLogoUpload";
import AcquisitionTimeline from "@/components/AcquisitionTimeline";

export default function Brands() {
  const { user } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedParentId, setSelectedParentId] = useState<number | null>(null);
  const [logoUploadBrandId, setLogoUploadBrandId] = useState<number | null>(null);

  const { data: brands, isLoading, refetch } = trpc.brands.getAll.useQuery();

  const createBrandMutation = trpc.brands.create.useMutation({
    onSuccess: () => {
      toast.success("Brand created successfully!");
      setIsCreateOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to create brand: ${error.message}`);
    },
  });

  const [brandForm, setBrandForm] = useState({
    name: "",
    code: "",
    country: "",
    registrationNumber: "",
    vatNumber: "",
    headquarters: "",
    website: "",
    contactEmail: "",
    acquisitionDate: "",
    acquisitionNotes: "",
    isActive: "active" as "active" | "inactive" | "merged",
  });

  const handleCreateBrand = () => {
    if (!brandForm.name || !brandForm.code || !brandForm.country) {
      toast.error("Please fill in required fields");
      return;
    }

    createBrandMutation.mutate({
      ...brandForm,
      parentBrandId: selectedParentId || undefined,
    });
  };

  const resetForm = () => {
    setBrandForm({
      name: "",
      code: "",
      country: "",
      registrationNumber: "",
      vatNumber: "",
      headquarters: "",
      website: "",
      contactEmail: "",
      acquisitionDate: "",
      acquisitionNotes: "",
      isActive: "active",
    });
    setSelectedParentId(null);
  };

  // Separate parent brands and subsidiaries
  const parentBrands = brands?.filter((b) => !b.parentBrandId) || [];
  const subsidiaries = brands?.filter((b) => b.parentBrandId) || [];

  const getSubsidiariesForBrand = (brandId: number) => {
    return subsidiaries.filter((s) => s.parentBrandId === brandId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "inactive":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
      case "merged":
        return "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Please log in to manage brands.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-green-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <span className="text-amber-600 hover:text-amber-700 cursor-pointer">
                ← Back to Dashboard
              </span>
            </Link>
            <h1 className="text-xl font-bold text-forest-800">Brand Management</h1>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-amber-500 hover:bg-amber-600" onClick={resetForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Brand
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Brand</DialogTitle>
                <DialogDescription>
                  Register a new brand or subsidiary for multi-brand batch management.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Brand Name *</Label>
                    <Input
                      id="name"
                      placeholder="e.g., De Traay"
                      value={brandForm.name}
                      onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="code">Brand Code *</Label>
                    <Input
                      id="code"
                      placeholder="e.g., DETRAAY"
                      value={brandForm.code}
                      onChange={(e) => setBrandForm({ ...brandForm, code: e.target.value.toUpperCase() })}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="country">Country *</Label>
                    <Input
                      id="country"
                      placeholder="e.g., Belgium"
                      value={brandForm.country}
                      onChange={(e) => setBrandForm({ ...brandForm, country: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="parentBrand">Parent Brand (if subsidiary)</Label>
                    <Select
                      value={selectedParentId?.toString() || "none"}
                      onValueChange={(v) => setSelectedParentId(v === "none" ? null : parseInt(v))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select parent brand" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No parent (Independent)</SelectItem>
                        {parentBrands.map((brand) => (
                          <SelectItem key={brand.id} value={brand.id.toString()}>
                            {brand.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="registrationNumber">Registration Number</Label>
                    <Input
                      id="registrationNumber"
                      placeholder="Business registration"
                      value={brandForm.registrationNumber}
                      onChange={(e) => setBrandForm({ ...brandForm, registrationNumber: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="vatNumber">VAT Number</Label>
                    <Input
                      id="vatNumber"
                      placeholder="e.g., BE0123456789"
                      value={brandForm.vatNumber}
                      onChange={(e) => setBrandForm({ ...brandForm, vatNumber: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="headquarters">Headquarters Address</Label>
                  <Textarea
                    id="headquarters"
                    placeholder="Full address"
                    value={brandForm.headquarters}
                    onChange={(e) => setBrandForm({ ...brandForm, headquarters: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="website">Website</Label>
                    <Input
                      id="website"
                      placeholder="https://example.com"
                      value={brandForm.website}
                      onChange={(e) => setBrandForm({ ...brandForm, website: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="contactEmail">Contact Email</Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      placeholder="contact@example.com"
                      value={brandForm.contactEmail}
                      onChange={(e) => setBrandForm({ ...brandForm, contactEmail: e.target.value })}
                    />
                  </div>
                </div>

                {selectedParentId && (
                  <div className="border-t pt-4 mt-2">
                    <h4 className="font-medium mb-3">Acquisition Details</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="acquisitionDate">Acquisition Date</Label>
                        <Input
                          id="acquisitionDate"
                          type="date"
                          value={brandForm.acquisitionDate}
                          onChange={(e) => setBrandForm({ ...brandForm, acquisitionDate: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="isActive">Status</Label>
                        <Select
                          value={brandForm.isActive}
                          onValueChange={(v) => setBrandForm({ ...brandForm, isActive: v as any })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                            <SelectItem value="merged">Merged</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="mt-4">
                      <Label htmlFor="acquisitionNotes">Acquisition Notes</Label>
                      <Textarea
                        id="acquisitionNotes"
                        placeholder="Details about the acquisition..."
                        value={brandForm.acquisitionNotes}
                        onChange={(e) => setBrandForm({ ...brandForm, acquisitionNotes: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                <Button
                  onClick={handleCreateBrand}
                  disabled={createBrandMutation.isPending}
                  className="w-full bg-amber-500 hover:bg-amber-600"
                >
                  {createBrandMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Brand"
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-8">
        <Tabs defaultValue="hierarchy" className="space-y-6">
          <TabsList className="glass-card">
            <TabsTrigger value="hierarchy">
              <Network className="mr-2 h-4 w-4" />
              Brand Hierarchy
            </TabsTrigger>
            <TabsTrigger value="all">
              <Building2 className="mr-2 h-4 w-4" />
              All Brands
            </TabsTrigger>
            <TabsTrigger value="timeline">
              <Calendar className="mr-2 h-4 w-4" />
              Acquisition Timeline
            </TabsTrigger>
          </TabsList>

          {/* Hierarchy View */}
          <TabsContent value="hierarchy" className="space-y-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
              </div>
            ) : parentBrands.length === 0 ? (
              <Card className="glass-card">
                <CardContent className="py-12 text-center">
                  <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Brands Yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Start by adding your first brand to manage multi-brand operations.
                  </p>
                  <Button
                    onClick={() => setIsCreateOpen(true)}
                    className="bg-amber-500 hover:bg-amber-600"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add First Brand
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {parentBrands.map((brand) => {
                  const subs = getSubsidiariesForBrand(brand.id);
                  return (
                    <Card key={brand.id} className="glass-card overflow-hidden">
                      <CardHeader className="bg-gradient-to-r from-amber-50 to-amber-100/50">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-4">
                            {brand.logo ? (
                              <img
                                src={brand.logo}
                                alt={`${brand.name} logo`}
                                className="w-12 h-12 object-contain rounded-lg bg-white p-1 border"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center">
                                <Building2 className="h-6 w-6 text-amber-600" />
                              </div>
                            )}
                            <div>
                            <CardTitle className="flex items-center gap-2">
                              {brand.name}
                              <Badge variant="outline" className="ml-2">
                                {brand.code}
                              </Badge>
                            </CardTitle>
                            <CardDescription className="mt-1">
                              <span className="flex items-center gap-4">
                                <span className="flex items-center gap-1">
                                  <Globe className="h-3 w-3" />
                                  {brand.country}
                                </span>
                                {brand.vatNumber && (
                                  <span className="flex items-center gap-1">
                                    <FileText className="h-3 w-3" />
                                    {brand.vatNumber}
                                  </span>
                                )}
                              </span>
                            </CardDescription>
                            </div>
                          </div>
                          <Badge className={getStatusColor(brand.isActive)}>
                            {brand.isActive}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4">
                        {brand.headquarters && (
                          <p className="text-sm text-muted-foreground mb-4">
                            {brand.headquarters}
                          </p>
                        )}

                        {subs.length > 0 && (
                          <div className="mt-4">
                            <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                              <ChevronRight className="h-4 w-4" />
                              Subsidiaries ({subs.length})
                            </h4>
                            <div className="grid gap-3 pl-4 border-l-2 border-amber-200">
                              {subs.map((sub) => (
                                <div
                                  key={sub.id}
                                  className="flex items-center justify-between p-3 rounded-lg bg-white/50 border"
                                >
                                  <div className="flex items-center gap-3">
                                    {sub.logo ? (
                                      <img
                                        src={sub.logo}
                                        alt={`${sub.name} logo`}
                                        className="w-8 h-8 object-contain rounded bg-white p-0.5 border"
                                      />
                                    ) : (
                                      <div className="w-8 h-8 rounded bg-amber-50 flex items-center justify-center">
                                        <Building2 className="h-4 w-4 text-amber-500" />
                                      </div>
                                    )}
                                    <div>
                                    <p className="font-medium flex items-center gap-2">
                                      {sub.name}
                                      <Badge variant="outline" className="text-xs">
                                        {sub.code}
                                      </Badge>
                                    </p>
                                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                                      <Globe className="h-3 w-3" />
                                      {sub.country}
                                      {sub.acquisitionDate && (
                                        <>
                                          <Calendar className="h-3 w-3 ml-2" />
                                          Acquired{" "}
                                          {new Date(sub.acquisitionDate).toLocaleDateString()}
                                        </>
                                      )}
                                    </p>
                                    </div>
                                  </div>
                                  <Badge className={getStatusColor(sub.isActive)}>
                                    {sub.isActive}
                                  </Badge>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex gap-2 mt-4 flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedParentId(brand.id);
                              resetForm();
                              setIsCreateOpen(true);
                            }}
                          >
                            <Plus className="mr-1 h-3 w-3" />
                            Add Subsidiary
                          </Button>
                          <Dialog open={logoUploadBrandId === brand.id} onOpenChange={(open) => setLogoUploadBrandId(open ? brand.id : null)}>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Upload className="mr-1 h-3 w-3" />
                                {brand.logo ? 'Change Logo' : 'Upload Logo'}
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Upload Brand Logo</DialogTitle>
                                <DialogDescription>
                                  Upload a logo for {brand.name}. Supported formats: JPEG, PNG, WebP, SVG (max 2MB).
                                </DialogDescription>
                              </DialogHeader>
                              <BrandLogoUpload
                                brandId={brand.id}
                                currentLogo={brand.logo}
                                onUploadComplete={() => {
                                  setLogoUploadBrandId(null);
                                  refetch();
                                }}
                              />
                            </DialogContent>
                          </Dialog>
                          {brand.website && (
                            <Button variant="outline" size="sm" asChild>
                              <a href={brand.website} target="_blank" rel="noopener noreferrer">
                                <Globe className="mr-1 h-3 w-3" />
                                Website
                              </a>
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* All Brands View */}
          <TabsContent value="all">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {brands?.map((brand) => (
                  <Card key={brand.id} className="glass-card">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg">{brand.name}</CardTitle>
                        <Badge className={getStatusColor(brand.isActive)}>
                          {brand.isActive}
                        </Badge>
                      </div>
                      <CardDescription>
                        <Badge variant="outline">{brand.code}</Badge>
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 text-sm">
                        <p className="flex items-center gap-2">
                          <Globe className="h-4 w-4 text-muted-foreground" />
                          {brand.country}
                        </p>
                        {brand.vatNumber && (
                          <p className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            {brand.vatNumber}
                          </p>
                        )}
                        {brand.parentBrandId && (
                          <p className="flex items-center gap-2 text-amber-600">
                            <Network className="h-4 w-4" />
                            Subsidiary
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Timeline View */}
          <TabsContent value="timeline">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
              </div>
            ) : (
              <AcquisitionTimeline brands={brands || []} />
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
