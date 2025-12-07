# OnlyFrnz CRM

> A modern, full-stack lead management system built for real estate professionals to capture, track, and convert leads efficiently.

---

## Overview

OnlyFrnz CRM is a comprehensive customer relationship management platform designed specifically for real estate businesses. It streamlines lead acquisition from multiple sources, provides intelligent assignment workflows, and offers real-time analytics to optimize conversion rates.

Built with modern web technologies, this system integrates seamlessly with Facebook Lead Ads, supports manual lead entry, and provides role-based access control for teams of any size.

---

## Features

**Lead Management**
- Capture leads from Facebook, Instagram, website forms, and manual entry
- Full-text search across names, emails, and phone numbers
- Status tracking: New → Contacted → Converted / Rejected
- Timeline history for every lead interaction

**Property Integration**
- Link interested properties to individual leads
- Fuzzy search across property database
- Cross-reference leads with commercial property listings

**Team Collaboration**
- Role-based access control (Admin, Verified User, Regular User)
- Lead assignment and reassignment workflows
- User verification system for access control

**Analytics Dashboard**
- Lead acquisition trends over 30 days
- Status distribution visualization
- Source attribution analytics
- Conversion rate tracking

**Authentication & Security**
- Clerk-powered authentication with SSO support
- Protected routes with middleware validation
- Webhook integration for real-time events

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) |
| Runtime | React 19 |
| Database | MongoDB with Mongoose ODM |
| Authentication | Clerk |
| Styling | Tailwind CSS 4 |
| UI Components | shadcn/ui + Radix Primitives |
| Charts | Recharts |
| Search | Fuse.js |
| Automation | Puppeteer |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Layer                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Dashboard   │  │  Lead Views  │  │  Admin Panel         │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       Next.js App Router                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Server       │  │ API Routes   │  │  Clerk Middleware    │  │
│  │ Actions      │  │ /api/*       │  │                      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Data Layer                               │
│  ┌──────────────────────┐  ┌──────────────────────────────┐    │
│  │  Leads Database      │  │  Properties Database         │    │
│  │  (MongoDB)           │  │  (MongoDB)                   │    │
│  └──────────────────────┘  └──────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
onlyfrnzcrm/
├── app/
│   ├── api/                    # API endpoints
│   │   ├── clerk/              # Clerk webhooks
│   │   ├── google/             # Google integrations
│   │   ├── leads/              # Lead CRUD operations
│   │   ├── users/              # User management
│   │   └── webhook/            # External webhooks
│   ├── admin/                  # Admin panel pages
│   ├── assignment/             # Lead assignment views
│   ├── leads/                  # Lead management pages
│   └── verify/                 # User verification flow
├── components/
│   ├── ui/                     # Reusable UI primitives
│   ├── DashboardClient.js      # Dashboard with analytics
│   ├── LeadsClient.js          # Lead listing interface
│   ├── LeadDetailClient.js     # Individual lead view
│   └── Navigation.js           # App navigation
├── lib/
│   ├── actions/                # Server actions
│   │   ├── admin.js            # Admin operations
│   │   ├── assignment.js       # Lead assignments
│   │   ├── dashboard.js        # Analytics queries
│   │   └── leads.js            # Lead CRUD logic
│   ├── models/
│   │   └── Lead.js             # Mongoose schema
│   ├── db.js                   # Database connection
│   └── db-properties.js        # Properties DB connection
└── middleware.js               # Auth & route protection
```

---

## Getting Started

### Prerequisites

- Node.js 18.x or higher
- MongoDB instance (local or Atlas)
- Clerk account for authentication

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/onlyfrnzcrm.git
cd onlyfrnzcrm

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env.local
```

### Environment Variables

Create a `.env.local` file with the following variables:

```env
# MongoDB
MONGODB_URI=mongodb+srv://...

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...
CLERK_WEBHOOK_SECRET=whsec_...

# Optional: Properties Database
PROPERTIES_MONGODB_URI=mongodb+srv://...
```

### Development

```bash
# Start development server with Turbopack
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

The application will be available at `http://localhost:3000`.

---

## API Reference

<details>
<summary><strong>Lead Endpoints</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/leads` | List all leads with pagination |
| POST | `/api/leads` | Create a new lead |
| GET | `/api/leads/[id]` | Get lead details |
| PUT | `/api/leads/[id]` | Update lead information |

</details>

<details>
<summary><strong>User Endpoints</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users |
| POST | `/api/users/verify` | Verify a user account |

</details>

<details>
<summary><strong>Webhook Endpoints</strong></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/webhook` | Facebook Lead Ads webhook |
| POST | `/api/clerk` | Clerk authentication events |

</details>

---

## Database Schema

### Lead Model

| Field | Type | Description |
|-------|------|-------------|
| `full_name` | String | Contact name |
| `email` | String | Email address |
| `phone_number` | String | Phone number |
| `status` | Enum | new, contacted, converted, rejected |
| `source` | String | facebook, instagram, manual, website, referral |
| `assigned_to` | String | Clerk user ID |
| `properties` | ObjectId[] | Linked property references |
| `timeline` | Object[] | Activity history |
| `tags` | String[] | Custom labels |
| `location` | String | Geographic location |

---

## Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

Configure environment variables in the Vercel dashboard under Project Settings → Environment Variables.

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit changes: `git commit -m 'Add new feature'`
4. Push to branch: `git push origin feature/new-feature`
5. Open a Pull Request

---

## License

This project is proprietary software. All rights reserved.

---

<div align="center">

**Built with Next.js 15 and MongoDB**

[Documentation](docs/) · [Report Issue](issues/) · [Request Feature](issues/)

</div>
