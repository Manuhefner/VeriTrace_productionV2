# VeriTrace Deployment Guide

## Database Setup Options

### Option 1: TiDB Cloud (Recommended - Free Tier Available)
- **Free Tier:** 5 GiB storage, MySQL-compatible
- **Setup:** Sign up at https://tidbcloud.com/
- **Benefits:** Auto-scaling, managed service, no credit card required

### Option 2: Alternative Free MySQL Hosting
- Aiven.io - Free MySQL plan
- db4free.net - Testing MySQL service
- Railway.app - Free tier with MySQL

## Environment Variables Required

The following environment variables need to be configured for production:

```env
# Database
DATABASE_URL=mysql://username:password@host:port/database

# Authentication (Manus OAuth)
VITE_APP_ID=your_app_id
JWT_SECRET=your_jwt_secret
OAUTH_SERVER_URL=https://oauth.manus.space
OWNER_OPEN_ID=your_owner_open_id

# Forge API (for deployment)
BUILT_IN_FORGE_API_URL=your_forge_api_url
BUILT_IN_FORGE_API_KEY=your_forge_api_key

# Frontend URL
VITE_FRONTEND_FORGE_API_URL=https://your-domain.manus.space

# Server
PORT=3000
NODE_ENV=production
```

## Deployment Steps

1. Set up database (TiDB Cloud or alternative)
2. Configure environment variables
3. Build the application: `pnpm build`
4. Run database migrations: `pnpm db:push`
5. Deploy to hosting platform
6. Start production server: `pnpm start`

## Hosting Options

### Manus Forge (Recommended for this project)
- Native integration with Manus ecosystem
- Built-in OAuth support
- Automatic HTTPS and domain

### Alternative Options
- Railway.app
- Render.com
- DigitalOcean App Platform
- Vercel (frontend) + separate backend hosting
