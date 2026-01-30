import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { 
  createBatch, 
  getBatchByNumber, 
  getBatchesByProducer, 
  getAllBatches,
  createSupplyChainEvent,
  getSupplyChainEventsByBatch,
  createLabReport,
  getLabReportsByBatch,
  getAllLabReports,
  createBrand,
  getBrandById,
  getBrandByCode,
  getAllBrands,
  getSubsidiaries,
  updateBrand,
  createCrossBorderDocument,
  getCrossBorderDocumentsByBatch,
  getCrossBorderDocumentById,
  updateCrossBorderDocument,
  getAllCrossBorderDocuments,
  associateBatchWithBrand,
  getBrandsByBatch,
  getBatchesByBrand,
  getExpiringDocuments,
  getExpiredDocuments,
  getDocumentExpiryStats,
  createBeekeeper,
  getBeekeeperById,
  getAllBeekeepers,
  updateBeekeeper,
  createApiary,
  getApiariesByBeekeeper,
  getAllApiaries,
  updateApiary,
  createBeekeeperCertification,
  getCertificationsByBeekeeper,
  updateCertificationStatus,
  createInventory,
  getInventoryByBatch,
  getAllInventory,
  getInventoryWithBatches,
  updateInventory,
  getLowStockInventory,
  getOutOfStockInventory,
  createInventoryMovement,
  getMovementsByInventory,
  getMovementsByBatch,
  getAllMovements,
  getRecentMovements,
  createInventoryAlert,
  getActiveAlerts,
  getAlertsByInventory,
  acknowledgeAlert,
  resolveAlert,
  dismissAlert,
  getInventoryStats,
  updateInventoryStatus,
  createWarehouse,
  getWarehouseById,
  getWarehouseByCode,
  getAllWarehouses,
  getActiveWarehouses,
  updateWarehouse,
  deleteWarehouse,
  createStorageZone,
  getStorageZoneById,
  getZonesByWarehouse,
  getAllStorageZones,
  updateStorageZone,
  deleteStorageZone,
  createStorageBin,
  getStorageBinById,
  getBinsByZone,
  getBinsByWarehouse,
  getAvailableBins,
  updateStorageBin,
  deleteStorageBin,
  createWarehouseTransfer,
  getWarehouseTransferById,
  getWarehouseTransferByNumber,
  getAllWarehouseTransfers,
  getTransfersByWarehouse,
  getPendingTransfers,
  getInTransitTransfers,
  updateWarehouseTransfer,
  createInventoryLocation,
  getInventoryLocationById,
  getLocationsByInventory,
  getLocationsByWarehouse,
  getLocationsByBatch,
  updateInventoryLocation,
  deleteInventoryLocation,
  getWarehouseStats,
  getAllWarehouseStats,
  updateWarehouseCapacity,
  createReorderConfig,
  getReorderConfigById,
  getReorderConfigByInventory,
  getAllReorderConfigs,
  getActiveReorderConfigs,
  updateReorderConfig,
  deleteReorderConfig,
  createReorderAlert,
  getReorderAlertById,
  getReorderAlertByNumber,
  getAllReorderAlerts,
  getPendingReorderAlerts,
  getActiveReorderAlerts,
  getReorderAlertsByInventory,
  updateReorderAlert,
  acknowledgeReorderAlert,
  markReorderAlertOrdered,
  resolveReorderAlert,
  snoozeReorderAlert,
  dismissReorderAlert,
  createPickList,
  getPickListById,
  getPickListByNumber,
  getAllPickLists,
  getPendingPickLists,
  getPickListsByAssignee,
  getPickListsByWarehouse,
  getInProgressPickLists,
  updatePickList,
  assignPickList,
  startPickList,
  completePickList,
  cancelPickList,
  createPickListItem,
  getPickListItemById,
  getItemsByPickList,
  updatePickListItem,
  markItemPicked,
  markItemPartial,
  markItemUnavailable,
  skipPickListItem,
  recordPickerPerformance,
  getPickerPerformanceByUser,
  getAllPickerPerformance,
  createNotification,
  getNotificationById,
  getNotificationsByUser,
  getUnreadNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  createExpirationAlert,
  getExpirationAlertById,
  getExpirationAlertsByBatch,
  getAllExpirationAlerts,
  getActiveExpirationAlerts,
  updateExpirationAlert,
  acknowledgeExpirationAlert,
  quarantineExpirationAlert,
  disposeExpirationAlert,
  createExpirationConfig,
  getExpirationConfigByBatch,
  updateExpirationConfig,
  getAllExpirationConfigs,
  getBatchesExpiringWithin,
  getExpiredBatches,
  createSalesOrder,
  getSalesOrderById,
  getSalesOrderByNumber,
  getAllSalesOrders,
  getPendingSalesOrders,
  updateSalesOrder,
  deleteSalesOrder,
  createSalesOrderItem,
  getSalesOrderItems,
  updateSalesOrderItem,
  deleteSalesOrderItem,
  getSalesOrderWithItems,
  createPushSubscription,
  getPushSubscriptionsByUser,
  getAllActivePushSubscriptions,
  getPushSubscriptionByEndpoint,
  updatePushSubscription,
  deactivatePushSubscription,
  deletePushSubscription,
  updateBatchExpiry,
  getBatchesWithExpiry
} from "./db";
import QRCode from "qrcode";
import { nanoid } from "nanoid";
import { storagePut } from "./storage";
import { geocodeAddress, geocodeWithFallback } from "./geocoding";
import {
  getAllJobs,
  getJob,
  toggleJob,
  triggerJob,
  updateJobSchedule,
  getCronManagerStatus,
  getJobHistory,
  initializeCronManager
} from "./cronManager";
import {
  sendCriticalExpiryNotification,
  sendWarningExpiryNotification,
  sendNoticeExpiryNotification,
  sendExpiredDocumentsNotification,
  sendExpiryDailySummary,
  runExpiryNotificationCheck
} from "./documentExpiryNotifications";
import {
  parseCsvContent,
  generateCsvTemplate,
  getValidDocumentTypes,
  type CsvDocumentRow
} from "./csvParser";
import {
  runDailyExpiryCheck,
  runWeeklySummary,
  runJob,
  getJobSchedules,
  getJobStats
} from "./scheduledJobs";
import {
  generateBatchCertificateHtml,
  generateComparisonReportHtml,
  generateComplianceSummaryHtml,
  type BatchCertificateData,
  type ComparisonReportData,
  type ComplianceSummaryData
} from "./pdfGenerator";
import {
  sendOutOfStockNotification,
  sendLowStockNotification,
  sendInventorySummary,
  runInventoryCheck,
  notifyCriticalStock
} from "./inventoryNotifications";
import {
  generateBatchForecast,
  generateAllForecasts,
  getReorderRecommendations,
  getForecastSummary,
  analyzeTrend,
  detectSeasonalPattern,
  calculateDailyConsumption
} from "./stockForecasting";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  batches: router({
    create: protectedProcedure
      .input(z.object({
        floralType: z.string(),
        harvestDate: z.string(),
        beekeeperId: z.string(),
        beekeeperName: z.string().optional(),
        beekeeperStory: z.string().optional(),
        location: z.string(),
        quantity: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Generate unique batch number
        const batchNumber = `VT-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;
        
        // Simulate blockchain hash
        const blockchainHash = `0x${nanoid(64)}`;
        
        // Geocode the location address to get precise GPS coordinates
        const geocoded = await geocodeWithFallback(input.location);
        const locationData = {
          lat: geocoded.lat,
          lng: geocoded.lng,
          address: geocoded.formattedAddress,
        };

        await createBatch({
          batchNumber,
          producerId: ctx.user.id,
          floralType: input.floralType,
          harvestDate: new Date(input.harvestDate),
          quantity: input.quantity?.toString(),
          location: locationData,
          beekeeperId: input.beekeeperId,
          beekeeperName: input.beekeeperName || null,
          beekeeperStory: input.beekeeperStory || null,
          beekeeperPhoto: null,
          verificationStatus: "PENDING",
          blockchainHash,
          qrCodeUrl: null,
        });

        return { success: true, batchNumber };
      }),

    getByNumber: publicProcedure
      .input(z.object({ batchNumber: z.string() }))
      .query(async ({ input }) => {
        return await getBatchByNumber(input.batchNumber);
      }),

    getByProducer: protectedProcedure
      .query(async ({ ctx }) => {
        return await getBatchesByProducer(ctx.user.id);
      }),

    getAll: publicProcedure
      .query(async () => {
        return await getAllBatches();
      }),

    generateQR: protectedProcedure
      .input(z.object({ batchNumber: z.string() }))
      .mutation(async ({ input }) => {
        const verifyUrl = `${process.env.VITE_FRONTEND_FORGE_API_URL || 'https://veritrace.manus.space'}/verify/${input.batchNumber}`;
        
        try {
          const qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, {
            width: 400,
            margin: 2,
            color: {
              dark: '#000000',
              light: '#FFFFFF',
            },
          });
          
          return { success: true, qrCodeDataUrl, verifyUrl };
        } catch (error) {
          throw new Error('Failed to generate QR code');
        }
      }),
  }),

  supplyChain: router({
    createEvent: protectedProcedure
      .input(z.object({
        batchId: z.number(),
        eventType: z.enum(["HARVEST", "PROCESSING", "PACKAGING", "DISTRIBUTION", "RETAIL"]),
        eventDate: z.string(),
        location: z.union([
          z.object({
            lat: z.number(),
            lng: z.number(),
            address: z.string(),
          }),
          z.string(), // Accept address string for geocoding
        ]),
        description: z.string().optional(),
        performedBy: z.string().optional(),
        temperature: z.number().optional(),
        humidity: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        // Geocode location if it's a string address
        let locationData;
        if (typeof input.location === 'string') {
          const geocoded = await geocodeWithFallback(input.location);
          locationData = {
            lat: geocoded.lat,
            lng: geocoded.lng,
            address: geocoded.formattedAddress,
          };
        } else {
          locationData = input.location;
        }

        await createSupplyChainEvent({
          batchId: input.batchId,
          eventType: input.eventType,
          eventDate: new Date(input.eventDate),
          location: locationData,
          description: input.description || null,
          performedBy: input.performedBy || null,
          temperature: input.temperature?.toString() || null,
          humidity: input.humidity?.toString() || null,
        });

        return { success: true };
      }),

    getByBatch: publicProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await getSupplyChainEventsByBatch(input.batchId);
      }),
  }),

  labReports: router({
    uploadReport: protectedProcedure
      .input(z.object({
        batchId: z.number(),
        fileName: z.string(),
        fileData: z.string(), // Base64 encoded file data
        mimeType: z.string(),
      }))
      .mutation(async ({ input }) => {
        try {
          // Convert base64 to buffer
          const buffer = Buffer.from(input.fileData, 'base64');
          
          // Generate unique file key
          const fileKey = `lab-reports/${input.batchId}/${nanoid()}-${input.fileName}`;
          
          // Upload to S3
          const { url } = await storagePut(fileKey, buffer, input.mimeType);
          
          return { success: true, url, fileKey };
        } catch (error) {
          throw new Error('Failed to upload lab report');
        }
      }),

    create: protectedProcedure
      .input(z.object({
        batchId: z.number(),
        labName: z.string(),
        testDate: z.string(),
        reportUrl: z.string().optional(),
        pollenCount: z.number().optional(),
        moistureContent: z.number().optional(),
        hmfLevel: z.number().optional(),
        sugarProfile: z.object({
          fructose: z.number(),
          glucose: z.number(),
          sucrose: z.number(),
        }).optional(),
        verificationStatus: z.enum(["VERIFIED", "FLAGGED"]),
        flaggedReasons: z.array(z.string()).optional(),
        purityScore: z.number().optional(),
        authenticityScore: z.number().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await createLabReport({
          batchId: input.batchId,
          labName: input.labName,
          testDate: new Date(input.testDate),
          reportUrl: input.reportUrl || null,
          pollenCount: input.pollenCount || null,
          moistureContent: input.moistureContent?.toString() || null,
          hmfLevel: input.hmfLevel?.toString() || null,
          sugarProfile: input.sugarProfile || null,
          verificationStatus: input.verificationStatus,
          flaggedReasons: input.flaggedReasons || null,
          purityScore: input.purityScore || null,
          authenticityScore: input.authenticityScore || null,
          notes: input.notes || null,
        });

        return { success: true };
      }),

    getByBatch: publicProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await getLabReportsByBatch(input.batchId);
      }),

    getAll: publicProcedure.query(async () => {
      return await getAllLabReports();
    }),
  }),

  // Brand management for multi-brand operations (e.g., De Traay acquisition)
  brands: router({
    create: protectedProcedure
      .input(z.object({
        name: z.string(),
        code: z.string(),
        logo: z.string().optional(),
        parentBrandId: z.number().optional(),
        country: z.string(),
        registrationNumber: z.string().optional(),
        vatNumber: z.string().optional(),
        headquarters: z.string().optional(),
        website: z.string().optional(),
        contactEmail: z.string().optional(),
        acquisitionDate: z.string().optional(),
        acquisitionNotes: z.string().optional(),
        isActive: z.enum(["active", "inactive", "merged"]).optional(),
      }))
      .mutation(async ({ input }) => {
        await createBrand({
          name: input.name,
          code: input.code.toUpperCase(),
          logo: input.logo || null,
          parentBrandId: input.parentBrandId || null,
          country: input.country,
          registrationNumber: input.registrationNumber || null,
          vatNumber: input.vatNumber || null,
          headquarters: input.headquarters || null,
          website: input.website || null,
          contactEmail: input.contactEmail || null,
          acquisitionDate: input.acquisitionDate ? new Date(input.acquisitionDate) : null,
          acquisitionNotes: input.acquisitionNotes || null,
          isActive: input.isActive || "active",
        });
        return { success: true };
      }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getBrandById(input.id);
      }),

    getByCode: publicProcedure
      .input(z.object({ code: z.string() }))
      .query(async ({ input }) => {
        return await getBrandByCode(input.code.toUpperCase());
      }),

    getAll: publicProcedure.query(async () => {
      return await getAllBrands();
    }),

    getSubsidiaries: publicProcedure
      .input(z.object({ parentBrandId: z.number() }))
      .query(async ({ input }) => {
        return await getSubsidiaries(input.parentBrandId);
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        logo: z.string().optional(),
        parentBrandId: z.number().optional(),
        country: z.string().optional(),
        registrationNumber: z.string().optional(),
        vatNumber: z.string().optional(),
        headquarters: z.string().optional(),
        website: z.string().optional(),
        contactEmail: z.string().optional(),
        acquisitionDate: z.string().optional(),
        acquisitionNotes: z.string().optional(),
        isActive: z.enum(["active", "inactive", "merged"]).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...updates } = input;
        const updateData: Record<string, unknown> = {};
        
        if (updates.name) updateData.name = updates.name;
        if (updates.logo) updateData.logo = updates.logo;
        if (updates.parentBrandId !== undefined) updateData.parentBrandId = updates.parentBrandId;
        if (updates.country) updateData.country = updates.country;
        if (updates.registrationNumber) updateData.registrationNumber = updates.registrationNumber;
        if (updates.vatNumber) updateData.vatNumber = updates.vatNumber;
        if (updates.headquarters) updateData.headquarters = updates.headquarters;
        if (updates.website) updateData.website = updates.website;
        if (updates.contactEmail) updateData.contactEmail = updates.contactEmail;
        if (updates.acquisitionDate) updateData.acquisitionDate = new Date(updates.acquisitionDate);
        if (updates.acquisitionNotes) updateData.acquisitionNotes = updates.acquisitionNotes;
        if (updates.isActive) updateData.isActive = updates.isActive;

        await updateBrand(id, updateData as any);
        return { success: true };
      }),

    associateWithBatch: protectedProcedure
      .input(z.object({
        batchId: z.number(),
        brandId: z.number(),
        role: z.enum(["PRODUCER", "PROCESSOR", "DISTRIBUTOR", "RETAILER", "IMPORTER", "EXPORTER"]),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await associateBatchWithBrand({
          batchId: input.batchId,
          brandId: input.brandId,
          role: input.role,
          notes: input.notes || null,
        });
        return { success: true };
      }),

    getByBatch: publicProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await getBrandsByBatch(input.batchId);
      }),

    getBatches: publicProcedure
      .input(z.object({ brandId: z.number() }))
      .query(async ({ input }) => {
        return await getBatchesByBrand(input.brandId);
      }),

    uploadLogo: protectedProcedure
      .input(z.object({
        brandId: z.number(),
        fileName: z.string(),
        fileData: z.string(), // Base64 encoded image data
        mimeType: z.string(),
      }))
      .mutation(async ({ input }) => {
        try {
          // Validate image type
          const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
          if (!allowedTypes.includes(input.mimeType)) {
            throw new Error('Invalid image type. Allowed: JPEG, PNG, WebP, SVG');
          }

          // Convert base64 to buffer
          const buffer = Buffer.from(input.fileData, 'base64');

          // Validate file size (max 2MB)
          if (buffer.length > 2 * 1024 * 1024) {
            throw new Error('Image too large. Maximum size is 2MB');
          }

          // Generate unique file key
          const fileKey = `brand-logos/${input.brandId}/${nanoid()}-${input.fileName}`;

          // Upload to S3
          const { url } = await storagePut(fileKey, buffer, input.mimeType);

          // Update brand with logo URL
          await updateBrand(input.brandId, { logo: url });

          return { success: true, url, fileKey };
        } catch (error) {
          throw new Error(`Failed to upload brand logo: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }),
  }),

  // Cross-border documentation for international honey trade
  crossBorderDocs: router({
    create: protectedProcedure
      .input(z.object({
        batchId: z.number(),
        documentType: z.enum([
          "CUSTOMS_DECLARATION",
          "PHYTOSANITARY_CERTIFICATE",
          "CERTIFICATE_OF_ORIGIN",
          "HEALTH_CERTIFICATE",
          "ORGANIC_CERTIFICATION",
          "IMPORT_PERMIT",
          "EXPORT_LICENSE",
          "CITES_PERMIT",
          "EU_ENTRY_DOCUMENT",
          "QUALITY_CERTIFICATE"
        ]),
        documentNumber: z.string(),
        issuingAuthority: z.string(),
        issuingCountry: z.string(),
        issueDate: z.string(),
        expiryDate: z.string().optional(),
        originCountry: z.string(),
        destinationCountry: z.string(),
        portOfEntry: z.string().optional(),
        portOfExit: z.string().optional(),
        complianceStatus: z.enum(["PENDING", "APPROVED", "REJECTED", "EXPIRED"]).optional(),
        verificationNotes: z.string().optional(),
        documentUrl: z.string().optional(),
        hsCode: z.string().optional(),
        declaredValue: z.number().optional(),
        currency: z.string().optional(),
        declaredWeight: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        await createCrossBorderDocument({
          batchId: input.batchId,
          documentType: input.documentType,
          documentNumber: input.documentNumber,
          issuingAuthority: input.issuingAuthority,
          issuingCountry: input.issuingCountry,
          issueDate: new Date(input.issueDate),
          expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
          originCountry: input.originCountry,
          destinationCountry: input.destinationCountry,
          portOfEntry: input.portOfEntry || null,
          portOfExit: input.portOfExit || null,
          complianceStatus: input.complianceStatus || "PENDING",
          verificationNotes: input.verificationNotes || null,
          documentUrl: input.documentUrl || null,
          hsCode: input.hsCode || null,
          declaredValue: input.declaredValue?.toString() || null,
          currency: input.currency || "EUR",
          declaredWeight: input.declaredWeight?.toString() || null,
        });
        return { success: true };
      }),

    getByBatch: publicProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await getCrossBorderDocumentsByBatch(input.batchId);
      }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getCrossBorderDocumentById(input.id);
      }),

    getAll: publicProcedure.query(async () => {
      return await getAllCrossBorderDocuments();
    }),

    updateStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        complianceStatus: z.enum(["PENDING", "APPROVED", "REJECTED", "EXPIRED"]),
        verificationNotes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await updateCrossBorderDocument(input.id, {
          complianceStatus: input.complianceStatus,
          verificationNotes: input.verificationNotes || null,
        });
        return { success: true };
      }),

    uploadDocument: protectedProcedure
      .input(z.object({
        documentId: z.number(),
        fileName: z.string(),
        fileData: z.string(), // Base64 encoded
        mimeType: z.string(),
      }))
      .mutation(async ({ input }) => {
        try {
          const buffer = Buffer.from(input.fileData, 'base64');
          const fileKey = `cross-border-docs/${input.documentId}/${Date.now()}-${input.fileName}`;
          
          const { url } = await storagePut(fileKey, buffer, input.mimeType);
          
          await updateCrossBorderDocument(input.documentId, {
            documentUrl: url,
          });
          
          return { success: true, url, fileKey };
        } catch (error) {
          throw new Error('Failed to upload document');
        }
      }),

    // Document expiry tracking
    getExpiring: publicProcedure
      .input(z.object({ daysAhead: z.number().optional() }))
      .query(async ({ input }) => {
        return await getExpiringDocuments(input.daysAhead || 30);
      }),

    getExpired: publicProcedure.query(async () => {
      return await getExpiredDocuments();
    }),

    getExpiryStats: publicProcedure.query(async () => {
      return await getDocumentExpiryStats();
    }),

    // Notification endpoints
    sendCriticalAlert: protectedProcedure.mutation(async () => {
      return await sendCriticalExpiryNotification();
    }),

    sendWarningAlert: protectedProcedure.mutation(async () => {
      return await sendWarningExpiryNotification();
    }),

    sendNoticeAlert: protectedProcedure.mutation(async () => {
      return await sendNoticeExpiryNotification();
    }),

    sendExpiredAlert: protectedProcedure.mutation(async () => {
      return await sendExpiredDocumentsNotification();
    }),

    sendDailySummary: protectedProcedure.mutation(async () => {
      return await sendExpiryDailySummary();
    }),

    runAllNotifications: protectedProcedure.mutation(async () => {
      return await runExpiryNotificationCheck();
    }),

    // Bulk import endpoints
    getCsvTemplate: publicProcedure.query(() => {
      return {
        template: generateCsvTemplate(),
        validDocumentTypes: getValidDocumentTypes(),
      };
    }),

    bulkImport: protectedProcedure
      .input(z.object({
        csvContent: z.string().min(1, "CSV content is required"),
      }))
      .mutation(async ({ input, ctx }) => {
        // Parse CSV
        const parseResult = parseCsvContent(input.csvContent);
        
        if (!parseResult.success && parseResult.validRows.length === 0) {
          return {
            success: false,
            imported: 0,
            failed: parseResult.errorCount,
            errors: parseResult.errors,
            message: "No valid rows found in CSV",
          };
        }

        // Import valid rows
        const imported: number[] = [];
        const importErrors: { row: number; message: string }[] = [];

        for (const row of parseResult.validRows) {
          try {
            // Parse dates
            const issueDate = new Date(row.issueDate);
            const expiryDate = row.expiryDate ? new Date(row.expiryDate) : undefined;

            // Create document
            await createCrossBorderDocument({
              batchId: 0, // Placeholder - will be linked later if batch exists
              documentType: row.documentType,
              documentNumber: row.documentNumber,
              issuingAuthority: row.issuingAuthority,
              issuingCountry: row.issuingCountry,
              issueDate,
              expiryDate,
              originCountry: row.originCountry,
              destinationCountry: row.destinationCountry,
              portOfEntry: row.portOfEntry || null,
              portOfExit: row.portOfExit || null,
              complianceStatus: row.complianceStatus || "PENDING",
              verificationNotes: row.verificationNotes || null,
              hsCode: row.hsCode || null,
              declaredValue: row.declaredValue || null,
              currency: row.currency || null,
              declaredWeight: row.declaredWeight || null,
            });

            imported.push(parseResult.validRows.indexOf(row) + 2);
          } catch (error) {
            importErrors.push({
              row: parseResult.validRows.indexOf(row) + 2, // +2 for header and 0-index
              message: error instanceof Error ? error.message : "Unknown error",
            });
          }
        }

        return {
          success: imported.length > 0,
          imported: imported.length,
          failed: parseResult.errorCount + importErrors.length,
          parseErrors: parseResult.errors,
          importErrors,
          message: `Imported ${imported.length} of ${parseResult.totalRows} documents`,
        };
      }),
  }),

  // Scheduled Jobs Router
  scheduledJobs: router({
    getSchedules: publicProcedure.query(() => {
      return getJobSchedules();
    }),

    getHistory: publicProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(({ input }) => {
        return getJobHistory(input.limit || 50);
      }),

    getStats: publicProcedure.query(() => {
      return getJobStats();
    }),

    runDailyCheck: protectedProcedure.mutation(async () => {
      return await runDailyExpiryCheck();
    }),

    runWeeklySummary: protectedProcedure.mutation(async () => {
      return await runWeeklySummary();
    }),

    runJob: protectedProcedure
      .input(z.object({ jobName: z.string() }))
      .mutation(async ({ input }) => {
        return await runJob(input.jobName);
      }),
  }),

  // PDF Export Router
  pdfExport: router({
    generateBatchCertificate: publicProcedure
      .input(z.object({ batchNumber: z.string() }))
      .query(async ({ input }) => {
        const batch = await getBatchByNumber(input.batchNumber);
        if (!batch) {
          throw new Error("Batch not found");
        }

        const supplyChainEvents = await getSupplyChainEventsByBatch(batch.id);
        const labReports = await getLabReportsByBatch(batch.id);
        const latestReport = labReports[0];

        const certificateData: BatchCertificateData = {
          batchNumber: batch.batchNumber,
          honeyType: batch.floralType || "Pure Honey",
          floralSource: batch.floralType || "Mixed Floral",
          harvestDate: batch.harvestDate ? new Date(batch.harvestDate).toLocaleDateString() : "N/A",
          location: typeof batch.location === 'object' ? batch.location.address : (batch.location || "Unknown"),
          beekeeperName: batch.beekeeperId || "Unknown Beekeeper",
          verificationStatus: latestReport?.verificationStatus as "VERIFIED" | "FLAGGED" | "PENDING" || "PENDING",
          purityScore: latestReport?.pollenCount ? Math.min(100, Math.round(latestReport.pollenCount / 100)) : undefined,
          labReportDate: latestReport?.testDate ? new Date(latestReport.testDate).toLocaleDateString() : undefined,
          supplyChainEvents: supplyChainEvents.map(event => ({
            type: event.eventType.replace(/_/g, " "),
            location: typeof event.location === 'object' ? event.location.address : (event.location || "Unknown"),
            date: event.eventDate ? new Date(event.eventDate).toLocaleDateString() : "N/A",
          })),
        };

        return {
          html: generateBatchCertificateHtml(certificateData),
          filename: `veritrace-certificate-${batch.batchNumber}.html`,
        };
      }),

    generateComparisonReport: protectedProcedure.query(async () => {
      const brands = await getAllBrands();
      const batches = await getAllBatches();
      const labReports = await getAllLabReports();

      const brandMetrics = brands.map(brand => {
        const brandBatches = batches.filter(b => (b as any).brandId === brand.id);
        const brandReports = labReports.filter(r => 
          brandBatches.some(b => b.id === r.batchId)
        );
        const verifiedReports = brandReports.filter(r => r.verificationStatus === "VERIFIED");
        const avgPurity = brandReports.length > 0 
          ? brandReports.reduce((sum, r) => sum + (r.pollenCount || 0), 0) / brandReports.length / 100
          : 0;

        return {
          name: brand.name,
          totalBatches: brandBatches.length,
          verifiedBatches: verifiedReports.length,
          verificationRate: brandBatches.length > 0 ? (verifiedReports.length / brandBatches.length) * 100 : 0,
          complianceScore: Math.min(100, (verifiedReports.length / Math.max(1, brandBatches.length)) * 100 + avgPurity * 10),
          avgPurityScore: Math.min(100, avgPurity),
        };
      });

      const reportData: ComparisonReportData = {
        generatedAt: new Date().toLocaleString(),
        brands: brandMetrics,
        summary: {
          totalBrands: brands.length,
          avgVerificationRate: brandMetrics.length > 0 
            ? brandMetrics.reduce((sum, b) => sum + b.verificationRate, 0) / brandMetrics.length 
            : 0,
          avgComplianceScore: brandMetrics.length > 0 
            ? brandMetrics.reduce((sum, b) => sum + b.complianceScore, 0) / brandMetrics.length 
            : 0,
        },
      };

      return {
        html: generateComparisonReportHtml(reportData),
        filename: `veritrace-comparison-report-${Date.now()}.html`,
      };
    }),

    generateComplianceSummary: protectedProcedure.query(async () => {
      const stats = await getDocumentExpiryStats();
      const allDocs = await getAllCrossBorderDocuments();

      // Group by document type
      const byType: Record<string, { count: number; validCount: number }> = {};
      allDocs.forEach(doc => {
        if (!byType[doc.documentType]) {
          byType[doc.documentType] = { count: 0, validCount: 0 };
        }
        byType[doc.documentType].count++;
        if (doc.complianceStatus === "APPROVED") {
          byType[doc.documentType].validCount++;
        }
      });

      const recommendations: string[] = [];
      if (stats.expired > 0) {
        recommendations.push(`Renew ${stats.expired} expired document(s) immediately to maintain compliance.`);
      }
      if (stats.expiringSoon > 0) {
        recommendations.push(`Schedule renewal for ${stats.expiringSoon} document(s) expiring within 7 days.`);
      }
      if (stats.expiringThisMonth > 0) {
        recommendations.push(`Plan ahead for ${stats.expiringThisMonth} document(s) expiring this month.`);
      }
      if (allDocs.length === 0) {
        recommendations.push("Start uploading cross-border compliance documents to track your shipments.");
      }

      const summaryData: ComplianceSummaryData = {
        generatedAt: new Date().toLocaleString(),
        period: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
        documents: {
          total: allDocs.length,
          valid: stats.valid,
          expiringSoon: stats.expiringSoon,
          expired: stats.expired,
        },
        byType: Object.entries(byType).map(([type, data]) => ({
          type,
          count: data.count,
          validCount: data.validCount,
        })),
        recommendations,
      };

      return {
        html: generateComplianceSummaryHtml(summaryData),
        filename: `veritrace-compliance-summary-${Date.now()}.html`,
      };
    }),
  }),

  // Beekeeper onboarding and management
  beekeepers: router({
    create: protectedProcedure
      .input(z.object({
        firstName: z.string().min(1),
        lastName: z.string().min(1),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        bio: z.string().optional(),
        story: z.string().optional(),
        yearsExperience: z.number().min(0).optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        region: z.string().optional(),
        country: z.string().optional(),
        primaryBrandId: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        // Geocode address if provided
        let coordinates: { lat: number; lng: number } | undefined;
        if (input.address) {
          const fullAddress = [input.address, input.city, input.region, input.country].filter(Boolean).join(", ");
          coordinates = await geocodeWithFallback(fullAddress);
        }
        
        return await createBeekeeper({
          ...input,
          coordinates,
        });
      }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getBeekeeperById(input.id);
      }),

    getAll: protectedProcedure.query(async () => {
      return await getAllBeekeepers();
    }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        firstName: z.string().optional(),
        lastName: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        photoUrl: z.string().optional(),
        bio: z.string().optional(),
        story: z.string().optional(),
        yearsExperience: z.number().min(0).optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        region: z.string().optional(),
        country: z.string().optional(),
        primaryBrandId: z.number().optional(),
        status: z.enum(["PENDING", "APPROVED", "SUSPENDED"]).optional(),
        onboardingCompleted: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        
        // Geocode address if changed
        let coordinates: { lat: number; lng: number } | undefined;
        if (data.address) {
          const fullAddress = [data.address, data.city, data.region, data.country].filter(Boolean).join(", ");
          coordinates = await geocodeWithFallback(fullAddress);
        }
        
        return await updateBeekeeper(id, { ...data, coordinates });
      }),

    uploadPhoto: protectedProcedure
      .input(z.object({
        beekeeperId: z.number(),
        photoData: z.string(), // base64
        mimeType: z.string(),
      }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.photoData, "base64");
        const fileKey = `beekeepers/${input.beekeeperId}/photo-${nanoid()}.${input.mimeType.split("/")[1]}`;
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        await updateBeekeeper(input.beekeeperId, { photoUrl: url });
        return { url };
      }),

    completeOnboarding: protectedProcedure
      .input(z.object({ beekeeperId: z.number() }))
      .mutation(async ({ input }) => {
        return await updateBeekeeper(input.beekeeperId, { 
          onboardingCompleted: true,
          status: "APPROVED"
        });
      }),
  }),

  // Apiary management
  apiaries: router({
    create: protectedProcedure
      .input(z.object({
        beekeeperId: z.number(),
        name: z.string().min(1),
        description: z.string().optional(),
        address: z.string(),
        city: z.string().optional(),
        region: z.string().optional(),
        country: z.string().optional(),
        numberOfHives: z.number().min(1).optional(),
        floralSources: z.array(z.string()).optional(),
        terrain: z.string().optional(),
        altitude: z.number().optional(),
        organicCertified: z.boolean().optional(),
        pesticideFree: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        // Geocode address
        const fullAddress = [input.address, input.city, input.region, input.country].filter(Boolean).join(", ");
        const coordinates = await geocodeWithFallback(fullAddress);
        
        return await createApiary({
          ...input,
          coordinates,
        });
      }),

    getByBeekeeper: protectedProcedure
      .input(z.object({ beekeeperId: z.number() }))
      .query(async ({ input }) => {
        return await getApiariesByBeekeeper(input.beekeeperId);
      }),

    getAll: protectedProcedure.query(async () => {
      return await getAllApiaries();
    }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        region: z.string().optional(),
        country: z.string().optional(),
        numberOfHives: z.number().optional(),
        floralSources: z.array(z.string()).optional(),
        terrain: z.string().optional(),
        altitude: z.number().optional(),
        organicCertified: z.boolean().optional(),
        pesticideFree: z.boolean().optional(),
        status: z.enum(["ACTIVE", "INACTIVE", "SEASONAL"]).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        
        // Geocode address if changed
        let coordinates: { lat: number; lng: number } | undefined;
        if (data.address) {
          const fullAddress = [data.address, data.city, data.region, data.country].filter(Boolean).join(", ");
          coordinates = await geocodeWithFallback(fullAddress);
        }
        
        return await updateApiary(id, { ...data, coordinates });
      }),

    uploadPhotos: protectedProcedure
      .input(z.object({
        apiaryId: z.number(),
        photos: z.array(z.object({
          data: z.string(), // base64
          mimeType: z.string(),
        })),
      }))
      .mutation(async ({ input }) => {
        const uploadedUrls: string[] = [];
        
        for (const photo of input.photos) {
          const buffer = Buffer.from(photo.data, "base64");
          const fileKey = `apiaries/${input.apiaryId}/photo-${nanoid()}.${photo.mimeType.split("/")[1]}`;
          const { url } = await storagePut(fileKey, buffer, photo.mimeType);
          uploadedUrls.push(url);
        }
        
        return { urls: uploadedUrls };
      }),
  }),

  // Beekeeper certifications
  certifications: router({
    create: protectedProcedure
      .input(z.object({
        beekeeperId: z.number(),
        certificationType: z.enum([
          "ORGANIC",
          "BEEKEEPING_LICENSE",
          "FOOD_SAFETY",
          "QUALITY_ASSURANCE",
          "TRAINING_CERTIFICATE",
          "ASSOCIATION_MEMBERSHIP",
          "OTHER"
        ]),
        name: z.string().min(1),
        issuingAuthority: z.string().min(1),
        certificateNumber: z.string().optional(),
        issueDate: z.string().transform(s => new Date(s)),
        expiryDate: z.string().transform(s => new Date(s)).optional(),
        documentUrl: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await createBeekeeperCertification(input);
      }),

    getByBeekeeper: protectedProcedure
      .input(z.object({ beekeeperId: z.number() }))
      .query(async ({ input }) => {
        return await getCertificationsByBeekeeper(input.beekeeperId);
      }),

    updateStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["PENDING", "VERIFIED", "REJECTED"]),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await updateCertificationStatus(input.id, input.status, input.notes);
      }),

    uploadDocument: protectedProcedure
      .input(z.object({
        beekeeperId: z.number(),
        certificationId: z.number(),
        documentData: z.string(), // base64
        mimeType: z.string(),
        filename: z.string(),
      }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.documentData, "base64");
        const fileKey = `certifications/${input.beekeeperId}/${input.certificationId}-${nanoid()}-${input.filename}`;
        const { url } = await storagePut(fileKey, buffer, input.mimeType);
        return { url };
      }),
  }),

  // Cron Job Manager
  cronJobs: router({
    getAll: protectedProcedure
      .query(() => {
        return getAllJobs();
      }),

    getStatus: protectedProcedure
      .query(() => {
        return getCronManagerStatus();
      }),

    get: protectedProcedure
      .input(z.object({ jobId: z.string() }))
      .query(({ input }) => {
        return getJob(input.jobId);
      }),

    toggle: protectedProcedure
      .input(z.object({
        jobId: z.string(),
        enabled: z.boolean(),
      }))
      .mutation(({ input }) => {
        return toggleJob(input.jobId, input.enabled);
      }),

    trigger: protectedProcedure
      .input(z.object({ jobId: z.string() }))
      .mutation(async ({ input }) => {
        return await triggerJob(input.jobId);
      }),

    updateSchedule: protectedProcedure
      .input(z.object({
        jobId: z.string(),
        cronExpression: z.string(),
      }))
      .mutation(({ input }) => {
        return updateJobSchedule(input.jobId, input.cronExpression);
      }),

    getHistory: protectedProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(({ input }) => {
        return getJobHistory(input.limit);
      }),
  }),

  // Inventory Management Router
  inventory: router({
    // Create inventory for a batch
    create: protectedProcedure
      .input(z.object({
        batchId: z.number(),
        currentStock: z.string(),
        unitType: z.enum(["JARS", "KG", "LB", "CASES"]).optional(),
        unitSize: z.string().optional(),
        minimumStock: z.string().optional(),
        reorderPoint: z.string().optional(),
        maximumStock: z.string().optional(),
        warehouseLocation: z.string().optional(),
        storageZone: z.string().optional(),
        expiryDate: z.string().transform(s => new Date(s)).optional(),
        lotNumber: z.string().optional(),
        unitCost: z.string().optional(),
        currency: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const availableStock = input.currentStock; // Initially all stock is available
        return await createInventory({
          ...input,
          availableStock,
        });
      }),

    // Get inventory by batch
    getByBatch: publicProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await getInventoryByBatch(input.batchId);
      }),

    // Get all inventory
    getAll: protectedProcedure
      .query(async () => {
        return await getAllInventory();
      }),

    // Get inventory with batch details
    getAllWithBatches: protectedProcedure
      .query(async () => {
        return await getInventoryWithBatches();
      }),

    // Update inventory
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        currentStock: z.string().optional(),
        reservedStock: z.string().optional(),
        availableStock: z.string().optional(),
        minimumStock: z.string().optional(),
        reorderPoint: z.string().optional(),
        maximumStock: z.string().optional(),
        warehouseLocation: z.string().optional(),
        storageZone: z.string().optional(),
        expiryDate: z.string().transform(s => new Date(s)).optional(),
        lotNumber: z.string().optional(),
        unitCost: z.string().optional(),
        currency: z.string().optional(),
        status: z.enum(["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK", "DISCONTINUED"]).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateInventory(id, data);
        await updateInventoryStatus(id);
        return { success: true };
      }),

    // Get low stock inventory
    getLowStock: protectedProcedure
      .query(async () => {
        return await getLowStockInventory();
      }),

    // Get out of stock inventory
    getOutOfStock: protectedProcedure
      .query(async () => {
        return await getOutOfStockInventory();
      }),

    // Get inventory statistics
    getStats: protectedProcedure
      .query(async () => {
        return await getInventoryStats();
      }),

    // Add stock (stock in)
    addStock: protectedProcedure
      .input(z.object({
        inventoryId: z.number(),
        quantity: z.string(),
        reason: z.string().optional(),
        notes: z.string().optional(),
        referenceType: z.enum(["ORDER", "PURCHASE", "TRANSFER", "ADJUSTMENT", "OTHER"]).optional(),
        referenceId: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const inv = await getAllInventory();
        const item = inv.find(i => i.id === input.inventoryId);
        if (!item) throw new Error("Inventory not found");

        const previousStock = parseFloat(item.currentStock?.toString() || "0");
        const quantity = parseFloat(input.quantity);
        const newStock = previousStock + quantity;

        // Create movement record
        await createInventoryMovement({
          inventoryId: input.inventoryId,
          batchId: item.batchId,
          movementType: "STOCK_IN",
          quantity: input.quantity,
          previousStock: previousStock.toString(),
          newStock: newStock.toString(),
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          reason: input.reason,
          notes: input.notes,
          performedBy: ctx.user?.id,
          performedByName: ctx.user?.name || undefined,
        });

        // Update inventory
        const reservedStock = parseFloat(item.reservedStock?.toString() || "0");
        await updateInventory(input.inventoryId, {
          currentStock: newStock.toString(),
          availableStock: (newStock - reservedStock).toString(),
          lastMovementAt: new Date(),
        });

        await updateInventoryStatus(input.inventoryId);
        return { success: true, newStock };
      }),

    // Remove stock (stock out)
    removeStock: protectedProcedure
      .input(z.object({
        inventoryId: z.number(),
        quantity: z.string(),
        movementType: z.enum(["STOCK_OUT", "DAMAGE", "EXPIRED", "SAMPLE"]),
        reason: z.string().optional(),
        notes: z.string().optional(),
        referenceType: z.enum(["ORDER", "PURCHASE", "TRANSFER", "ADJUSTMENT", "OTHER"]).optional(),
        referenceId: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const inv = await getAllInventory();
        const item = inv.find(i => i.id === input.inventoryId);
        if (!item) throw new Error("Inventory not found");

        const previousStock = parseFloat(item.currentStock?.toString() || "0");
        const quantity = parseFloat(input.quantity);
        const newStock = Math.max(0, previousStock - quantity);

        // Create movement record
        await createInventoryMovement({
          inventoryId: input.inventoryId,
          batchId: item.batchId,
          movementType: input.movementType,
          quantity: input.quantity,
          previousStock: previousStock.toString(),
          newStock: newStock.toString(),
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          reason: input.reason,
          notes: input.notes,
          performedBy: ctx.user?.id,
          performedByName: ctx.user?.name || undefined,
        });

        // Update inventory
        const reservedStock = parseFloat(item.reservedStock?.toString() || "0");
        await updateInventory(input.inventoryId, {
          currentStock: newStock.toString(),
          availableStock: Math.max(0, newStock - reservedStock).toString(),
          lastMovementAt: new Date(),
        });

        await updateInventoryStatus(input.inventoryId);
        return { success: true, newStock };
      }),

    // Adjust stock (correction)
    adjustStock: protectedProcedure
      .input(z.object({
        inventoryId: z.number(),
        newStock: z.string(),
        reason: z.string(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const inv = await getAllInventory();
        const item = inv.find(i => i.id === input.inventoryId);
        if (!item) throw new Error("Inventory not found");

        const previousStock = parseFloat(item.currentStock?.toString() || "0");
        const newStock = parseFloat(input.newStock);
        const difference = newStock - previousStock;

        // Create movement record
        await createInventoryMovement({
          inventoryId: input.inventoryId,
          batchId: item.batchId,
          movementType: "ADJUSTMENT",
          quantity: Math.abs(difference).toString(),
          previousStock: previousStock.toString(),
          newStock: input.newStock,
          referenceType: "ADJUSTMENT",
          reason: input.reason,
          notes: input.notes,
          performedBy: ctx.user?.id,
          performedByName: ctx.user?.name || undefined,
        });

        // Update inventory
        const reservedStock = parseFloat(item.reservedStock?.toString() || "0");
        await updateInventory(input.inventoryId, {
          currentStock: input.newStock,
          availableStock: Math.max(0, newStock - reservedStock).toString(),
          lastMovementAt: new Date(),
          lastStockCheck: new Date(),
        });

        await updateInventoryStatus(input.inventoryId);
        return { success: true, adjustment: difference };
      }),

    // Transfer stock between locations
    transferStock: protectedProcedure
      .input(z.object({
        inventoryId: z.number(),
        quantity: z.string(),
        fromLocation: z.string(),
        toLocation: z.string(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const inv = await getAllInventory();
        const item = inv.find(i => i.id === input.inventoryId);
        if (!item) throw new Error("Inventory not found");

        const currentStock = parseFloat(item.currentStock?.toString() || "0");

        // Create transfer movement record
        await createInventoryMovement({
          inventoryId: input.inventoryId,
          batchId: item.batchId,
          movementType: "TRANSFER",
          quantity: input.quantity,
          previousStock: currentStock.toString(),
          newStock: currentStock.toString(), // Stock doesn't change, just location
          referenceType: "TRANSFER",
          fromLocation: input.fromLocation,
          toLocation: input.toLocation,
          notes: input.notes,
          performedBy: ctx.user?.id,
          performedByName: ctx.user?.name || undefined,
        });

        // Update warehouse location
        await updateInventory(input.inventoryId, {
          warehouseLocation: input.toLocation,
          lastMovementAt: new Date(),
        });

        return { success: true };
      }),
  }),

  // Inventory Movements Router
  inventoryMovements: router({
    getByInventory: protectedProcedure
      .input(z.object({ inventoryId: z.number() }))
      .query(async ({ input }) => {
        return await getMovementsByInventory(input.inventoryId);
      }),

    getByBatch: protectedProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await getMovementsByBatch(input.batchId);
      }),

    getAll: protectedProcedure
      .query(async () => {
        return await getAllMovements();
      }),

    getRecent: protectedProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(async ({ input }) => {
        return await getRecentMovements(input.limit || 50);
      }),
  }),

  // Stock Forecasting Router
  forecasting: router({
    // Get forecast for a specific batch
    getBatchForecast: protectedProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await generateBatchForecast(input.batchId);
      }),

    // Get forecasts for all inventory items
    getAllForecasts: protectedProcedure
      .query(async () => {
        return await generateAllForecasts();
      }),

    // Get items that need reordering
    getReorderRecommendations: protectedProcedure
      .query(async () => {
        return await getReorderRecommendations();
      }),

    // Get forecast summary statistics
    getSummary: protectedProcedure
      .query(async () => {
        return await getForecastSummary();
      }),

    // Get trend analysis for a batch
    getTrendAnalysis: protectedProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        const movements = await getMovementsByBatch(input.batchId);
        const movementData = movements.map(m => ({
          id: m.id,
          batchId: m.batchId,
          movementType: m.movementType,
          quantity: m.quantity,
          movementDate: m.movementDate
        }));
        return analyzeTrend(movementData);
      }),

    // Get seasonal patterns for a batch
    getSeasonalPattern: protectedProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        const movements = await getMovementsByBatch(input.batchId);
        const movementData = movements.map(m => ({
          id: m.id,
          batchId: m.batchId,
          movementType: m.movementType,
          quantity: m.quantity,
          movementDate: m.movementDate
        }));
        return detectSeasonalPattern(movementData);
      }),

    // Get consumption rate for a batch
    getConsumptionRate: protectedProcedure
      .input(z.object({ 
        batchId: z.number(),
        days: z.number().optional()
      }))
      .query(async ({ input }) => {
        const movements = await getMovementsByBatch(input.batchId);
        const movementData = movements.map(m => ({
          id: m.id,
          batchId: m.batchId,
          movementType: m.movementType,
          quantity: m.quantity,
          movementDate: m.movementDate
        }));
        const dailyRate = calculateDailyConsumption(movementData, input.days || 30);
        return {
          dailyRate,
          weeklyRate: dailyRate * 7,
          monthlyRate: dailyRate * 30
        };
      }),
  }),

  // Inventory Alerts Router
  inventoryAlerts: router({
    getActive: protectedProcedure
      .query(async () => {
        return await getActiveAlerts();
      }),

    getByInventory: protectedProcedure
      .input(z.object({ inventoryId: z.number() }))
      .query(async ({ input }) => {
        return await getAlertsByInventory(input.inventoryId);
      }),

    acknowledge: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        return await acknowledgeAlert(input.id, ctx.user?.id || 0);
      }),

    resolve: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await resolveAlert(input.id);
      }),

    dismiss: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await dismissAlert(input.id);
      }),

    // Send out of stock notification
    sendOutOfStockNotification: protectedProcedure
      .mutation(async () => {
        return await sendOutOfStockNotification();
      }),

    // Send low stock notification
    sendLowStockNotification: protectedProcedure
      .mutation(async () => {
        return await sendLowStockNotification();
      }),

    // Send inventory summary
    sendSummary: protectedProcedure
      .mutation(async () => {
        return await sendInventorySummary();
      }),

    // Run full inventory check
    runCheck: protectedProcedure
      .mutation(async () => {
        return await runInventoryCheck();
      }),

    // Notify critical stock level
    notifyCritical: protectedProcedure
      .input(z.object({
        batchId: z.number(),
        currentStock: z.number(),
        minimumStock: z.number(),
        unitType: z.string(),
      }))
      .mutation(async ({ input }) => {
        return await notifyCriticalStock(
          input.batchId,
          input.currentStock,
          input.minimumStock,
          input.unitType
        );
      }),
  }),

  // Warehouse Management Router
  warehouses: router({
    // Create warehouse
    create: protectedProcedure
      .input(z.object({
        name: z.string(),
        code: z.string(),
        address: z.string(),
        city: z.string(),
        region: z.string().optional(),
        country: z.string().optional(),
        postalCode: z.string().optional(),
        coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
        totalCapacity: z.string().optional(),
        capacityUnit: z.enum(["JARS", "KG", "PALLETS", "CUBIC_METERS"]).optional(),
        managerName: z.string().optional(),
        contactEmail: z.string().optional(),
        contactPhone: z.string().optional(),
        operatingHours: z.string().optional(),
        temperatureControlled: z.boolean().optional(),
        minTemperature: z.string().optional(),
        maxTemperature: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await createWarehouse(input);
      }),

    // Get warehouse by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getWarehouseById(input.id);
      }),

    // Get warehouse by code
    getByCode: protectedProcedure
      .input(z.object({ code: z.string() }))
      .query(async ({ input }) => {
        return await getWarehouseByCode(input.code);
      }),

    // Get all warehouses
    getAll: protectedProcedure
      .query(async () => {
        return await getAllWarehouses();
      }),

    // Get active warehouses
    getActive: protectedProcedure
      .query(async () => {
        return await getActiveWarehouses();
      }),

    // Update warehouse
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        address: z.string().optional(),
        city: z.string().optional(),
        region: z.string().optional(),
        country: z.string().optional(),
        postalCode: z.string().optional(),
        coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
        totalCapacity: z.string().optional(),
        usedCapacity: z.string().optional(),
        managerName: z.string().optional(),
        contactEmail: z.string().optional(),
        contactPhone: z.string().optional(),
        operatingHours: z.string().optional(),
        temperatureControlled: z.boolean().optional(),
        minTemperature: z.string().optional(),
        maxTemperature: z.string().optional(),
        status: z.enum(["ACTIVE", "INACTIVE", "MAINTENANCE", "CLOSED"]).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return await updateWarehouse(id, data);
      }),

    // Delete warehouse
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await deleteWarehouse(input.id);
      }),

    // Get warehouse stats
    getStats: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getWarehouseStats(input.id);
      }),

    // Get all warehouse stats
    getAllStats: protectedProcedure
      .query(async () => {
        return await getAllWarehouseStats();
      }),
  }),

  // Storage Zones Router
  storageZones: router({
    // Create zone
    create: protectedProcedure
      .input(z.object({
        warehouseId: z.number(),
        name: z.string(),
        code: z.string(),
        zoneType: z.enum(["RECEIVING", "STORAGE", "PICKING", "PACKING", "COLD_STORAGE", "QUARANTINE", "RETURNS", "SHIPPING"]).optional(),
        capacity: z.string().optional(),
        temperatureMin: z.string().optional(),
        temperatureMax: z.string().optional(),
        humidityMin: z.string().optional(),
        humidityMax: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await createStorageZone(input);
      }),

    // Get zone by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getStorageZoneById(input.id);
      }),

    // Get zones by warehouse
    getByWarehouse: protectedProcedure
      .input(z.object({ warehouseId: z.number() }))
      .query(async ({ input }) => {
        return await getZonesByWarehouse(input.warehouseId);
      }),

    // Get all zones
    getAll: protectedProcedure
      .query(async () => {
        return await getAllStorageZones();
      }),

    // Update zone
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        code: z.string().optional(),
        zoneType: z.enum(["RECEIVING", "STORAGE", "PICKING", "PACKING", "COLD_STORAGE", "QUARANTINE", "RETURNS", "SHIPPING"]).optional(),
        capacity: z.string().optional(),
        usedCapacity: z.string().optional(),
        temperatureMin: z.string().optional(),
        temperatureMax: z.string().optional(),
        humidityMin: z.string().optional(),
        humidityMax: z.string().optional(),
        status: z.enum(["ACTIVE", "INACTIVE", "FULL"]).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return await updateStorageZone(id, data);
      }),

    // Delete zone
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await deleteStorageZone(input.id);
      }),
  }),

  // Storage Bins Router
  storageBins: router({
    // Create bin
    create: protectedProcedure
      .input(z.object({
        zoneId: z.number(),
        warehouseId: z.number(),
        binCode: z.string(),
        aisle: z.string().optional(),
        rack: z.string().optional(),
        shelf: z.string().optional(),
        position: z.string().optional(),
        maxCapacity: z.string().optional(),
        capacityUnit: z.enum(["JARS", "KG", "CASES", "PALLETS"]).optional(),
        binType: z.enum(["STANDARD", "BULK", "PICK", "OVERFLOW", "RESERVE"]).optional(),
      }))
      .mutation(async ({ input }) => {
        return await createStorageBin(input);
      }),

    // Get bin by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getStorageBinById(input.id);
      }),

    // Get bins by zone
    getByZone: protectedProcedure
      .input(z.object({ zoneId: z.number() }))
      .query(async ({ input }) => {
        return await getBinsByZone(input.zoneId);
      }),

    // Get bins by warehouse
    getByWarehouse: protectedProcedure
      .input(z.object({ warehouseId: z.number() }))
      .query(async ({ input }) => {
        return await getBinsByWarehouse(input.warehouseId);
      }),

    // Get available bins
    getAvailable: protectedProcedure
      .input(z.object({ warehouseId: z.number() }))
      .query(async ({ input }) => {
        return await getAvailableBins(input.warehouseId);
      }),

    // Update bin
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        binCode: z.string().optional(),
        aisle: z.string().optional(),
        rack: z.string().optional(),
        shelf: z.string().optional(),
        position: z.string().optional(),
        maxCapacity: z.string().optional(),
        currentOccupancy: z.string().optional(),
        binType: z.enum(["STANDARD", "BULK", "PICK", "OVERFLOW", "RESERVE"]).optional(),
        status: z.enum(["AVAILABLE", "OCCUPIED", "RESERVED", "BLOCKED"]).optional(),
        currentBatchId: z.number().optional(),
        currentInventoryId: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return await updateStorageBin(id, data);
      }),

    // Delete bin
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await deleteStorageBin(input.id);
      }),
  }),

  // Warehouse Transfers Router
  warehouseTransfers: router({
    // Create transfer request
    create: protectedProcedure
      .input(z.object({
        fromWarehouseId: z.number(),
        toWarehouseId: z.number(),
        fromZoneId: z.number().optional(),
        toZoneId: z.number().optional(),
        fromBinId: z.number().optional(),
        toBinId: z.number().optional(),
        batchId: z.number(),
        inventoryId: z.number(),
        quantity: z.string(),
        priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
        reason: z.string().optional(),
        notes: z.string().optional(),
        scheduledDate: z.string().transform(s => new Date(s)).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const transferNumber = `TRF-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;
        return await createWarehouseTransfer({
          ...input,
          transferNumber,
          requestedBy: ctx.user?.id,
          requestedByName: ctx.user?.name || undefined,
        });
      }),

    // Get transfer by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getWarehouseTransferById(input.id);
      }),

    // Get transfer by number
    getByNumber: protectedProcedure
      .input(z.object({ transferNumber: z.string() }))
      .query(async ({ input }) => {
        return await getWarehouseTransferByNumber(input.transferNumber);
      }),

    // Get all transfers
    getAll: protectedProcedure
      .query(async () => {
        return await getAllWarehouseTransfers();
      }),

    // Get transfers by warehouse
    getByWarehouse: protectedProcedure
      .input(z.object({ warehouseId: z.number() }))
      .query(async ({ input }) => {
        return await getTransfersByWarehouse(input.warehouseId);
      }),

    // Get pending transfers
    getPending: protectedProcedure
      .query(async () => {
        return await getPendingTransfers();
      }),

    // Get in-transit transfers
    getInTransit: protectedProcedure
      .query(async () => {
        return await getInTransitTransfers();
      }),

    // Update transfer status
    updateStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["DRAFT", "PENDING", "APPROVED", "IN_TRANSIT", "COMPLETED", "CANCELLED", "REJECTED"]),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const updateData: Record<string, unknown> = { status: input.status };
        
        if (input.status === "APPROVED") {
          updateData.approvedBy = ctx.user?.id;
          updateData.approvedByName = ctx.user?.name;
          updateData.approvedAt = new Date();
        } else if (input.status === "COMPLETED") {
          updateData.completedBy = ctx.user?.id;
          updateData.completedByName = ctx.user?.name;
          updateData.completedAt = new Date();
          updateData.actualReceiveDate = new Date();
        } else if (input.status === "IN_TRANSIT") {
          updateData.actualShipDate = new Date();
        }
        
        if (input.notes) {
          updateData.notes = input.notes;
        }
        
        return await updateWarehouseTransfer(input.id, updateData);
      }),

    // Execute transfer (complete the physical movement)
    execute: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const transfer = await getWarehouseTransferById(input.id);
        if (!transfer) throw new Error("Transfer not found");
        if (transfer.status !== "APPROVED" && transfer.status !== "IN_TRANSIT") {
          throw new Error("Transfer must be approved or in transit to execute");
        }

        // Update source inventory location
        const sourceLocations = await getLocationsByInventory(transfer.inventoryId);
        const sourceLocation = sourceLocations.find(l => l.warehouseId === transfer.fromWarehouseId);
        
        if (sourceLocation) {
          const newQuantity = parseFloat(sourceLocation.quantity?.toString() || "0") - parseFloat(transfer.quantity?.toString() || "0");
          if (newQuantity <= 0) {
            await deleteInventoryLocation(sourceLocation.id);
          } else {
            await updateInventoryLocation(sourceLocation.id, { quantity: newQuantity.toString() });
          }
        }

        // Create or update destination inventory location
        const destLocations = await getLocationsByInventory(transfer.inventoryId);
        const destLocation = destLocations.find(l => l.warehouseId === transfer.toWarehouseId);
        
        if (destLocation) {
          const newQuantity = parseFloat(destLocation.quantity?.toString() || "0") + parseFloat(transfer.quantity?.toString() || "0");
          await updateInventoryLocation(destLocation.id, { quantity: newQuantity.toString() });
        } else {
          await createInventoryLocation({
            inventoryId: transfer.inventoryId,
            batchId: transfer.batchId,
            warehouseId: transfer.toWarehouseId,
            zoneId: transfer.toZoneId || undefined,
            binId: transfer.toBinId || undefined,
            quantity: transfer.quantity?.toString() || "0",
          });
        }

        // Update warehouse capacities
        await updateWarehouseCapacity(transfer.fromWarehouseId);
        await updateWarehouseCapacity(transfer.toWarehouseId);

        // Mark transfer as completed
        await updateWarehouseTransfer(input.id, {
          status: "COMPLETED",
          completedBy: ctx.user?.id,
          completedByName: ctx.user?.name || undefined,
          completedAt: new Date(),
          actualReceiveDate: new Date(),
        });

        return { success: true };
      }),
  }),

  // Inventory Locations Router
  inventoryLocations: router({
    // Create location
    create: protectedProcedure
      .input(z.object({
        inventoryId: z.number(),
        batchId: z.number(),
        warehouseId: z.number(),
        zoneId: z.number().optional(),
        binId: z.number().optional(),
        quantity: z.string(),
      }))
      .mutation(async ({ input }) => {
        const result = await createInventoryLocation(input);
        await updateWarehouseCapacity(input.warehouseId);
        return result;
      }),

    // Get location by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getInventoryLocationById(input.id);
      }),

    // Get locations by inventory
    getByInventory: protectedProcedure
      .input(z.object({ inventoryId: z.number() }))
      .query(async ({ input }) => {
        return await getLocationsByInventory(input.inventoryId);
      }),

    // Get locations by warehouse
    getByWarehouse: protectedProcedure
      .input(z.object({ warehouseId: z.number() }))
      .query(async ({ input }) => {
        return await getLocationsByWarehouse(input.warehouseId);
      }),

    // Get locations by batch
    getByBatch: protectedProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await getLocationsByBatch(input.batchId);
      }),

    // Update location
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        quantity: z.string().optional(),
        zoneId: z.number().optional(),
        binId: z.number().optional(),
        status: z.enum(["ACTIVE", "RESERVED", "PICKING", "TRANSFERRING"]).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const location = await getInventoryLocationById(id);
        const result = await updateInventoryLocation(id, data);
        if (location) {
          await updateWarehouseCapacity(location.warehouseId);
        }
        return result;
      }),

    // Delete location
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const location = await getInventoryLocationById(input.id);
        const result = await deleteInventoryLocation(input.id);
        if (location) {
          await updateWarehouseCapacity(location.warehouseId);
        }
        return result;
      }),
  }),

  // Reorder Configuration Router
  reorderConfigs: router({
    // Create reorder config
    create: protectedProcedure
      .input(z.object({
        inventoryId: z.number(),
        batchId: z.number(),
        reorderPoint: z.string(),
        reorderQuantity: z.string(),
        safetyStock: z.string().optional(),
        leadTimeDays: z.number().optional(),
        autoCalculate: z.boolean().optional(),
        calculationPeriodDays: z.number().optional(),
        emailNotification: z.boolean().optional(),
        inAppNotification: z.boolean().optional(),
        notifyEmails: z.array(z.string()).optional(),
        alertFrequency: z.enum(["ONCE", "DAILY", "WEEKLY"]).optional(),
      }))
      .mutation(async ({ input }) => {
        return await createReorderConfig(input);
      }),

    // Get config by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getReorderConfigById(input.id);
      }),

    // Get config by inventory
    getByInventory: protectedProcedure
      .input(z.object({ inventoryId: z.number() }))
      .query(async ({ input }) => {
        return await getReorderConfigByInventory(input.inventoryId);
      }),

    // Get all configs
    getAll: protectedProcedure
      .query(async () => {
        return await getAllReorderConfigs();
      }),

    // Get active configs
    getActive: protectedProcedure
      .query(async () => {
        return await getActiveReorderConfigs();
      }),

    // Update config
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        reorderPoint: z.string().optional(),
        reorderQuantity: z.string().optional(),
        safetyStock: z.string().optional(),
        leadTimeDays: z.number().optional(),
        autoCalculate: z.boolean().optional(),
        calculationPeriodDays: z.number().optional(),
        emailNotification: z.boolean().optional(),
        inAppNotification: z.boolean().optional(),
        notifyEmails: z.array(z.string()).optional(),
        alertFrequency: z.enum(["ONCE", "DAILY", "WEEKLY"]).optional(),
        isActive: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return await updateReorderConfig(id, data);
      }),

    // Delete config
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await deleteReorderConfig(input.id);
      }),

    // Check and trigger alerts for all active configs
    checkAndTriggerAlerts: protectedProcedure
      .mutation(async ({ ctx }) => {
        const configs = await getActiveReorderConfigs();
        const triggeredAlerts: string[] = [];

        for (const config of configs) {
          // Get current inventory
          const inv = await getInventoryByBatch(config.batchId);
          if (!inv) continue;

          const currentStock = parseFloat(inv.currentStock?.toString() || "0");
          const reorderPoint = parseFloat(config.reorderPoint?.toString() || "0");

          // Check if stock is at or below reorder point
          if (currentStock <= reorderPoint) {
            // Check if there's already a pending alert
            const existingAlerts = await getReorderAlertsByInventory(config.inventoryId);
            const hasPendingAlert = existingAlerts.some(a => 
              a.status === "PENDING" || a.status === "ACKNOWLEDGED"
            );

            if (!hasPendingAlert) {
              // Calculate days until depletion
              const movements = await getMovementsByBatch(config.batchId);
              const outMovements = movements.filter(m => 
                m.movementType === "STOCK_OUT" || m.movementType === "DAMAGE" || m.movementType === "EXPIRED"
              );
              
              let dailyConsumption = 0;
              if (outMovements.length > 0) {
                const totalOut = outMovements.reduce((sum, m) => sum + parseFloat(m.quantity?.toString() || "0"), 0);
                const dates = outMovements.map(m => new Date(m.movementDate).getTime());
                const daySpan = Math.max(1, (Math.max(...dates) - Math.min(...dates)) / (1000 * 60 * 60 * 24));
                dailyConsumption = totalOut / daySpan;
              }

              const daysUntilDepletion = dailyConsumption > 0 ? Math.floor(currentStock / dailyConsumption) : 999;
              const depletionDate = new Date();
              depletionDate.setDate(depletionDate.getDate() + daysUntilDepletion);

              // Determine priority
              let priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" = "MEDIUM";
              if (daysUntilDepletion <= 3) priority = "CRITICAL";
              else if (daysUntilDepletion <= 7) priority = "HIGH";
              else if (daysUntilDepletion <= 14) priority = "MEDIUM";
              else priority = "LOW";

              // Create alert
              const alertNumber = `RA-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;
              await createReorderAlert({
                configId: config.id,
                inventoryId: config.inventoryId,
                batchId: config.batchId,
                alertNumber,
                currentStock: currentStock.toString(),
                reorderPoint: reorderPoint.toString(),
                suggestedQuantity: config.reorderQuantity?.toString() || "0",
                estimatedDepletionDate: depletionDate,
                daysUntilDepletion,
                priority,
              });

              triggeredAlerts.push(alertNumber);

              // Create in-app notification if enabled
              if (config.inAppNotification && ctx.user?.id) {
                // Get batch details for notification message
                const allBatches = await getAllBatches();
                const batch = allBatches.find(b => b.id === config.batchId);
                await createNotification({
                  userId: ctx.user.id,
                  type: "REORDER_ALERT",
                  title: `Reorder Alert: ${batch?.batchNumber || `Batch #${config.batchId}`}`,
                  message: `Stock for batch ${batch?.batchNumber || config.batchId} (${batch?.floralType || "Honey"}) has reached the reorder point. Current: ${currentStock}, Reorder Point: ${reorderPoint}`,
                  referenceType: "reorderAlert",
                  priority: priority === "CRITICAL" ? "HIGH" : "NORMAL",
                });
              }
            }
          }
        }

        return { triggeredAlerts, count: triggeredAlerts.length };
      }),
  }),

  // Reorder Alerts Router
  reorderAlerts: router({
    // Get all alerts
    getAll: protectedProcedure
      .query(async () => {
        return await getAllReorderAlerts();
      }),

    // Get pending alerts
    getPending: protectedProcedure
      .query(async () => {
        return await getPendingReorderAlerts();
      }),

    // Get active alerts
    getActive: protectedProcedure
      .query(async () => {
        return await getActiveReorderAlerts();
      }),

    // Get alert by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getReorderAlertById(input.id);
      }),

    // Get alerts by inventory
    getByInventory: protectedProcedure
      .input(z.object({ inventoryId: z.number() }))
      .query(async ({ input }) => {
        return await getReorderAlertsByInventory(input.inventoryId);
      }),

    // Acknowledge alert
    acknowledge: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        return await acknowledgeReorderAlert(input.id, ctx.user?.id || 0, ctx.user?.name || "Unknown");
      }),

    // Mark as ordered
    markOrdered: protectedProcedure
      .input(z.object({
        id: z.number(),
        orderReference: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        return await markReorderAlertOrdered(
          input.id, 
          ctx.user?.id || 0, 
          ctx.user?.name || "Unknown",
          input.orderReference
        );
      }),

    // Resolve alert
    resolve: protectedProcedure
      .input(z.object({
        id: z.number(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await resolveReorderAlert(input.id, input.notes);
      }),

    // Snooze alert
    snooze: protectedProcedure
      .input(z.object({
        id: z.number(),
        snoozeDays: z.number(),
        reason: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const snoozeUntil = new Date();
        snoozeUntil.setDate(snoozeUntil.getDate() + input.snoozeDays);
        return await snoozeReorderAlert(input.id, snoozeUntil, input.reason);
      }),

    // Dismiss alert
    dismiss: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await dismissReorderAlert(input.id);
      }),

    // Get alert statistics
    getStats: protectedProcedure
      .query(async () => {
        const all = await getAllReorderAlerts();
        return {
          total: all.length,
          pending: all.filter(a => a.status === "PENDING").length,
          acknowledged: all.filter(a => a.status === "ACKNOWLEDGED").length,
          ordered: all.filter(a => a.status === "ORDERED").length,
          resolved: all.filter(a => a.status === "RECEIVED").length,
          snoozed: all.filter(a => a.status === "SNOOZED").length,
          critical: all.filter(a => a.priority === "CRITICAL" && a.status === "PENDING").length,
          high: all.filter(a => a.priority === "HIGH" && a.status === "PENDING").length,
        };
      }),
  }),

  // Pick Lists Router
  pickLists: router({
    // Create pick list
    create: protectedProcedure
      .input(z.object({
        sourceType: z.enum(["ORDER", "TRANSFER", "SAMPLE", "OTHER"]),
        sourceId: z.string().optional(),
        warehouseId: z.number(),
        priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
        dueDate: z.date().optional(),
        notes: z.string().optional(),
        specialInstructions: z.string().optional(),
        items: z.array(z.object({
          inventoryId: z.number(),
          batchId: z.number(),
          batchNumber: z.string(),
          zoneId: z.number().optional(),
          binId: z.number().optional(),
          locationCode: z.string().optional(),
          requestedQuantity: z.string(),
          unitType: z.enum(["JARS", "KG", "LITERS", "UNITS"]).optional(),
        })),
      }))
      .mutation(async ({ input, ctx }) => {
        const pickListNumber = `PL-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;
        
        // Create pick list
        await createPickList({
          pickListNumber,
          sourceType: input.sourceType,
          sourceId: input.sourceId,
          warehouseId: input.warehouseId,
          priority: input.priority || "NORMAL",
          dueDate: input.dueDate,
          notes: input.notes,
          specialInstructions: input.specialInstructions,
          totalItems: input.items.length,
          createdBy: ctx.user?.id,
          createdByName: ctx.user?.name || undefined,
        });

        // Get the created pick list
        const pickList = await getPickListByNumber(pickListNumber);
        if (!pickList) throw new Error("Failed to create pick list");

        // Create pick list items with optimized sequence
        for (let i = 0; i < input.items.length; i++) {
          const item = input.items[i];
          await createPickListItem({
            pickListId: pickList.id,
            inventoryId: item.inventoryId,
            batchId: item.batchId,
            batchNumber: item.batchNumber,
            warehouseId: input.warehouseId,
            zoneId: item.zoneId,
            binId: item.binId,
            locationCode: item.locationCode,
            requestedQuantity: item.requestedQuantity,
            unitType: item.unitType || "JARS",
            pickSequence: i + 1,
          });
        }

        return { pickListNumber, id: pickList.id };
      }),

    // Get all pick lists
    getAll: protectedProcedure
      .query(async () => {
        return await getAllPickLists();
      }),

    // Get pending pick lists
    getPending: protectedProcedure
      .query(async () => {
        return await getPendingPickLists();
      }),

    // Get in-progress pick lists
    getInProgress: protectedProcedure
      .query(async () => {
        return await getInProgressPickLists();
      }),

    // Get pick list by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getPickListById(input.id);
      }),

    // Get pick list with items
    getWithItems: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const pickList = await getPickListById(input.id);
        if (!pickList) return null;
        const items = await getItemsByPickList(input.id);
        return { ...pickList, items };
      }),

    // Get my assigned pick lists
    getMyAssigned: protectedProcedure
      .query(async ({ ctx }) => {
        if (!ctx.user?.id) return [];
        return await getPickListsByAssignee(ctx.user.id);
      }),

    // Assign pick list
    assign: protectedProcedure
      .input(z.object({
        id: z.number(),
        userId: z.number(),
        userName: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        await assignPickList(input.id, input.userId, input.userName);
        
        // Create notification for assignee
        await createNotification({
          userId: input.userId,
          type: "PICK_ASSIGNED",
          title: "New Pick List Assigned",
          message: `You have been assigned a new pick list. Please check your picking queue.`,
          referenceType: "pickList",
          referenceId: input.id,
          actionUrl: `/picking/${input.id}`,
        });

        return { success: true };
      }),

    // Start picking
    start: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await startPickList(input.id);
      }),

    // Complete pick list
    complete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await completePickList(input.id);

        // Update inventory for all picked items
        const items = await getItemsByPickList(input.id);
        for (const item of items) {
          if (item.status === "PICKED" || item.status === "PARTIAL") {
            const pickedQty = parseFloat(item.pickedQuantity?.toString() || "0");
            if (pickedQty > 0) {
              const inv = await getInventoryByBatch(item.batchId);
              if (inv) {
                const currentStock = parseFloat(inv.currentStock?.toString() || "0");
                const newStock = Math.max(0, currentStock - pickedQty);
                
                await createInventoryMovement({
                  inventoryId: inv.id,
                  batchId: item.batchId,
                  movementType: "STOCK_OUT",
                  quantity: pickedQty.toString(),
                  previousStock: currentStock.toString(),
                  newStock: newStock.toString(),
                  referenceType: "ORDER",
                  referenceId: item.pickListId.toString(),
                  performedBy: ctx.user?.id,
                  performedByName: ctx.user?.name || undefined,
                });

                await updateInventory(inv.id, {
                  currentStock: newStock.toString(),
                  lastMovementAt: new Date(),
                });

                await updateInventoryStatus(inv.id);
              }
            }
          }
        }

        return { success: true };
      }),

    // Cancel pick list
    cancel: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await cancelPickList(input.id);
      }),

    // Get pick list statistics
    getStats: protectedProcedure
      .query(async () => {
        const all = await getAllPickLists();
        return {
          total: all.length,
          pending: all.filter(p => p.status === "PENDING").length,
          assigned: all.filter(p => p.status === "ASSIGNED").length,
          inProgress: all.filter(p => p.status === "IN_PROGRESS").length,
          completed: all.filter(p => p.status === "COMPLETED").length,
          partial: all.filter(p => p.status === "PARTIAL").length,
          urgent: all.filter(p => p.priority === "URGENT" && p.status !== "COMPLETED").length,
        };
      }),
  }),

  // Pick List Items Router
  pickListItems: router({
    // Get items by pick list
    getByPickList: protectedProcedure
      .input(z.object({ pickListId: z.number() }))
      .query(async ({ input }) => {
        return await getItemsByPickList(input.pickListId);
      }),

    // Mark item as picked
    markPicked: protectedProcedure
      .input(z.object({
        id: z.number(),
        pickedQuantity: z.string(),
        scannedBarcode: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await markItemPicked(input.id, input.pickedQuantity, input.scannedBarcode);
        
        // Update pick list progress
        const item = await getPickListItemById(input.id);
        if (item) {
          const items = await getItemsByPickList(item.pickListId);
          const pickedCount = items.filter(i => i.status === "PICKED" || i.status === "PARTIAL").length;
          await updatePickList(item.pickListId, { pickedItems: pickedCount });
        }

        return { success: true };
      }),

    // Mark item as partial
    markPartial: protectedProcedure
      .input(z.object({
        id: z.number(),
        pickedQuantity: z.string(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await markItemPartial(input.id, input.pickedQuantity, input.notes);
        
        // Update pick list progress
        const item = await getPickListItemById(input.id);
        if (item) {
          const items = await getItemsByPickList(item.pickListId);
          const pickedCount = items.filter(i => i.status === "PICKED" || i.status === "PARTIAL").length;
          await updatePickList(item.pickListId, { pickedItems: pickedCount });
        }

        return { success: true };
      }),

    // Mark item as unavailable
    markUnavailable: protectedProcedure
      .input(z.object({
        id: z.number(),
        reason: z.string(),
      }))
      .mutation(async ({ input }) => {
        return await markItemUnavailable(input.id, input.reason);
      }),

    // Skip item
    skip: protectedProcedure
      .input(z.object({
        id: z.number(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        return await skipPickListItem(input.id, input.notes);
      }),
  }),

  // Notifications Router
  notifications: router({
    // Get my notifications
    getMy: protectedProcedure
      .query(async ({ ctx }) => {
        if (!ctx.user?.id) return [];
        return await getNotificationsByUser(ctx.user.id);
      }),

    // Get unread notifications
    getUnread: protectedProcedure
      .query(async ({ ctx }) => {
        if (!ctx.user?.id) return [];
        return await getUnreadNotifications(ctx.user.id);
      }),

    // Get unread count
    getUnreadCount: protectedProcedure
      .query(async ({ ctx }) => {
        if (!ctx.user?.id) return 0;
        const unread = await getUnreadNotifications(ctx.user.id);
        return unread.length;
      }),

    // Mark as read
    markRead: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await markNotificationRead(input.id);
      }),

    // Mark all as read
    markAllRead: protectedProcedure
      .mutation(async ({ ctx }) => {
        if (!ctx.user?.id) return;
        return await markAllNotificationsRead(ctx.user.id);
      }),

    // Delete notification
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await deleteNotification(input.id);
      }),
  }),

  // Expiration Alerts Router
  expirationAlerts: router({
    // Get all expiration alerts
    getAll: protectedProcedure
      .query(async () => {
        const alerts = await getAllExpirationAlerts();
        // Enrich with batch data
        const batches = await getAllBatches();
        return alerts.map(alert => {
          const batch = batches.find(b => b.id === alert.batchId);
          return { ...alert, batch };
        });
      }),

    // Get active alerts
    getActive: protectedProcedure
      .query(async () => {
        const alerts = await getActiveExpirationAlerts();
        const batches = await getAllBatches();
        return alerts.map(alert => {
          const batch = batches.find(b => b.id === alert.batchId);
          return { ...alert, batch };
        });
      }),

    // Get alerts by batch
    getByBatch: protectedProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await getExpirationAlertsByBatch(input.batchId);
      }),

    // Acknowledge alert
    acknowledge: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await acknowledgeExpirationAlert(input.id);
      }),

    // Quarantine batch
    quarantine: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        return await quarantineExpirationAlert(
          input.id,
          ctx.user?.id || 0,
          ctx.user?.name || "Unknown"
        );
      }),

    // Dispose batch
    dispose: protectedProcedure
      .input(z.object({ id: z.number(), notes: z.string().optional() }))
      .mutation(async ({ input, ctx }) => {
        return await disposeExpirationAlert(
          input.id,
          ctx.user?.id || 0,
          ctx.user?.name || "Unknown",
          input.notes
        );
      }),

    // Dismiss alert
    dismiss: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        return await updateExpirationAlert(input.id, { status: "DISMISSED" });
      }),

    // Check and create expiration alerts
    checkAndCreate: protectedProcedure
      .mutation(async ({ ctx }) => {
        const thresholds = [30, 14, 7, 3, 1];
        const createdAlerts: string[] = [];
        const batches = await getBatchesWithExpiry();
        const existingAlerts = await getAllExpirationAlerts();
        
        for (const batch of batches) {
          if (!batch.expiryDate) continue;
          
          const now = new Date();
          const expiryDate = new Date(batch.expiryDate);
          const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          
          // Check each threshold
          for (const threshold of thresholds) {
            if (daysUntilExpiry <= threshold && daysUntilExpiry > 0) {
              // Check if alert already exists for this batch and threshold
              const existingAlert = existingAlerts.find(a => 
                a.batchId === batch.id && 
                a.alertThreshold === threshold &&
                (a.status === "PENDING" || a.status === "ACKNOWLEDGED")
              );
              
              if (!existingAlert) {
                const alertNumber = `EA-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;
                
                let priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" = "LOW";
                if (daysUntilExpiry <= 3) priority = "CRITICAL";
                else if (daysUntilExpiry <= 7) priority = "HIGH";
                else if (daysUntilExpiry <= 14) priority = "MEDIUM";
                
                await createExpirationAlert({
                  alertNumber,
                  batchId: batch.id,
                  expiryDate,
                  daysUntilExpiry,
                  alertThreshold: threshold,
                  priority,
                });
                
                createdAlerts.push(alertNumber);
                
                // Create in-app notification
                if (ctx.user?.id) {
                  await createNotification({
                    userId: ctx.user.id,
                    type: "LOW_STOCK", // Using existing type for expiration
                    title: `Expiration Warning: ${batch.batchNumber}`,
                    message: `Batch ${batch.batchNumber} (${batch.floralType}) expires in ${daysUntilExpiry} days`,
                    referenceType: "expirationAlert",
                    priority: priority === "CRITICAL" ? "HIGH" : "NORMAL",
                  });
                }
                
                break; // Only create one alert per batch at a time
              }
            }
          }
        }
        
        return { created: createdAlerts.length, alerts: createdAlerts };
      }),

    // Get expiration statistics
    getStats: protectedProcedure
      .query(async () => {
        const alerts = await getAllExpirationAlerts();
        const expiring30 = await getBatchesExpiringWithin(30);
        const expiring7 = await getBatchesExpiringWithin(7);
        const expired = await getExpiredBatches();
        
        return {
          totalAlerts: alerts.length,
          pending: alerts.filter(a => a.status === "PENDING").length,
          acknowledged: alerts.filter(a => a.status === "ACKNOWLEDGED").length,
          quarantined: alerts.filter(a => a.status === "QUARANTINED").length,
          disposed: alerts.filter(a => a.status === "DISPOSED").length,
          critical: alerts.filter(a => a.priority === "CRITICAL" && a.status === "PENDING").length,
          batchesExpiring30Days: expiring30.length,
          batchesExpiring7Days: expiring7.length,
          expiredBatches: expired.length,
        };
      }),
  }),

  // Expiration Configs Router
  expirationConfigs: router({
    // Get config by batch
    getByBatch: protectedProcedure
      .input(z.object({ batchId: z.number() }))
      .query(async ({ input }) => {
        return await getExpirationConfigByBatch(input.batchId);
      }),

    // Get all configs
    getAll: protectedProcedure
      .query(async () => {
        return await getAllExpirationConfigs();
      }),

    // Create or update config
    upsert: protectedProcedure
      .input(z.object({
        batchId: z.number(),
        alertAt30Days: z.boolean().optional(),
        alertAt14Days: z.boolean().optional(),
        alertAt7Days: z.boolean().optional(),
        alertAt3Days: z.boolean().optional(),
        alertAt1Day: z.boolean().optional(),
        customThresholdDays: z.number().optional(),
        emailNotification: z.boolean().optional(),
        pushNotification: z.boolean().optional(),
        inAppNotification: z.boolean().optional(),
        autoQuarantineOnExpiry: z.boolean().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const existing = await getExpirationConfigByBatch(input.batchId);
        if (existing) {
          await updateExpirationConfig(existing.id, input);
          return { updated: true };
        } else {
          await createExpirationConfig({
            ...input,
            createdBy: ctx.user?.id,
          });
          return { created: true };
        }
      }),
  }),

  // Sales Orders Router
  salesOrders: router({
    // Create order
    create: protectedProcedure
      .input(z.object({
        customerName: z.string(),
        customerEmail: z.string().optional(),
        customerPhone: z.string().optional(),
        shippingAddress: z.object({
          street: z.string(),
          city: z.string(),
          state: z.string(),
          postalCode: z.string(),
          country: z.string(),
        }).optional(),
        priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
        requiredDate: z.date().optional(),
        notes: z.string().optional(),
        specialInstructions: z.string().optional(),
        items: z.array(z.object({
          floralType: z.string(),
          quantity: z.string(),
          unitType: z.enum(["JARS", "KG", "LITERS", "UNITS"]).optional(),
          unitPrice: z.string().optional(),
        })),
      }))
      .mutation(async ({ input, ctx }) => {
        const orderNumber = `SO-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;
        
        // Calculate totals
        const totalItems = input.items.length;
        let totalQuantity = 0;
        let totalValue = 0;
        
        for (const item of input.items) {
          const qty = parseFloat(item.quantity);
          totalQuantity += qty;
          if (item.unitPrice) {
            totalValue += qty * parseFloat(item.unitPrice);
          }
        }
        
        // Create order
        const order = await createSalesOrder({
          orderNumber,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          shippingAddress: input.shippingAddress,
          priority: input.priority || "NORMAL",
          requiredDate: input.requiredDate,
          notes: input.notes,
          specialInstructions: input.specialInstructions,
          totalItems,
          totalQuantity: totalQuantity.toString(),
          totalValue: totalValue.toString(),
          createdBy: ctx.user?.id,
          createdByName: ctx.user?.name,
        });
        
        // Create order items
        for (const item of input.items) {
          const qty = parseFloat(item.quantity);
          const price = item.unitPrice ? parseFloat(item.unitPrice) : 0;
          
          await createSalesOrderItem({
            orderId: order.id,
            floralType: item.floralType,
            quantity: item.quantity,
            unitType: item.unitType || "JARS",
            unitPrice: item.unitPrice,
            totalPrice: (qty * price).toString(),
          });
        }
        
        return { orderNumber, id: order.id };
      }),

    // Get all orders
    getAll: protectedProcedure
      .query(async () => {
        return await getAllSalesOrders();
      }),

    // Get order with items
    getWithItems: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getSalesOrderWithItems(input.id);
      }),

    // Get pending orders (ready for picking)
    getPending: protectedProcedure
      .query(async () => {
        return await getPendingSalesOrders();
      }),

    // Update order status
    updateStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["DRAFT", "PENDING", "CONFIRMED", "PICKING", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"]),
      }))
      .mutation(async ({ input }) => {
        await updateSalesOrder(input.id, { status: input.status });
        return { success: true };
      }),

    // Confirm order (makes it ready for picking)
    confirm: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await updateSalesOrder(input.id, { status: "CONFIRMED" });
        return { success: true };
      }),

    // Generate pick list from order
    generatePickList: protectedProcedure
      .input(z.object({
        orderId: z.number(),
        warehouseId: z.number(),
      }))
      .mutation(async ({ input, ctx }) => {
        const order = await getSalesOrderWithItems(input.orderId);
        if (!order) throw new Error("Order not found");
        if (order.status !== "CONFIRMED") throw new Error("Order must be confirmed before generating pick list");
        
        const pickListNumber = `PL-${new Date().getFullYear()}-${nanoid(6).toUpperCase()}`;
        
        // Get available inventory for each item (FIFO by expiry date)
        const allInventory = await getInventoryWithBatches();
        const allBatches = await getAllBatches();
        const pickItems: Array<{
          inventoryId: number;
          batchId: number;
          batchNumber: string;
          zoneId?: number;
          binId?: number;
          locationCode?: string;
          requestedQuantity: string;
          unitType: "JARS" | "KG" | "LITERS" | "UNITS";
        }> = [];
        
        for (const item of order.items || []) {
          // Find inventory matching floral type, sorted by expiry date (FIFO)
          const matchingInventory = allInventory
            .filter(inv => {
              const batch = allBatches.find(b => b.id === inv.batchId);
              return batch?.floralType === item.floralType && 
                     parseFloat(inv.currentStock?.toString() || "0") > 0;
            })
            .sort((a, b) => {
              const batchA = allBatches.find(batch => batch.id === a.batchId);
              const batchB = allBatches.find(batch => batch.id === b.batchId);
              const expiryA = batchA?.expiryDate ? new Date(batchA.expiryDate).getTime() : Infinity;
              const expiryB = batchB?.expiryDate ? new Date(batchB.expiryDate).getTime() : Infinity;
              return expiryA - expiryB; // Earliest expiry first
            });
          
          let remainingQty = parseFloat(item.quantity);
          
          for (const inv of matchingInventory) {
            if (remainingQty <= 0) break;
            
            const available = parseFloat(inv.currentStock?.toString() || "0");
            const toAllocate = Math.min(available, remainingQty);
            
            const batch = allBatches.find(b => b.id === inv.batchId);
            
            pickItems.push({
              inventoryId: inv.id,
              batchId: inv.batchId,
              batchNumber: batch?.batchNumber || `BATCH-${inv.batchId}`,
              requestedQuantity: toAllocate.toString(),
              unitType: (item.unitType as "JARS" | "KG" | "LITERS" | "UNITS") || "JARS",
            });
            
            remainingQty -= toAllocate;
          }
        }
        
        if (pickItems.length === 0) {
          throw new Error("No inventory available for this order");
        }
        
        // Create pick list
        await createPickList({
          pickListNumber,
          sourceType: "ORDER",
          sourceId: order.orderNumber,
          warehouseId: input.warehouseId,
          priority: order.priority || "NORMAL",
          dueDate: order.requiredDate,
          notes: order.notes,
          specialInstructions: order.specialInstructions,
          totalItems: pickItems.length,
          createdBy: ctx.user?.id,
          createdByName: ctx.user?.name,
        });
        
        // Get the created pick list
        const pickList = await getPickListByNumber(pickListNumber);
        if (!pickList) throw new Error("Failed to create pick list");
        
        // Create pick list items
        for (let i = 0; i < pickItems.length; i++) {
          const item = pickItems[i];
          await createPickListItem({
            pickListId: pickList.id,
            inventoryId: item.inventoryId,
            batchId: item.batchId,
            batchNumber: item.batchNumber,
            warehouseId: input.warehouseId,
            zoneId: item.zoneId,
            binId: item.binId,
            locationCode: item.locationCode,
            requestedQuantity: item.requestedQuantity,
            unitType: item.unitType,
            pickSequence: i + 1,
          });
        }
        
        // Update order with pick list reference
        await updateSalesOrder(input.orderId, {
          status: "PICKING",
          pickListId: pickList.id,
        });
        
        return { pickListNumber, pickListId: pickList.id };
      }),

    // Delete order
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteSalesOrder(input.id);
        return { success: true };
      }),

    // Get order stats
    getStats: protectedProcedure
      .query(async () => {
        const orders = await getAllSalesOrders();
        return {
          total: orders.length,
          draft: orders.filter(o => o.status === "DRAFT").length,
          pending: orders.filter(o => o.status === "PENDING").length,
          confirmed: orders.filter(o => o.status === "CONFIRMED").length,
          picking: orders.filter(o => o.status === "PICKING").length,
          packed: orders.filter(o => o.status === "PACKED").length,
          shipped: orders.filter(o => o.status === "SHIPPED").length,
          delivered: orders.filter(o => o.status === "DELIVERED").length,
          cancelled: orders.filter(o => o.status === "CANCELLED").length,
        };
      }),
  }),

  // Push Subscriptions Router
  pushSubscriptions: router({
    // Subscribe to push notifications
    subscribe: protectedProcedure
      .input(z.object({
        endpoint: z.string(),
        p256dh: z.string(),
        auth: z.string(),
        deviceName: z.string().optional(),
        userAgent: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (!ctx.user?.id) throw new Error("User not authenticated");
        
        // Check if subscription already exists
        const existing = await getPushSubscriptionByEndpoint(input.endpoint);
        if (existing) {
          // Update existing subscription
          await updatePushSubscription(existing.id, {
            p256dh: input.p256dh,
            auth: input.auth,
            isActive: true,
            lastUsedAt: new Date(),
          });
          return { subscribed: true, updated: true };
        }
        
        // Create new subscription
        await createPushSubscription({
          userId: ctx.user.id,
          endpoint: input.endpoint,
          p256dh: input.p256dh,
          auth: input.auth,
          deviceName: input.deviceName,
          userAgent: input.userAgent,
        });
        
        return { subscribed: true, created: true };
      }),

    // Unsubscribe from push notifications
    unsubscribe: protectedProcedure
      .input(z.object({ endpoint: z.string() }))
      .mutation(async ({ input }) => {
        const subscription = await getPushSubscriptionByEndpoint(input.endpoint);
        if (subscription) {
          await deactivatePushSubscription(subscription.id);
        }
        return { unsubscribed: true };
      }),

    // Get my subscriptions
    getMy: protectedProcedure
      .query(async ({ ctx }) => {
        if (!ctx.user?.id) return [];
        return await getPushSubscriptionsByUser(ctx.user.id);
      }),

    // Update notification preferences
    updatePreferences: protectedProcedure
      .input(z.object({
        id: z.number(),
        reorderAlerts: z.boolean().optional(),
        expirationAlerts: z.boolean().optional(),
        pickListAlerts: z.boolean().optional(),
        systemAlerts: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...prefs } = input;
        await updatePushSubscription(id, prefs);
        return { updated: true };
      }),

    // Delete subscription
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deletePushSubscription(input.id);
        return { deleted: true };
      }),
  }),

  // Batch Expiry Management
  batchExpiry: router({
    // Set expiry date for a batch
    setExpiry: protectedProcedure
      .input(z.object({
        batchId: z.number(),
        expiryDate: z.date(),
        shelfLifeDays: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        await updateBatchExpiry(input.batchId, input.expiryDate, input.shelfLifeDays);
        return { success: true };
      }),

    // Get batches with expiry info
    getWithExpiry: protectedProcedure
      .query(async () => {
        return await getBatchesWithExpiry();
      }),

    // Get expiring batches within N days
    getExpiringWithin: protectedProcedure
      .input(z.object({ days: z.number() }))
      .query(async ({ input }) => {
        return await getBatchesExpiringWithin(input.days);
      }),

    // Get expired batches
    getExpired: protectedProcedure
      .query(async () => {
        return await getExpiredBatches();
      }),

    // Auto-calculate expiry from harvest date
    autoCalculateExpiry: protectedProcedure
      .input(z.object({ batchId: z.number() }))
      .mutation(async ({ input }) => {
        const batches = await getAllBatches();
        const batch = batches.find(b => b.id === input.batchId);
        if (!batch) throw new Error("Batch not found");
        
        const harvestDate = new Date(batch.harvestDate);
        const shelfLifeDays = batch.shelfLifeDays || 730; // Default 2 years
        const expiryDate = new Date(harvestDate);
        expiryDate.setDate(expiryDate.getDate() + shelfLifeDays);
        
        await updateBatchExpiry(input.batchId, expiryDate, shelfLifeDays);
        
        return { expiryDate, shelfLifeDays };
      }),
  }),
});

export type AppRouter = typeof appRouter;
