# 🛒 Bazar-Dor (বাজার দর)

A responsive Bangladesh daily-market price web application built with **Next.js 15**, **React 19**, and **TypeScript**. Bazar-Dor presents essential commodity prices, category browsing, price movements, account features, and an administrator dashboard.

## Live Project

- **Production website:** https://bazar-dor-a7-cyan.vercel.app/
- **GitHub repository:** https://github.com/mdnayeemislam6466/Bazar-Dor-A7

## Features

### Public website
- Responsive layout for desktop, tablet, and mobile.
- Bengali-first market-price interface with Bengali and English language switching.
- Header navigation, category navigation, and scrolling price ticker.
- Hero section and product listing.
- Product cards showing price, unit, percentage change, and price direction.
- Price risers and fallers sections.
- Category-based product browsing.
- Numeric price sorting and product search/filtering where available in the product view.
- Product detail page with price summary and market comparison presentation.
- Bengali number and currency formatting.
- Loading states, empty states, toast notifications, and custom not-found page.

### Authentication and user profile
- Better Auth-based email/password authentication.
- Email verification on sign-up.
- Verification email delivery through Nodemailer and Gmail SMTP.
- Password reset email flow.
- Optional Google and GitHub OAuth providers (available when provider credentials are configured).
- Session-aware account navigation and protected account pages.
- Profile name update.
- Profile avatar upload using Neon Files / S3-compatible storage.
- Server-side image signature validation for JPEG, PNG, and WebP.
- 2 MB maximum avatar file size.
- Suspended accounts are blocked from creating sessions and signing in.

### Admin dashboard
- Server-side administrator authorization using the `admin_users` database allowlist.
- Dashboard overview statistics for products, active products, categories, market prices, and administrators.
- Product management.
- Category management.
- Market-price management associated with products.
- User listing and account management.
- User name update and account deletion with confirmation.
- Suspend and reactivate users.
- Existing user sessions are revoked when an account is suspended.
- Administrator accounts are protected from ordinary user-management actions.

> Admin access is determined on the server from the `admin_users` table. Hiding an admin link in the interface is not the security boundary.

## Technology Stack

| Area | Technology |
|---|---|
| Framework | Next.js 15 App Router |
| UI library | React 19 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 and custom CSS |
| Authentication | Better Auth |
| Database | PostgreSQL |
| Database hosting | Neon |
| Database driver | `pg` (node-postgres) |
| Email | Nodemailer with Gmail SMTP |
| File storage | Neon Files SDK with S3-compatible storage |
| AWS-compatible storage client packages | AWS SDK for JavaScript v3 |
| Icons | Lucide React |
| Notifications | React Hot Toast |
| Hosting / deployment | Vercel |
| Source control | Git and GitHub |

### Main project packages

- `next`, `react`, `react-dom`
- `typescript`
- `tailwindcss`, `@tailwindcss/postcss`
- `better-auth`, `@better-auth/cli`
- `pg`, `@types/pg`
- `nodemailer`, `@types/nodemailer`
- `files-sdk`
- `@aws-sdk/client-s3`
- `@aws-sdk/s3-presigned-post`
- `@aws-sdk/s3-request-presigner`
- `lucide-react`
- `react-hot-toast`

The versions in `package.json` are the source of truth for exact package versions.

## APIs and Integrations

### Internal application API routes

| Route | Purpose |
|---|---|
| `/api/auth/[...all]` | Better Auth handler for authentication endpoints |
| `/api/profile/avatar` | Authenticated profile-avatar upload |
| `/api/admin/access` | Verify administrator access |
| `/api/admin/overview` | Admin dashboard statistics |
| `/api/admin/products` | List and create products |
| `/api/admin/products/[id]` | Manage an individual product |
| `/api/admin/products/[id]/markets` | Manage market-price entries for a product |
| `/api/admin/categories` | List and create categories |
| `/api/admin/categories/[slug]` | Manage an individual category |
| `/api/admin/users` | List users |
| `/api/admin/users/[id]` | Update or delete a user |
| `/api/admin/users/[id]/suspend` | Suspend a user and revoke sessions |
| `/api/admin/users/[id]/activate` | Reactivate a suspended user |
| `/api/admin/users/[id]/reset-password` | Admin-assisted password reset workflow |

Admin endpoints require server-side authorization. The exact supported HTTP methods and request fields are defined in each route handler.

### External services
- **Neon PostgreSQL:** application data, authentication data, administrator access, products, categories, and market-price records.
- **Neon Files / S3-compatible object storage:** profile avatar files.
- **Gmail SMTP via Nodemailer:** account verification and password-reset email delivery.
- **Google OAuth:** optional social sign-in when configured.
- **GitHub OAuth:** optional social sign-in when configured.
- **Vercel:** production hosting and deployment.

