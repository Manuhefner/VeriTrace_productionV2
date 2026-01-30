import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, QrCode } from "lucide-react";
import { useLocation } from "wouter";

interface BatchListProps {
  limit?: number;
}

// Mock data for now - will be replaced with tRPC query
const mockBatches = [
  {
    id: 1,
    batchNumber: "VT-2024-001",
    floralType: "Acacia",
    harvestDate: "2024-03-15",
    verificationStatus: "VERIFIED",
    beekeeperName: "John Smith",
    location: "Vermont Meadows",
  },
  {
    id: 2,
    batchNumber: "VT-2024-002",
    floralType: "Manuka",
    harvestDate: "2024-03-20",
    verificationStatus: "PENDING",
    beekeeperName: "Sarah Johnson",
    location: "New Zealand Highlands",
  },
  {
    id: 3,
    batchNumber: "VT-2024-003",
    floralType: "Wildflower",
    harvestDate: "2024-03-25",
    verificationStatus: "VERIFIED",
    beekeeperName: "Michael Chen",
    location: "California Valley",
  },
  {
    id: 4,
    batchNumber: "VT-2024-004",
    floralType: "Clover",
    harvestDate: "2024-04-01",
    verificationStatus: "FLAGGED",
    beekeeperName: "Emma Wilson",
    location: "Oregon Fields",
  },
  {
    id: 5,
    batchNumber: "VT-2024-005",
    floralType: "Orange Blossom",
    harvestDate: "2024-04-05",
    verificationStatus: "VERIFIED",
    beekeeperName: "David Martinez",
    location: "Florida Groves",
  },
];

export default function BatchList({ limit }: BatchListProps) {
  const [, setLocation] = useLocation();
  
  const batches = limit ? mockBatches.slice(0, limit) : mockBatches;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "VERIFIED":
        return "bg-accent text-accent-foreground";
      case "PENDING":
        return "bg-primary text-primary-foreground";
      case "FLAGGED":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="space-y-4">
      {batches.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>No batches found</p>
          <p className="text-sm mt-2">Create your first batch to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {batches.map((batch) => (
            <div
              key={batch.id}
              className="flex items-center justify-between p-4 rounded-lg border border-border bg-card hover:bg-accent/5 transition-smooth"
            >
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-semibold">{batch.batchNumber}</h3>
                  <Badge className={getStatusColor(batch.verificationStatus)}>
                    {batch.verificationStatus}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-muted-foreground">
                  <div>
                    <span className="font-medium">Type:</span> {batch.floralType}
                  </div>
                  <div>
                    <span className="font-medium">Harvest:</span>{" "}
                    {new Date(batch.harvestDate).toLocaleDateString()}
                  </div>
                  <div>
                    <span className="font-medium">Beekeeper:</span> {batch.beekeeperName}
                  </div>
                  <div>
                    <span className="font-medium">Location:</span> {batch.location}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setLocation(`/verify/${batch.batchNumber}`)}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  View
                </Button>
                <Button variant="ghost" size="sm">
                  <QrCode className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
