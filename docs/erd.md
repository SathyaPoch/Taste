# Taste MVP ERD

```mermaid
erDiagram
    USER ||--o{ LISTING : publishes
    USER ||--o{ BUY_REQUEST : places
    LISTING ||--o{ BUY_REQUEST : receives

    USER {
        uuid id PK
        string name
        string phone UK
        enum role
        datetime createdAt
    }

    LISTING {
        uuid id PK
        uuid farmerId FK
        string cropName
        decimal quantity
        string unit
        decimal pricePerUnit
        string location
        date availableAt
        enum status
        datetime createdAt
        datetime updatedAt
    }

    BUY_REQUEST {
        uuid id PK
        uuid listingId FK
        uuid buyerId FK
        decimal quantity
        decimal offeredPricePerUnit
        date deliveryDate
        enum status
        datetime createdAt
        datetime updatedAt
    }
```

## Relationship notes

- A user with the `FARMER` role can publish zero or more listings; each listing has one farmer owner (`Listing.farmerId`).
- A user with the `BUYER` role can place zero or more buy requests; each buy request has one buyer (`BuyRequest.buyerId`).
- A listing can receive zero or more buy requests; each buy request refers to one listing (`BuyRequest.listingId`).
- Enforce role checks in the API when creating these records. Foreign keys enforce that referenced users and listings exist.
