# The Christmas Codex

A responsive Christmas wishlist website built with plain HTML, CSS, and JavaScript. It reads responses from a Google Sheet that is connected to a Google Form. No admin panel or backend server is required.

## 1. Prepare the Google Form and response sheet

1. Create your Google Form.
2. Add questions for:
   - **Codename** (short answer)
   - **Wishlist** (paragraph)
   - **Instructions** (paragraph; optional)
3. Open the Form's **Responses** tab and click the green Sheets icon to create/link its response spreadsheet.
4. In the response spreadsheet, make sure the first row has headers the site can recognize. Recommended headers:
   - `Codename`
   - `Wishlist`
   - `Instructions`

The site also recognizes common alternatives such as `Code Name`, `Gift Wishlist`, `Gift Instructions`, `Notes`, and `Additional Instructions`. If you rename the form questions, check the first row of the response sheet.

## 2. Publish the response sheet as CSV

1. Open the linked Google Sheet.
2. Choose **File → Share → Publish to web**.
3. In the publishing dialog, select the **form responses worksheet/tab**, not the entire workbook if you have other tabs.
4. Choose **Comma-separated values (.csv)** as the format.
5. Click **Publish**, then confirm.
6. Copy the published CSV link.

Important: publishing makes the selected sheet's contents publicly readable by anyone who has the link (and potentially discoverable depending on your sharing choices). Do not put real names, addresses, phone numbers, emails, private notes, or anything sensitive in a public wishlist sheet. Use codenames and only share details the group has agreed to make public. If the wishlists should be private, this public static-site approach is not suitable; use an authenticated backend instead.

## 3. Connect the site to the sheet

1. Open `script.js`.
2. Find this line near the top:

   ```js
   const SHEET_CSV_URL = "PASTE_YOUR_PUBLISHED_GOOGLE_SHEET_CSV_URL_HERE";
   ```

3. Replace the placeholder with the published CSV URL, keeping the quotation marks.
4. Save the file.

The website fetches the sheet when it loads and checks again every 60 seconds. The **Refresh** button lets visitors request an update immediately. Google may take a short time to publish new form responses, so updates are not necessarily instant.

## 4. Publish on GitHub Pages

1. Create a new GitHub repository, for example `christmas-codex`.
2. Upload `index.html`, `style.css`, `script.js`, and this `README.md` to the repository's root folder.
3. Open the repository's **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select the `main` branch and `/ (root)` folder, then save.
6. Wait for GitHub Pages to finish deploying. Your site URL will appear in the Pages settings.

Whenever you change the website files, commit and push the changes to GitHub. New Google Form responses do not require a new GitHub deployment; the site reads the published sheet directly.

## Notes

- This project has no admin panel and no database of its own.
- The CSV link is visible in the site's JavaScript, so treat it as public.
- The website displays all non-empty codenames, wishlist answers, and instructions from the selected worksheet.
- The site refreshes automatically once per minute while it is open. Visitors can also use the refresh control.
- If the Google Sheet's headers change, update the matching column names in `script.js`.
