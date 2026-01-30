# VeriTrace Project TODO

## Phase 1: Database Schema & Setup
- [x] Configure Supabase database schema with Users, Batches, SupplyChainEvents, LabReports tables
- [x] Set up database relationships and indexes
- [x] Add database helper functions for batch and supply chain operations

## Phase 2: Design System
- [x] Configure gold/amber (#F59E0B) and deep forest green color palette in Tailwind
- [x] Set up glassmorphism card effects and utilities
- [x] Configure smooth page transitions and animations
- [x] Add custom fonts and typography system

## Phase 3: Public Landing Page
- [x] Build hero section with "VeriTrace: The Standard for Honey Authenticity"
- [x] Add value propositions: Blockchain-verified, From Hive to Home, Lab-Tested Purity
- [x] Create prominent "Verify your Jar" input field
- [x] Add footer and navigation elements

## Phase 4: Admin Dashboard
- [x] Create dashboard layout with sidebar navigation
- [x] Build Overview page with key metrics
- [x] Implement "Create Batch" wizard with harvest date, beekeeper ID, floral type, location inputs
- [x] Add Batches list view with search and filtering
- [x] Create QR Generator section

## Phase 5: Supply Chain & Lab Results
- [ ] Integrate Leaflet/Mapbox for supply chain visualization
- [ ] Build interactive map showing Hive → Processing → Distribution path
- [ ] Create lab results upload interface with PDF support
- [ ] Implement verification status display (VERIFIED/FLAGGED)
- [ ] Add pollen count analysis display

## Phase 6: Consumer Verification View
- [x] Build mobile-optimized QR scan landing page
- [x] Create animated timeline showing jar's journey
- [x] Add Certificate of Authenticity badge component
- [x] Build beekeeper profile section with photo and story
- [x] Add batch details and verification status display

## Phase 7: QR Code & Data Visualization
- [x] Implement QR code generation for batches
- [x] Add data visualization charts for purity metrics
- [x] Create dashboard analytics with Recharts
- [x] Add batch statistics and trends

## Phase 8: Authentication & Permissions
- [x] Set up Supabase authentication integration
- [x] Implement role-based access control (producer, admin)
- [x] Add login/logout flows
- [x] Protect admin routes and API endpoints
- [x] Add user profile management

## Phase 9: Final Polish & Deployment
- [x] Test all user flows end-to-end
- [x] Optimize mobile responsiveness
- [x] Add loading states and error handling
- [x] Write comprehensive tests
- [x] Create production checkpoint
- [ ] Prepare deployment documentation

## Phase 10: Interactive Supply Chain Map
- [x] Install Leaflet and required mapping dependencies
- [x] Create SupplyChainMap component with Leaflet integration
- [x] Add GPS waypoint markers for each supply chain event
- [x] Implement clickable markers with event details popup
- [x] Add polyline connections showing journey path
- [x] Integrate map into Dashboard Supply Chain page
- [x] Add map to consumer verification view

## Phase 11: PDF Lab Report Upload with S3
- [x] Create file upload component with drag-and-drop support
- [x] Implement S3 storage integration for PDF uploads
- [x] Add file size validation and MIME type checking
- [x] Create lab report file management UI
- [x] Add PDF viewer/download functionality
- [x] Update lab report creation flow with file upload
- [x] Display uploaded reports in batch details

## Phase 12: Public Batch Explorer & Analytics
- [x] Create public batch explorer page with search functionality
- [x] Add filters for region, floral type, and producer
- [x] Implement batch search with pagination
- [x] Build producer analytics dashboard
- [x] Add verification rate charts and metrics
- [x] Create batch trends visualization over time
- [x] Add regional distribution statistics
- [x] Implement batch timeline analytics

## Phase 13: Google Maps Geocoding Integration
- [x] Review existing Google Maps proxy setup in template
- [x] Create server-side geocoding helper function using Maps API
- [x] Update batch creation to geocode location addresses
- [x] Update supply chain event creation to geocode addresses
- [x] Add address validation and geocoding error handling
- [x] Update frontend forms to show geocoded coordinates preview
- [x] Test geocoding with various address formats
- [x] Write unit tests for geocoding functionality

## Phase 14: Multi-Brand Batch Management & Cross-Border Documentation
- [x] Design database schema for brands, subsidiaries, and parent companies
- [x] Create brands table with acquisition history tracking
- [x] Add brand association to batches for multi-brand management
- [x] Create cross-border documentation table (customs, phytosanitary, origin certificates)
- [x] Build compliance document types (EU import/export, CITES, organic certifications)
- [x] Create API endpoints for brand CRUD operations
- [x] Create API endpoints for cross-border document management
- [x] Build brand management UI in dashboard
- [x] Create cross-border documentation upload and tracking interface
- [x] Add brand filtering to batch explorer
- [x] Implement acquisition timeline visualization
- [x] Add compliance status indicators for cross-border shipments
- [x] Write comprehensive tests for new features

## Phase 15: Brand Logo Upload with S3 Storage
- [x] Update brands database schema to include logoUrl field
- [x] Create brand logo upload API endpoint with S3 integration
- [x] Build logo upload component with image preview
- [x] Add logo display in brand management UI
- [x] Display brand logos on consumer verification pages
- [x] Add image validation (size, format, dimensions)
- [x] Write tests for logo upload functionality

## Phase 16: Acquisition Timeline Visualization
- [x] Create AcquisitionTimeline component with interactive design
- [x] Add timeline data aggregation from brands table
- [x] Implement clickable timeline nodes with brand details
- [x] Add visual connections showing parent-subsidiary relationships
- [x] Integrate timeline into brand management page
- [x] Add animation and hover effects for better UX
- [x] Write tests for timeline component

## Phase 17: Document Expiry Alerts & Notifications
- [x] Add expiryDate field to cross-border documents if not present
- [x] Create document expiry check procedure
- [x] Implement notification system using template's notifyOwner
- [x] Build expiry alerts dashboard widget
- [x] Add visual indicators for documents approaching expiry
- [x] Create scheduled check for expiring documents
- [x] Write tests for expiry alert system

## Phase 18: Email Notifications for Expiring Documents
- [x] Create notification helper using template's notifyOwner system
- [x] Build document expiry checker function
- [x] Implement notification triggers at 30, 14, and 7 days before expiry
- [x] Add notification preferences to user settings
- [x] Create notification log to track sent alerts
- [x] Write tests for notification system

## Phase 19: Bulk CSV Document Upload
- [x] Create CSV parser for cross-border document data
- [x] Build bulk upload API endpoint with validation
- [x] Create CSV template download functionality
- [x] Build bulk upload UI with progress indicator
- [x] Add error handling and validation feedback
- [x] Support partial success with detailed error report
- [x] Write tests for CSV import functionality

## Phase 20: Producer Comparison Dashboard
- [x] Create comparison data aggregation queries
- [x] Build side-by-side producer comparison view
- [x] Add verification rate metrics per producer/brand
- [x] Implement batch volume comparison charts
- [x] Create compliance score calculation
- [x] Add time-period filtering for comparisons
- [x] Build exportable comparison reports
- [x] Write tests for comparison functionality

## Phase 21: Scheduled Notification Jobs
- [x] Create scheduled job service for automated notifications
- [x] Implement daily expiry check job (runs every morning)
- [x] Implement weekly summary job (runs every Monday)
- [x] Add job status tracking and logging
- [x] Create admin UI to view job history and status
- [x] Write tests for scheduled job functionality

## Phase 22: PDF Export Functionality
- [x] Set up PDF generation library (jsPDF or similar)
- [x] Create batch certificate PDF template
- [x] Create comparison report PDF template
- [x] Create compliance summary PDF template
- [x] Add PDF export buttons to relevant pages
- [x] Implement server-side PDF generation endpoint
- [x] Write tests for PDF generation

## Phase 23: Beekeeper Onboarding Wizard
- [x] Create beekeepers database table with apiary info
- [x] Build multi-step onboarding wizard component
- [x] Add apiary registration form (location, hive count, certifications)
- [x] Implement certification upload with S3 storage
- [x] Add brand/producer linking functionality
- [x] Create beekeeper profile page
- [x] Write tests for onboarding flow

## Phase 24: Real Cron Job Scheduling
- [x] Install node-cron dependency
- [x] Create cron job manager service
- [x] Implement daily expiry check cron (8 AM)
- [x] Implement weekly summary cron (Monday 9 AM)
- [x] Add cron job status monitoring
- [x] Update admin UI to show live cron status
- [x] Write tests for cron integration

## Phase 25: Beekeeper Profile Gallery
- [x] Create public gallery page component
- [x] Build beekeeper profile cards with photos and stories
- [x] Add apiary information display
- [x] Implement search and filter functionality
- [x] Add pagination for gallery
- [x] Create individual beekeeper detail page
- [x] Write tests for gallery functionality

## Phase 26: Bulk QR Code Printing
- [x] Create bulk QR code generation endpoint
- [x] Build printable QR sheet layout (A4/Letter)
- [x] Add batch selection interface
- [x] Implement print-optimized CSS styles
- [x] Add QR code customization options (size, labels)
- [x] Create print preview functionality
- [x] Write tests for bulk QR generation

## Phase 27: Real-Time Inventory Tracking System
- [x] Create inventory database table with stock levels and thresholds
- [x] Create inventory movements table for tracking stock changes
- [x] Add inventory CRUD API endpoints
- [x] Create inventory movement recording endpoints
- [x] Build inventory dashboard page with stock overview
- [x] Add stock level indicators and progress bars
- [x] Create inventory movement history view
- [x] Implement low stock alerts and notifications
- [x] Add batch-level inventory management in dashboard
- [x] Create inventory reports and analytics
- [x] Write tests for inventory functionality

## Phase 28: Predictive Analytics & Stock Forecasting
- [x] Create stock forecasting algorithm based on historical movement data
- [x] Calculate average daily consumption rates per batch
- [x] Implement stock depletion date prediction
- [x] Add trend analysis for seasonal patterns
- [x] Create reorder point recommendations
- [x] Build forecasting dashboard with charts
- [x] Add confidence intervals for predictions
- [x] Implement alert thresholds based on forecasts
- [x] Create forecast accuracy tracking
- [x] Write tests for forecasting functionality

## Phase 29: Warehouse Location Management System
- [x] Create warehouses database table with facility details
- [x] Create storage zones/sections within warehouses
- [x] Create bin locations for precise inventory placement
- [x] Add warehouse capacity tracking
- [x] Implement inter-warehouse transfer system
- [x] Create transfer request workflow (request → approve → execute)
- [x] Build warehouse management UI with facility overview
- [x] Add location hierarchy visualization
- [x] Implement location-based inventory search
- [x] Create warehouse utilization reports
- [x] Add multi-facility inventory dashboard
- [x] Write tests for warehouse management

## Phase 30: Barcode Scanning Integration
- [x] Create barcode generation for batches (Code128, QR)
- [x] Implement camera-based barcode scanner using browser API
- [x] Build scan-to-action interface for quick operations
- [x] Add batch lookup by barcode scan
- [x] Implement quick stock adjustment via scan
- [x] Create scan history log
- [x] Add audio/haptic feedback for successful scans
- [x] Build mobile-optimized scanning interface
- [x] Implement batch scanning for bulk operations
- [x] Add barcode printing functionality
- [x] Write tests for barcode functionality

## Phase 31: Automated Reorder Alerts
- [x] Create reorder_alerts database table with thresholds and notification settings
- [x] Build reorder alert configuration UI per batch/inventory item
- [x] Implement automatic alert triggering when stock reaches reorder point
- [x] Create email notification integration for reorder alerts
- [x] Add in-app notification center for alerts
- [x] Build alert dashboard showing all active/pending reorder alerts
- [x] Implement alert acknowledgment and snooze functionality
- [x] Add bulk alert configuration for multiple items
- [x] Create alert history and audit log
- [x] Write tests for reorder alert functionality

## Phase 32: Mobile-Responsive Warehouse Picking
- [x] Create pick_lists database table for order picking
- [x] Build mobile-optimized picking interface with large touch targets
- [x] Implement pick list generation from orders/transfers
- [x] Add barcode scanning integration for picking verification
- [x] Create pick path optimization (zone-based routing)
- [x] Build real-time pick progress tracking
- [x] Add pick confirmation with quantity validation
- [x] Implement partial pick handling and backorder creation
- [x] Create picker performance metrics dashboard
- [x] Add voice-guided picking support (text-to-speech)
- [ ] Build offline-capable picking mode with sync
- [x] Write tests for picking functionality

## Phase 33: Batch Expiration Tracking
- [x] Add expiryDate field to batches table
- [x] Create expiration alerts table for tracking warnings
- [x] Build expiration monitoring dashboard with countdown timers
- [x] Implement color-coded expiration status (green/yellow/orange/red)
- [x] Add automatic expiration alerts at configurable thresholds (30/14/7/3 days)
- [x] Create expired batch handling workflow (quarantine/dispose)
- [x] Add expiration date to batch cards and detail views
- [x] Implement batch expiration report generation
- [x] Add expiration filter to inventory views
- [x] Write tests for expiration tracking

## Phase 34: Pick List Auto-Generation
- [x] Create sales_orders table for order management
- [x] Build order-to-pick-list conversion logic
- [x] Implement transfer request to pick list generation
- [x] Add automatic pick list creation on order confirmation
- [x] Create batch selection algorithm (FIFO by expiry date)
- [x] Build order management UI with pick list generation
- [x] Add pick list templates for common order types
- [x] Implement bulk order processing
- [x] Create order fulfillment tracking
- [x] Write tests for auto-generation

## Phase 35: Browser Push Notifications
- [x] Set up service worker for push notifications
- [x] Implement push subscription management
- [x] Create notification preferences UI
- [x] Add push notification for reorder alerts
- [x] Add push notification for expiration warnings
- [x] Add push notification for pick list assignments
- [x] Implement notification click handling (deep links)
- [x] Add notification badge/count indicator
- [x] Create notification history view
- [x] Write tests for push notifications
