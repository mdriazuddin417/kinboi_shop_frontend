# Kinboi storefront and admin

Independent Next.js project. Use Node 22 or 24 and npm. You can put this folder in a separate repository. It has no database connection or NestJS runtime.

1. Start the Kinboi backend on its own server. Copy .env.example to .env.local here.
2. Set API_URL to the reachable backend origin, such as https://api.example.com, without /api or a trailing slash. Set SITE_URL to the storefront origin.
3. Run npm ci and npm run dev. Open http://localhost:3000. Production uses npm run build followed by npm start. Provide both variables at build and runtime. Rebuild when either origin changes.
4. Deploy as a Node app with Next.js rewrites enabled. Static-only hosting will not serve this application. The browser calls the storefront at /api. Next forwards these calls to the independent API so login cookies remain on the storefront domain. Server rendering reads the same remote API. No cross-origin browser cookie configuration is needed.
5. Deploy the matching API first. Go to Admin → Products → Add new. Pick a category or use + New category. Enter the product name, description and price. Under Product media, upload photos and videos together or paste HTTPS links. Uploads require Cloudinary credentials on the backend. The first image becomes the cover. Use Make cover to change it. Review the previews and save to publish. Replacing or removing a saved upload deletes the file from Cloudinary when no listing, option or promotion uses it. Use Single product for one stock count. For Custom options, enter names like Roast and Weight and values like Light, Dark and 250 g, 1 kg in their respective fields. Use up to eight groups and 100 combinations. Each combination shares the product price and has its own stock and optional photo. New or renamed values start at zero. Review inventory before saving. Keep existing values unchanged while orders are open. Products using shared stock can stay in that mode.
6. Try /products/p30/echo-duo-anc-bluetooth-earbuds-with-charging-case, /cart and /checkout. Add two to try coupon KINBOI10. Cart contents stay in this browser. The coupon is held in session storage. Track orders with the order ID and phone.
7. Verify all product photos, descriptions, customer policies, contact number and delivery fees before going live. Enable ENABLE_INDEXING only after setting a real HTTPS SITE_URL, then rebuild. No search position is guaranteed.

Voice entry uses browser speech recognition and may send audio to the browser provider. GPS is opt-in. The optional map requests OpenStreetMap tiles and sends the chosen coordinates to Nominatim for address lookup. For production, configure suitable tile and geocoding services in app/place.tsx and review provider policies and privacy notices. HTTPS and permission are required for location and microphone. The delivery area is estimated from text, with manual correction. Confirm the area for ambiguous addresses. No payment gateway, courier dispatch, OTP, or automated messaging service is attached.

## Delivery pin and tracking

Select a point by tapping the map, dragging the map, using the arrow keys or using GPS. Confirm with Use this place. The address remains editable. Remove location detaches the coordinates without deleting the written address. Confirming checkout stores the optional pin on the order. Customers with the order ID and phone number and authorized staff can view the pin on Google Maps. Existing orders without coordinates remain available. Deploy the matching API version first so it retains the new field.

## Google Analytics 4

The storefront uses the existing GA4 destination `G-RX62F2B12V` through the Google tag. It counts storefront page views, catalog interactions, cart changes, checkout steps and successful support submissions. The backend publishes purchases and refunds.

| Build variable | Value |
| --- | --- |
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | Production web stream ID. Defaults to `G-RX62F2B12V`. Set an empty value to disable production GA4. |
| `NEXT_PUBLIC_GA4_PRODUCTION_HOSTS` | Comma-separated production hostnames. Defaults to `kinboi.shop,www.kinboi.shop`. |
| `NEXT_PUBLIC_GA4_DEBUG_MEASUREMENT_ID` | The Kinboi Dev stream ID `G-27NVLBSYKD`. Match the backend's `GA4_DEBUG_MEASUREMENT_ID`. Leave empty to disable local or preview collection. |

In the Vercel frontend project, save all three variables as **Config** under **Environment Variables**. Next.js includes them in the browser build. Set production values for **Production** and add the debug ID to **Preview** when testing preview deployments. Save the variables before starting a new deployment. Store GA4 Measurement Protocol API secrets as **Secret** variables in the backend project. [Vercel environment variables](https://vercel.com/docs/environment-variables)

Point preview and local checkouts at a test API and database. In GA4, turn off enhanced history-change page views for both web streams because the storefront sends its own `page_view` events. Review user-provided data collection and turn it off for this setup. Check the test property’s **Admin → DebugView** for `debug_mode` and `app_environment`. Go through product, cart and checkout once and match the purchase to the saved order ID. Cancel that test order to verify the refund. Check ordinary production visits in Realtime after deployment. [GA4 DebugView](https://support.google.com/analytics/answer/7201382)

In the GA4 property, an Administrator can add each Google account under **Admin → Property access management**. Use Viewer for testers who only inspect events and Editor for developers who manage stream or data filter settings. Grant access to the test property by default. [GA4 user access](https://support.google.com/analytics/answer/9305788)
