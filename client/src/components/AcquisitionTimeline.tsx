import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  Globe,
  Network,
  ArrowRight,
} from "lucide-react";

interface Brand {
  id: number;
  name: string;
  code: string;
  logo: string | null;
  parentBrandId: number | null;
  country: string;
  acquisitionDate: Date | string | null;
  acquisitionNotes: string | null;
  isActive: "active" | "inactive" | "merged";
  createdAt: Date | string;
}

interface AcquisitionTimelineProps {
  brands: Brand[];
}

interface TimelineEvent {
  date: Date;
  type: "acquisition" | "founded";
  brand: Brand;
  parentBrand?: Brand;
}

export default function AcquisitionTimeline({ brands }: AcquisitionTimelineProps) {
  const [expandedEvents, setExpandedEvents] = useState<Set<number>>(new Set());

  // Build timeline events from brands data
  const timelineEvents: TimelineEvent[] = [];

  // Add founding events for parent brands
  brands
    .filter((b) => !b.parentBrandId)
    .forEach((brand) => {
      timelineEvents.push({
        date: new Date(brand.createdAt),
        type: "founded",
        brand,
      });
    });

  // Add acquisition events for subsidiaries
  brands
    .filter((b) => b.parentBrandId && b.acquisitionDate)
    .forEach((brand) => {
      const parentBrand = brands.find((b) => b.id === brand.parentBrandId);
      timelineEvents.push({
        date: new Date(brand.acquisitionDate!),
        type: "acquisition",
        brand,
        parentBrand,
      });
    });

  // Sort by date descending (most recent first)
  timelineEvents.sort((a, b) => b.date.getTime() - a.date.getTime());

  const toggleExpand = (brandId: number) => {
    const newExpanded = new Set(expandedEvents);
    if (newExpanded.has(brandId)) {
      newExpanded.delete(brandId);
    } else {
      newExpanded.add(brandId);
    }
    setExpandedEvents(newExpanded);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 border-green-200";
      case "inactive":
        return "bg-gray-100 text-gray-800 border-gray-200";
      case "merged":
        return "bg-amber-100 text-amber-800 border-amber-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getYearFromDate = (date: Date) => {
    return date.getFullYear();
  };

  // Group events by year
  const eventsByYear: Record<number, TimelineEvent[]> = {};
  timelineEvents.forEach((event) => {
    const year = getYearFromDate(event.date);
    if (!eventsByYear[year]) {
      eventsByYear[year] = [];
    }
    eventsByYear[year].push(event);
  });

  const years = Object.keys(eventsByYear)
    .map(Number)
    .sort((a, b) => b - a);

  if (timelineEvents.length === 0) {
    return (
      <Card className="glass-card">
        <CardContent className="py-12 text-center">
          <Network className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">
            No acquisition history available yet. Add brands with acquisition dates to see the timeline.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-amber-50 to-green-50">
        <CardTitle className="flex items-center gap-2">
          <Network className="h-5 w-5 text-amber-600" />
          Acquisition Timeline
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-amber-300 via-amber-400 to-green-400" />

          {years.map((year, yearIndex) => (
            <div key={year} className="relative">
              {/* Year marker */}
              <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b px-4 py-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center text-white font-bold shadow-lg">
                    {year}
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {eventsByYear[year].length} event{eventsByYear[year].length !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>

              {/* Events for this year */}
              <div className="space-y-4 py-4 px-4">
                {eventsByYear[year].map((event, eventIndex) => {
                  const isExpanded = expandedEvents.has(event.brand.id);

                  return (
                    <div
                      key={`${event.brand.id}-${eventIndex}`}
                      className="relative pl-12 group"
                    >
                      {/* Timeline node */}
                      <div
                        className={`absolute left-6 w-4 h-4 rounded-full border-2 transform -translate-x-1/2 transition-all duration-300 ${
                          event.type === "acquisition"
                            ? "bg-amber-400 border-amber-500 group-hover:scale-125"
                            : "bg-green-400 border-green-500 group-hover:scale-125"
                        }`}
                      />

                      {/* Event card */}
                      <div
                        className={`rounded-lg border transition-all duration-300 overflow-hidden ${
                          event.type === "acquisition"
                            ? "border-amber-200 bg-amber-50/50 hover:bg-amber-50"
                            : "border-green-200 bg-green-50/50 hover:bg-green-50"
                        }`}
                      >
                        <div
                          className="p-4 cursor-pointer"
                          onClick={() => toggleExpand(event.brand.id)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-start gap-3">
                              {event.brand.logo ? (
                                <img
                                  src={event.brand.logo}
                                  alt={`${event.brand.name} logo`}
                                  className="w-10 h-10 object-contain rounded-lg bg-white p-1 border"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center border">
                                  <Building2 className="h-5 w-5 text-amber-600" />
                                </div>
                              )}
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="font-semibold">{event.brand.name}</h4>
                                  <Badge variant="outline" className="text-xs">
                                    {event.brand.code}
                                  </Badge>
                                </div>
                                <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                                  <Calendar className="h-3 w-3" />
                                  {formatDate(event.date)}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge
                                className={`${
                                  event.type === "acquisition"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-green-100 text-green-800"
                                }`}
                              >
                                {event.type === "acquisition" ? "Acquired" : "Founded"}
                              </Badge>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </div>

                          {/* Acquisition flow visualization */}
                          {event.type === "acquisition" && event.parentBrand && (
                            <div className="flex items-center gap-2 mt-3 text-sm">
                              <div className="flex items-center gap-1 px-2 py-1 rounded bg-white border">
                                {event.parentBrand.logo ? (
                                  <img
                                    src={event.parentBrand.logo}
                                    alt={event.parentBrand.name}
                                    className="w-4 h-4 object-contain"
                                  />
                                ) : (
                                  <Building2 className="h-4 w-4 text-amber-600" />
                                )}
                                <span className="font-medium">{event.parentBrand.name}</span>
                              </div>
                              <ArrowRight className="h-4 w-4 text-amber-500" />
                              <span className="text-muted-foreground">acquired</span>
                              <ArrowRight className="h-4 w-4 text-amber-500" />
                              <div className="flex items-center gap-1 px-2 py-1 rounded bg-white border">
                                {event.brand.logo ? (
                                  <img
                                    src={event.brand.logo}
                                    alt={event.brand.name}
                                    className="w-4 h-4 object-contain"
                                  />
                                ) : (
                                  <Building2 className="h-4 w-4 text-amber-600" />
                                )}
                                <span className="font-medium">{event.brand.name}</span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Expanded details */}
                        {isExpanded && (
                          <div className="px-4 pb-4 pt-0 border-t bg-white/50">
                            <div className="grid md:grid-cols-2 gap-4 mt-4">
                              <div>
                                <h5 className="text-sm font-medium mb-2">Company Details</h5>
                                <div className="space-y-2 text-sm">
                                  <p className="flex items-center gap-2">
                                    <Globe className="h-4 w-4 text-muted-foreground" />
                                    {event.brand.country}
                                  </p>
                                  <p className="flex items-center gap-2">
                                    <Badge className={getStatusColor(event.brand.isActive)}>
                                      {event.brand.isActive}
                                    </Badge>
                                  </p>
                                </div>
                              </div>
                              {event.type === "acquisition" && event.brand.acquisitionNotes && (
                                <div>
                                  <h5 className="text-sm font-medium mb-2">Acquisition Notes</h5>
                                  <p className="text-sm text-muted-foreground">
                                    {event.brand.acquisitionNotes}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
