# Product attributes and photo analysis — backend tasks

The Add product form now works in four steps and asks category-specific questions in step 3.
Until the backend exists, the website answers in the browser: the question list comes from
`website/src/vanrozgar/seller/attributes.ts`, and the "AI" only reads the main colour of the first
photo and picks a material word from the product name. Set `VITE_SELLER_API` and the website
calls the endpoints below instead.

## Endpoints

| Method | Path | Body | Returns |
|---|---|---|---|
| GET | `/seller/attributes/:category` | — | `{ category, attributes: AttrDef[] }` (the fixed questions for a category) |
| POST | `/seller/ai/attributes` | `{ category, name, photos: string[] }` | `{ category, attributes: AttrDef[], values: Record<string,string> }` |
| POST | `/seller/products` (existing) | now also `attributes: Record<string,string>` | the saved product |

`AttrDef = { key, label, type: 'text'|'number'|'select', unit?, options?, ph? }`

Example reply:

```json
{ "category": "Bags, Baskets & Natural Fibre",
  "attributes": [
    {"key":"diameter","label":"Diameter","type":"number","unit":"cm"},
    {"key":"height","label":"Height","type":"number","unit":"cm"},
    {"key":"material","label":"Material","type":"text"},
    {"key":"colour","label":"Colour","type":"text"}],
  "values": {"material":"Bamboo","colour":"Natural brown"} }
```

Stock is not an attribute: it is sent separately as `stockType` and `variants[0].stock`.

## AI service

- An image model (for example a vision LLM) that receives the uploaded photos, the category and the
  name, and returns only the attributes of that category, with a value where it can see one.
- It must never invent a value it cannot see; unknown fields come back empty. The seller reviews and
  corrects every value before sending.
- Keep the category-to-questions table on the server so the team can change it without a release.

## Database

- `products.attributes`: an object of string values (Mongo: `Mixed` or `Map<String,String>`).
- `attribute_definitions` collection (optional): `{ category, keywords[], attributes: AttrDef[] }`,
  so a basket and a bag in the same category get different questions.

## Backend tasks

1. Add `attributes` to the Product model and validators; accept it on create and update.
2. Serve the definitions per category (`GET /seller/attributes/:category`).
3. Build `POST /seller/ai/attributes`: call the vision model, map its answer to the category's keys,
   drop anything not in the list, return `{attributes, values}`. Time-limit it (about 10 s) and fall
   back to definitions with empty values on failure.
4. Rate-limit the AI endpoint per seller, and never store the photos sent only for analysis.
5. Show `attributes` to the admin on product approval and to buyers on the product page.