### Product price data
The product data layer is implemented in `lib/products.ts`. It normalizes several common API response shapes and tries these endpoints in order:

1. Primary: `https://api.api-store.workers.dev/api/bazardor/products`
2. Alternate: `https://api.abcz.workers.dev/api/bazardor/products`

Set `NEXT_PUBLIC_API_BASE_URL` to override the primary API base URL. The application derives the alternate host from that base URL. Requests use Next.js revalidation (`revalidate: 300`). If both remote endpoints fail or return unusable data, the application uses a local fallback dataset of 22 sample products.

**Data accuracy note:** fallback/sample values are not official real-time market prices. Always verify prices with the relevant market or an authoritative source before making purchasing decisions. The presence of a market-comparison interface does not by itself mean every displayed value is a live government feed.

## Environment Variables

Configure environment variables in `.env.local` for local development and in the Vercel project settings for deployment.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Secret used by Better Auth |
| `BETTER_AUTH_URL` | Canonical application URL |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Additional trusted origins, if needed |
| `NEXT_PUBLIC_APP_URL` | Public application URL fallback |
| `SMTP_USER` | Gmail SMTP account used to send mail |
| `SMTP_PASS` | Gmail app password / SMTP credential |
| `GOOGLE_CLIENT_ID` | Optional Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Optional Google OAuth client secret |
| `GITHUB_CLIENT_ID` | Optional GitHub OAuth client ID |
| `GITHUB_CLIENT_SECRET` | Optional GitHub OAuth client secret |
| `AWS_ENDPOINT_URL_S3` | S3-compatible storage endpoint |
| `AWS_ACCESS_KEY_ID` | S3-compatible storage access key |
| `AWS_SECRET_ACCESS_KEY` | S3-compatible storage secret key |
| `AWS_REGION` | S3-compatible storage region |
| `NEXT_PUBLIC_API_BASE_URL` | Optional override for the remote product API base URL |

Never commit `.env.local`, database credentials, OAuth secrets, SMTP credentials, or storage keys to Git.

## Getting Started

### Requirements
- Node.js (use a version supported by the installed Next.js release)
- npm
- A PostgreSQL database for authentication and application data
- Required environment variables for the services you intend to use

### Installation

```bash
git clone https://github.com/mdnayeemislam6466/Bazar-Dor-A7.git
cd Bazar-Dor-A7
npm install
```

Create `.env.local` in the project root and configure the required environment variables.

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000.

### Available scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

The scripts are defined in `package.json`. Note that the lint script currently invokes `next lint`; confirm compatibility with the installed Next.js version if using it in a newer toolchain.

## Deployment

The production application is hosted on Vercel.

1. Push the repository to GitHub.
2. Import the repository into Vercel.
3. Configure the production environment variables in Vercel.
4. Ensure the Neon PostgreSQL database and required tables/schema are ready.
5. Configure OAuth callback URLs in the relevant Google/GitHub developer consoles if those providers are enabled.
6. Deploy and test sign-up, sign-in, email verification, password reset, profile avatar upload, admin authorization, and dynamic routes.

Use the production origin when configuring Better Auth and OAuth provider callbacks. Do not use local SQLite or ephemeral local storage for production authentication or uploaded files.

## Project Structure

```text
app/
  api/
    auth/                 # Better Auth route handler
    profile/avatar/       # Profile image upload
    admin/                # Admin API endpoints
  admin/                  # Admin pages
  category/               # Category browsing
  dashboard/              # Dashboard page
  product/                # Product detail pages
  profile/                # User profile
  signin/                 # Sign-in page
  signup/                 # Sign-up page
components/
  admin/                  # Admin UI components
  AuthForm.tsx
  Header.tsx
  Footer.tsx
  LanguageProvider.tsx
  ProductCard.tsx
  ProductsView.tsx
lib/
  admin.ts                # Server-side admin authorization
  auth.ts                 # Better Auth + PostgreSQL + email
  auth-client.ts
  i18n.ts                 # Translation dictionaries/helpers
  products.ts             # Product types, API normalization, fallback data
```

## Security and operational notes

- Keep all secrets in environment variables.
- Admin authorization is checked on the server against the `admin_users` table.
- Avatar uploads require an authenticated session and validate the actual image signature, not only the filename.
- Suspended accounts have their existing sessions revoked and cannot create new sessions.
- Configure SMTP and OAuth credentials only in trusted deployment settings.
- Back up the production PostgreSQL database and object storage according to your operational requirements.

## License

No license file is currently declared in this repository. All rights reserved unless a license is added by the project owner.
