import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface CreateBatchWizardProps {
  open: boolean;
  onClose: () => void;
}

const FLORAL_TYPES = [
  "Acacia",
  "Manuka",
  "Wildflower",
  "Clover",
  "Orange Blossom",
  "Lavender",
  "Buckwheat",
  "Eucalyptus",
  "Heather",
  "Chestnut",
];

export default function CreateBatchWizard({ open, onClose }: CreateBatchWizardProps) {
  const [step, setStep] = useState(1);
  const [harvestDate, setHarvestDate] = useState<Date>();
  const [floralType, setFloralType] = useState("");
  const [beekeeperId, setBeekeeperId] = useState("");
  const [beekeeperName, setBeekeeperName] = useState("");
  const [beekeeperStory, setBeekeeperStory] = useState("");
  const [location, setLocation] = useState("");
  const [quantity, setQuantity] = useState("");

  const createBatchMutation = trpc.batches.create.useMutation({
    onSuccess: () => {
      toast.success("Batch created successfully with geocoded location!");
      onClose();
      resetForm();
    },
    onError: (error: { message: string }) => {
      toast.error(`Failed to create batch: ${error.message}`);
    },
  });

  const resetForm = () => {
    setStep(1);
    setHarvestDate(undefined);
    setFloralType("");
    setBeekeeperId("");
    setBeekeeperName("");
    setBeekeeperStory("");
    setLocation("");
    setQuantity("");
  };

  const handleSubmit = () => {
    if (!harvestDate || !floralType || !beekeeperId || !location) {
      toast.error("Please fill in all required fields");
      return;
    }

    createBatchMutation.mutate({
      floralType,
      harvestDate: harvestDate.toISOString(),
      beekeeperId,
      beekeeperName,
      beekeeperStory,
      location,
      quantity: quantity ? parseFloat(quantity) : undefined,
    });
  };

  const canProceedStep1 = harvestDate && floralType && beekeeperId;
  const canProceedStep2 = beekeeperName && location;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Honey Batch</DialogTitle>
          <DialogDescription>
            Step {step} of 3: Register a new honey batch for verification
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Step 1: Basic Information */}
          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-2">
                <Label htmlFor="harvestDate">Harvest Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {harvestDate ? format(harvestDate, "PPP") : "Select harvest date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={harvestDate}
                      onSelect={setHarvestDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label htmlFor="floralType">Floral Type *</Label>
                <Select value={floralType} onValueChange={setFloralType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select floral type" />
                  </SelectTrigger>
                  <SelectContent>
                    {FLORAL_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="beekeeperId">Beekeeper ID *</Label>
                <Input
                  id="beekeeperId"
                  placeholder="e.g., BK-2024-001"
                  value={beekeeperId}
                  onChange={(e) => setBeekeeperId(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity (kg)</Label>
                <Input
                  id="quantity"
                  type="number"
                  step="0.01"
                  placeholder="e.g., 50.5"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Step 2: Beekeeper Information */}
          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div className="space-y-2">
                <Label htmlFor="beekeeperName">Beekeeper Name *</Label>
                <Input
                  id="beekeeperName"
                  placeholder="e.g., John Smith"
                  value={beekeeperName}
                  onChange={(e) => setBeekeeperName(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  placeholder="e.g., Wildflower Meadows, Vermont"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Enter the geographic location where the honey was harvested
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="beekeeperStory">Beekeeper Story</Label>
                <Textarea
                  id="beekeeperStory"
                  placeholder="Share the story behind this honey batch..."
                  value={beekeeperStory}
                  onChange={(e) => setBeekeeperStory(e.target.value)}
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  This story will be displayed to consumers when they verify the batch
                </p>
              </div>
            </div>
          )}

          {/* Step 3: Review */}
          {step === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div className="rounded-lg bg-muted p-4 space-y-3">
                <h3 className="font-semibold">Review Batch Information</h3>
                
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Harvest Date:</span>
                    <p className="font-medium">{harvestDate ? format(harvestDate, "PPP") : "-"}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Floral Type:</span>
                    <p className="font-medium">{floralType}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Beekeeper ID:</span>
                    <p className="font-medium">{beekeeperId}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Quantity:</span>
                    <p className="font-medium">{quantity ? `${quantity} kg` : "Not specified"}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Beekeeper Name:</span>
                    <p className="font-medium">{beekeeperName}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-muted-foreground">Location:</span>
                    <p className="font-medium">{location}</p>
                  </div>
                  {beekeeperStory && (
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Story:</span>
                      <p className="font-medium text-sm mt-1">{beekeeperStory}</p>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                Once created, a unique batch number will be generated and the batch will be registered on the blockchain.
              </p>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => {
              if (step === 1) {
                onClose();
                resetForm();
              } else {
                setStep(step - 1);
              }
            }}
          >
            {step === 1 ? "Cancel" : "Back"}
          </Button>

          {step < 3 ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={step === 1 ? !canProceedStep1 : !canProceedStep2}
            >
              Next
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={createBatchMutation.isPending}
            >
              {createBatchMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Batch"
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
