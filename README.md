# Kinboi storefront and admin

Independent Next.js project. Use Node 22 or 24 and npm. You can put this folder in a separate repository. It has no database connection or NestJS runtime.

1. Start the Kinboi backend on its own server. Copy .env.example to .env.local here.
2. Set API_URL to the reachable backend origin, such as https://api.example.com, without /api or a trailing slash. Set SITE_URL to the storefront origin.
3. Run npm ci and npm run dev. Open http://localhost:3000. Production uses npm run build followed by npm start. Provide both variables at build and runtime. Rebuild when either origin changes.
4. Deploy as a Node app with Next.js rewrites enabled. Static-only hosting will not serve this application. The browser calls the storefront at /api. Next forwards these calls to the independent API so login cookies remain on the storefront domain. Server rendering reads the same remote API. No cross-origin browser cookie configuration is needed.
5. Deploy the matching API first. Go to Admin → Products → Add new. Pick a category or use + New category. Enter the product name, description, price and an HTTPS photo URL. Use Single product for one stock count. For Custom options, enter names like Roast and Weight and values like Light, Dark and 250 g, 1 kg in their respective fields. Use up to eight groups and 100 combinations. Each combination shares the product price and has its own stock and optional photo. New or renamed values start at zero. Review inventory before saving. Keep existing values unchanged while orders are open. Products using shared stock can stay in that mode.
6. Try /products/p30/echo-duo-anc-bluetooth-earbuds-with-charging-case, /cart and /checkout. Add two to try coupon KINBOI10. Cart contents stay in this browser. The coupon is held in session storage. Track orders with the order ID and phone.
7. Verify all product photos, descriptions, customer policies, contact number and delivery fees before going live. Enable ENABLE_INDEXING only after setting a real HTTPS SITE_URL, then rebuild. No search position is guaranteed.

Voice entry uses browser speech recognition and may send audio to the browser provider. GPS is opt-in. The optional map requests OpenStreetMap tiles and sends the chosen coordinates to Nominatim for address lookup. For production, configure suitable tile and geocoding services in app/place.tsx and review provider policies and privacy notices. HTTPS and permission are required for location and microphone. The delivery area is estimated from text, with manual correction. Confirm the area for ambiguous addresses. No payment gateway, courier dispatch, OTP, or automated messaging service is attached.

## Delivery pin and tracking

Select a point by tapping the map, dragging the map, using the arrow keys or using GPS. Confirm with Use this place. The address remains editable. Remove location detaches the coordinates without deleting the written address. Confirming checkout stores the optional pin on the order. Customers with the order ID and phone number and authorized staff can view the pin on Google Maps. Existing orders without coordinates remain available. Deploy the matching API version first so it retains the new field.
