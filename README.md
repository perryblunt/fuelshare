# FuelShare MVP

Production-ready MVP scaffold for **FuelShare**: a safety-first, recurring commuter carpool platform optimized for the 2026 fuel crisis.

## Mermaid Diagrams

### 1) ERD

```mermaid
erDiagram
    USER {
        string id PK
        string phone
        string email
        string name
        string photo
        string role
        string vehicle_model
        int vehicle_mpg
        int vehicle_seats
        string stripeAccountId
        float rating
        boolean verified
        datetime createdAt
    }
    POOL {
        string id PK
        string driverId FK
        string route_start
        string route_end
        object startGeo
        object endGeo
        datetime departure_time
        string frequency
        int seatsAvailable
        float pricePerSeat
        float estFuelCost
        boolean active
    }
    RIDE {
        string id PK
        string poolId FK
        array riderIds
        string status
        string paymentId FK
        datetime startedAt
        datetime endedAt
    }
    PAYMENT {
        string id PK
        string rideId FK
        float amount
        string stripePaymentIntentId
        float platformFeePct
        array splits
        string status
    }
    CHAT {
        string id PK
        string poolId FK
        string senderId FK
        string message
        datetime timestamp
    }
    TRIPSHARE {
        string id PK
        string rideId FK
        string sharerId FK
        array sharees
        string tokenHash
        string tokenPreview
        boolean active
        datetime expiresAt
        datetime revokedAt
    }
    TRIPSHARE_EVENT {
        string id PK
        string tripShareId FK
        string actorId
        string action
        object metadata
        datetime createdAt
    }
```

### 2) Architecture

```mermaid
architecture-beta
    group app["Mobile App (React Native + Expo)"]
        service ui["Rider/Driver UI + TripShare Shield"]
        service maps["Google Maps SDK"]
        service firebase["Firebase Auth + FCM"]
        service securestore["SecureStore/Keychain/Keystore"]
    end
    group backend["Backend (Node.js + Express)"]
        service api["REST API"]
        service socket["Socket.io (WSS)"]
        service worker["Matching + Notification Jobs"]
    end
    group infra["Infrastructure"]
        service mongo["MongoDB Atlas (Encrypted at Rest)"]
        service stripe["Stripe Connect"]
        service twilio["Twilio SMS"]
        service email["Email Provider (SMTP/Resend)"]
    end
    app:R --> backend:api
    app:R --> backend:socket
    backend --> mongo
    backend --> stripe
    backend --> twilio
    backend --> email
    app --> maps
    app --> firebase
```

### 3) TripShare Encryption + Sharing Sequence

```mermaid
sequenceDiagram
    participant RiderApp as Rider App (RN)
    participant API as FuelShare API
    participant Socket as Socket.io Relay
    participant Recipient as Recipient Web View
    participant SMS as Twilio/Email

    RiderApp->>API: POST /tripshares (rideId, recipients)
    API->>API: Generate 256-bit token + session secret
    API->>API: Store SHA-256(token) only + expiry
    API-->>RiderApp: shareUrl with fragment key material
    API->>SMS: Send secure link via SMS/email

    loop Every 30s while active
        RiderApp->>RiderApp: Encrypt location payload (AES-256-GCM)
        RiderApp->>Socket: Emit encrypted blob + IV + tag + token
        Socket->>API: validate tokenHash + active + ride active
        API-->>Socket: authorized relay only
        Socket-->>Recipient: Forward encrypted blob (no decrypt server-side)
        Recipient->>Recipient: Decrypt client-side using fragment key material
        Recipient-->>Recipient: Render map + ETA + route
    end

    RiderApp->>API: POST /tripshares/:id/revoke OR ride ends
    API->>API: Mark inactive, revoke instantly, audit log
    API-->>Recipient: Link invalid/expired
```

---

## Monorepo Layout

- `apps/mobile`: Expo React Native app (rider + driver UX)
- `apps/web-share`: Public TripShare web viewer (decrypts location client-side)
- `services/api`: Express + MongoDB + Socket.io backend
- `docs`: API collections, wireframes/screen list, security notes
- `scripts`: seed scripts

## Security Highlights

- TLS 1.3 required at edge; WSS only for sockets.
- TripShare token: 256-bit random; only SHA-256 hash stored.
- Token key material is in URL fragment (`#`) to avoid server logs.
- Constant-time hash comparisons and rate limiting.
- Max 8 active shares per ride + daily user limits.
- Data minimization: no full contact details, no payment/chat exposure.
- Location relay supports application-level encrypted payload pass-through.
- Location retention policy: purge within 24h after ride completion/revocation.

## Quick Start

1. Copy env templates:
   - `services/api/.env.example` -> `services/api/.env`
   - `apps/mobile/.env.example` -> `apps/mobile/.env`
   - `apps/web-share/.env.example` -> `apps/web-share/.env`
2. Install dependencies per package.
3. Run API, mobile app, and web-share app.

Detailed setup is in each package README section below and `docs/api.postman.json`.

