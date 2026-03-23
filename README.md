# The Executive Fleet Management Portal

## About This Project
The Executive Fleet Management Portal is a sophisticated, architectural-grade web application designed exclusively for premium car rental operations. Built upon a minimalist, editorial aesthetic, it provides administrators with a highly dynamic, real-time control center to manage high-end vehicle inventory, complex bookings, and financial analytics.

By integrating powerful backend synchronization with intuitive frontend designs, the portal ensures that users experience seamless, zero-latency workflows—ranging from uploading local vehicle images to processing active customer checkout reservations.

### Key Features
- **Real-time Analytics Dashboard**: Live metric widgets for instantaneous active rentals, fleet utilization tracking, and revenue calculation.
- **Dynamic Inventory Management**: Full vehicle CRUD capabilities equipped with Supabase Storage integration for direct, local high-res image uploads.
- **Automated State Synchronization**: Seamless transition logic where reservations automatically lock vehicles into "RENTED" or release them back to "AVAILABLE" status.
- **Financial Reporting**: Beautifully styled PDF-exportable transaction and fleet performance reports.
- **Persistent Preferences**: A robust settings engine managing local layout, security modals, and notification toggles.

### Tech Stack
- **Frontend Framework**: Next.js (React 18 / App Router)
- **Styling**: Tailwind CSS (Leveraging utility classes for complex animations and modern aesthetics)
- **Backend & Database**: Supabase (PostgreSQL)
- **Real-time & Storage**: Supabase Realtime Channels, Supabase Storage Buckets
- **Icons**: Material Symbols Google Fonts

---

## Project Structure

A comprehensive overview of the Next.js application architecture:

```text
/
├── app/                        # Next.js 13+ App Router base
│   ├── (console)/              # Protected Route Group for Admin Console
│   │   ├── _components/        # Reusable admin UI (Sidebar, TopBar, Modals)
│   │   ├── dashboard/          # Analytics overview and KPI metric cards
│   │   ├── inventory/          # Dynamic car listings, local image uploads, status modifiers
│   │   ├── bookings/           # Real-time reservation logs and timeline adjustments
│   │   ├── reports/            # Performance charts and native PDF print generation
│   │   └── settings/           # Operational settings, functional modals, JSON data exports
│   │   └── layout.tsx          # Shared global sidebar and header layout
│   │
│   ├── api/                    # Serverless Next.js API Routes
│   │   └── reservations/       # RESTful endpoints governing reservation creation and status syncs
│   │
│   ├── checkout/               # Public-facing customer portal for initiating vehicle rentals
│   ├── login/                  # Gateway for admin access
│   ├── globals.css             # Core styling, font declarations, and tailwind directives
│   └── page.tsx                # Main application entry point/redirect router
│
├── lib/                        # Core Utilities and Integrations
│   └── supabase/               # Database definitions
│       ├── client.ts           # Browser and server Supabase instantiation clients
│       └── types.ts            # Extensive TypeScript interfaces (DbVehicle, DbReservation)
│
├── public/                     # Static media and assets (Favicons, placeholder graphics)
├── supabase/                   # Local database configuration scripts and SQL migrations
│
├── next.config.ts              # Next.js compiler parameters
├── tailwind.config.ts          # Advanced color palettes and utility extensions
└── package.json                # Project dependencies and operational scripts
```

## Getting Started

### Prerequisites
- Node.js `18.x` or higher
- An active Supabase project with Authentication and Database features enabled.

### Initialization

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```

2. **Environment Configuration:**
   Create a `.env.local` file in the root directory and populate your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

3. **Storage Configuration:**
   Ensure you have created a public Supabase Storage bucket named `vehicles` for the inventory image uploads to process correctly.

4. **Boot the Application:**
   Run the development server natively:
   ```bash
   npm run dev
   ```
   Navigate to `http://localhost:3000` to interact with the portal.