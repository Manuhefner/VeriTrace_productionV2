import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import SupplyChainMap from "@/components/SupplyChainMap";
import { Plus, MapPin } from "lucide-react";
import { toast } from "sonner";

export default function SupplyChain() {
  const { user } = useAuth();
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);

  const { data: batches, isLoading: batchesLoading } = trpc.batches.getByProducer.useQuery(
    undefined,
    { enabled: !!user }
  );

  const { data: events, isLoading: eventsLoading } = trpc.supplyChain.getByBatch.useQuery(
    { batchId: selectedBatchId! },
    { enabled: !!selectedBatchId }
  );

  const createEventMutation = trpc.supplyChain.createEvent.useMutation({
    onSuccess: () => {
      toast.success("Supply chain event added with geocoded location!");
      setIsAddEventOpen(false);
      // Invalidate to refetch
    },
    onError: (error: { message: string }) => {
      toast.error(`Failed to add event: ${error.message}`);
    },
  });

  const [eventForm, setEventForm] = useState({
    eventType: "HARVEST" as "HARVEST" | "PROCESSING" | "PACKAGING" | "DISTRIBUTION" | "RETAIL",
    eventDate: new Date().toISOString().split("T")[0],
    address: "",
    description: "",
    performedBy: "",
    temperature: "",
    humidity: "",
  });

  const handleAddEvent = () => {
    if (!selectedBatchId) {
      toast.error("Please select a batch first");
      return;
    }

    createEventMutation.mutate({
      batchId: selectedBatchId,
      eventType: eventForm.eventType,
      eventDate: eventForm.eventDate,
      location: eventForm.address, // Send address string for server-side geocoding
      description: eventForm.description || undefined,
      performedBy: eventForm.performedBy || undefined,
      temperature: eventForm.temperature ? parseFloat(eventForm.temperature) : undefined,
      humidity: eventForm.humidity ? parseFloat(eventForm.humidity) : undefined,
    });
  };

  if (!user) {
    return (
      <div className="container py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Please log in to view supply chain data</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Supply Chain Tracking</h1>
        <p className="text-muted-foreground">
          Visualize and manage the complete journey of your honey batches from hive to distribution
        </p>
      </div>

      {/* Batch Selection */}
      <Card className="glass-card border-0 mb-6">
        <CardHeader>
          <CardTitle>Select Batch</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <Label htmlFor="batch-select">Batch Number</Label>
              <Select
                value={selectedBatchId?.toString() || ""}
                onValueChange={(value) => setSelectedBatchId(parseInt(value))}
              >
                <SelectTrigger id="batch-select">
                  <SelectValue placeholder="Select a batch to view its journey" />
                </SelectTrigger>
                <SelectContent>
                  {batchesLoading && <SelectItem value="loading">Loading batches...</SelectItem>}
                  {batches?.map((batch) => (
                    <SelectItem key={batch.id} value={batch.id.toString()}>
                      {batch.batchNumber} - {batch.floralType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Dialog open={isAddEventOpen} onOpenChange={setIsAddEventOpen}>
                <DialogTrigger asChild>
                  <Button disabled={!selectedBatchId}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Event
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Add Supply Chain Event</DialogTitle>
                    <DialogDescription>
                      Record a new event in the supply chain journey
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="event-type">Event Type</Label>
                        <Select
                          value={eventForm.eventType}
                          onValueChange={(value: any) =>
                            setEventForm({ ...eventForm, eventType: value })
                          }
                        >
                          <SelectTrigger id="event-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="HARVEST">Harvest</SelectItem>
                            <SelectItem value="PROCESSING">Processing</SelectItem>
                            <SelectItem value="PACKAGING">Packaging</SelectItem>
                            <SelectItem value="DISTRIBUTION">Distribution</SelectItem>
                            <SelectItem value="RETAIL">Retail</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="event-date">Event Date</Label>
                        <Input
                          id="event-date"
                          type="date"
                          value={eventForm.eventDate}
                          onChange={(e) =>
                            setEventForm({ ...eventForm, eventDate: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="address">Location Address</Label>
                      <Input
                        id="address"
                        placeholder="e.g., Wildflower Meadows, Vermont, USA"
                        value={eventForm.address}
                        onChange={(e) => setEventForm({ ...eventForm, address: e.target.value })}
                      />
                    </div>

                    <p className="text-sm text-muted-foreground">
                      Enter the address and GPS coordinates will be automatically geocoded.
                    </p>

                    <div>
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        placeholder="Describe what happened at this stage..."
                        value={eventForm.description}
                        onChange={(e) =>
                          setEventForm({ ...eventForm, description: e.target.value })
                        }
                      />
                    </div>

                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="performed-by">Performed By</Label>
                        <Input
                          id="performed-by"
                          placeholder="Person/Company"
                          value={eventForm.performedBy}
                          onChange={(e) =>
                            setEventForm({ ...eventForm, performedBy: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="temperature">Temperature (°C)</Label>
                        <Input
                          id="temperature"
                          type="number"
                          step="0.1"
                          placeholder="Optional"
                          value={eventForm.temperature}
                          onChange={(e) =>
                            setEventForm({ ...eventForm, temperature: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="humidity">Humidity (%)</Label>
                        <Input
                          id="humidity"
                          type="number"
                          step="0.1"
                          placeholder="Optional"
                          value={eventForm.humidity}
                          onChange={(e) =>
                            setEventForm({ ...eventForm, humidity: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <Button onClick={handleAddEvent} className="w-full">
                      Add Event
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Map Visualization */}
      {selectedBatchId && (
        <>
          {eventsLoading ? (
            <Card className="glass-card border-0">
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">Loading supply chain data...</p>
              </CardContent>
            </Card>
          ) : (
            <SupplyChainMap
              events={events || []}
              batchNumber={batches?.find((b) => b.id === selectedBatchId)?.batchNumber}
            />
          )}
        </>
      )}

      {!selectedBatchId && (
        <Card className="glass-card border-0">
          <CardContent className="py-12 text-center">
            <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">
              Select a batch above to visualize its supply chain journey
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
