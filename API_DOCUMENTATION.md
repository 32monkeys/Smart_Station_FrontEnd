# Smart Station REST API Documentation

**Base URL:** `http://localhost:5143`

---

## Endpoints

### 1. GET All Journeys
```
GET /api/journeys
```
**Description:** Retrieve all journeys

**Response:** `200 OK`
```json
[
  {
    "id": 1,
    "startLocation": "Central Station",
    "destination": "Airport",
    "Date": "2026-11-30T00:00:00+01:00"
  }
]
```

---

### 2. GET Journey by ID
```
GET /api/journeys/{id}
```
**Description:** Retrieve a specific journey by ID

**Parameters:**
- `id` (integer, required): Journey ID

**Response:** `200 OK`
```json
{
  "id": 1,
  "startLocation": "Central Station",
  "destination": "Airport",
  "Date": "2026-11-30T00:00:00+01:00"
}
```

**Error Response:** `404 Not Found` - Journey not found

---

### 3. POST Create Journey
```
POST /api/journeys
Content-Type: application/json
```
**Description:** Create a new journey

**Request Body:**
```json
{
  "startLocation": "Central Station",
  "destination": "Airport",
  "Date": "2026-11-30T00:00:00+01:00"
}
```

**Response:** `201 Created`
```json
{
  "id": 1,
  "startLocation": "Central Station",
  "destination": "Airport",
  "Date": "2026-11-30T00:00:00+01:00"
}
```

**Error Response:** `400 Bad Request` - Invalid input

---

### 4. PUT Update Journey
```
PUT /api/journeys/{id}
Content-Type: application/json
```
**Description:** Update an existing journey.

---

### 5. DELETE Journey
```
DELETE /api/journeys/{id}
```
**Description:** Delete an existing journey.

---

## Journey Model

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | integer | - | Auto-generated ID |
| startLocation | string | Yes | Starting location |
| destination | string | Yes | Destination location |
| Date | DateTimeOffset | Yes | Exact calendar date with UTC offset |

---

## Example Requests (cURL)

### Get all journeys
```bash
curl -X GET "http://localhost:5143/api/journeys"
```

### Get journey by ID
```bash
curl -X GET "http://localhost:5143/api/journeys/1"
```

### Create a new journey
```bash
curl -X POST "http://localhost:5143/api/journeys" \
  -H "Content-Type: application/json" \
  -d '{
    "startLocation": "Central Station",
    "destination": "Airport",
    "Date": "2026-11-30T00:00:00+01:00"
  }'
```

---

## Example Requests (.http format)

```http
### Get all journeys
GET http://localhost:5143/api/journeys

### Get journey by ID
GET http://localhost:5143/api/journeys/1

### Create a new journey
POST http://localhost:5143/api/journeys
Content-Type: application/json

{
  "startLocation": "Central Station",
  "destination": "Airport",
  "Date": "2026-11-30T00:00:00+01:00"
}
```
