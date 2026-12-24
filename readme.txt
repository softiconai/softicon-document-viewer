=== SoftIcon Document Viewer – Embed PDF, Word & Excel Files ===
Contributors: softiconai
Tags: document viewer, docx viewer, excel viewer, embed document, block
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.8.1
License: GPLv3 or later
License URI: https://www.gnu.org/licenses/gpl-3.0.html

Show PDF, Word, Excel, PowerPoint and CSV files on your pages with a block. They open in the visitor's browser, no Google or Microsoft viewer.

== Description ==

**SoftIcon Document Viewer** adds a **Document Viewer** block to the block editor. Pick a PDF, Word (DOCX), Excel (XLSX, XLS), PowerPoint (PPTX) or CSV file from the Media Library, upload one, or paste a link.

https://www.youtube.com/watch?v=d8Giuz5k7ig

* **PDF in the page** – the pages show one below the other, sharp on phones and retina screens. Only the pages near the screen are drawn, and only the parts of the file they need are downloaded, so long PDFs open fast. Links in the PDF work (a contents page jumps to its page), and visitors can select and copy the text ([video](https://www.youtube.com/watch?v=ZIe8-LA_EBc)).
* **Word as real text** – a DOCX file becomes real HTML with its headings, lists, tables, images, headers and footers, so visitors can search it and screen readers can read it. On a computer it looks like Word's pages; on a phone the text flows to the screen width so it stays readable.
* **Excel that looks like Excel** – XLSX and XLS files show with their sheet tabs, number, currency, percent and date formats, merged cells and links. Only the used cells are shown, and the header row and row numbers stay in view while visitors scroll. Choose which sheet opens first, or show only part of it, like A1:F20 ([video](https://www.youtube.com/watch?v=mIB4ggRL6XE)).
* **PowerPoint slides** (new) – a PPTX file shows its slides one below the other, with their text, bullets, shapes, pictures, tables and charts. The text is real text, so visitors can search it and screen readers can read it. Zoom and the slide number are in the toolbar ([video](https://www.youtube.com/watch?v=uDn6O7eZrvw)).
* **CSV as a table** – the first row is the header (or turn that off), and values stay exactly as written, so codes like 00123 keep their zeros.
* **Search inside the file** – visitors find words in a PDF, Word or PowerPoint file: every result is marked, and Enter jumps to the next one. Ctrl+F (Cmd+F on a Mac) in the viewer opens it too, even for a PDF, which the browser's own search cannot read ([video](https://www.youtube.com/watch?v=8ZLpnEgAgtE)).
* **Contents beside the pages** (new) – one click opens a list of the PDF's bookmarks with a small picture of every page, or of a Word file's headings. Visitors go straight to the part they need, so they read on instead of scrolling or downloading the file ([video](https://www.youtube.com/watch?v=Ujg3swx4SeY)).
* **Links to a page** (new) – add #page=12 to the page's address and the PDF or PowerPoint opens at page 12, also in a lightbox. Visitors copy that link with the link button next to the page number, to send a colleague straight to the right page. A box with a fixed height can also open at a page of your choice.
* **Print** (new) – PDF, Word, Excel and CSV files print without the page around them, and without Word, Excel or a PDF app. A spreadsheet prints as a clean table with its header row on every sheet of paper.
* **Toolbar** – contents, zoom and search for PDF, Word and PowerPoint, the page or slide number with its link for PDF and PowerPoint, print, fullscreen for every file, and the Download button. Every button works with the keyboard and screen readers; turn the ones you do not need off.
* **Lightbox** – the page shows only the file card with a View button (write your own text), and the document opens over the page when a visitor clicks it. Good for a page with many files. Esc, the close button or a click outside closes it ([video](https://www.youtube.com/watch?v=HveN2ydERG0)).
* **Your size, your colors** – the whole document grows with the page, or it scrolls inside a box of the height you set. Wide and full width are supported. Pick the background, border, toolbar and table header colors.
* **Live preview** – the block editor shows the real file, not a placeholder.
* **Shortcode for the Classic Editor and page builders** – set up a document once under Document Viewer → All Documents, then paste its shortcode, like `[softicon_document id="123"]`, in the Classic Editor, a widget, Elementor, Divi, Beaver Builder, WPBakery, Bricks or Oxygen ([video](https://www.youtube.com/watch?v=xHkl9MWn5ZU)).
* **Document Library** (new) – a second block, **Document Library**, lists your documents from All Documents and any Media Library files as a grid or a list. Visitors search by title, pick a file type (PDF, Word, Excel, PowerPoint) and sort by date or title, and a click opens the document in the viewer. No limit on the number of documents. For the Classic Editor and page builders: `[softicon_document_library]`.
* **Statistics** (new) – how often each document is opened and downloaded, on the dashboard's Statistics tab and in the All Documents list. Counted on your own site, without cookies and without anything about the visitor; your own visits while logged in are left out.
* **Dashboard** – Document Viewer in the admin menu: how to get started with the block editor, the Classic Editor or a page builder, every page that shows a document, the statistics, the videos, and help.
* **No outside viewer** – nothing is sent to Google or Microsoft, so it works on intranets, local sites and members-only sites.
* **No cookies, no tracking** – visitors get no cookies, and nothing about them is stored or sent anywhere. Only the number of opens and downloads goes to your own site.
* **Loads only where it is used** – the viewer's code loads only on pages with the block, and only the part for that kind of file, when the block comes near the screen (in a lightbox, when the visitor points at the button).

= SoftIcon Document Viewer Pro =

Everything above stays free, with no limits on documents or pages, including the Document Library and the opens and downloads. Pro is a separate plugin that adds:

* **Real protection** – printing, text copying, right-click and the download itself are blocked, not only their buttons
* **Hidden file address** – the viewer reads the file through a private link that runs out in minutes, so its address is not in the page
* **Watermark** – your text over every page, with the logged-in visitor's name or email if you like
* **Lead gate** – visitors leave their name and email before the document opens or before its download, with the list of leads and a CSV download
* **Statistics history** – opens per day as a chart, any date range, the pages read in each document, top documents and a CSV export
* **Library categories** – sort your documents into categories, list only some of them, and give visitors a category menu
* **Who can see** – show a document to everyone, to logged-in users or to chosen roles; the others see your message and a Log in link, never the file
* **Password** – a password before the document shows, saved only as a hash, with wrong guesses slowed down
* **Your own logo** – your logo in the viewer's toolbar, with a link, left or right, for the whole site or one document
* **Weekly statistics email** – opens, downloads, pages, the top 5 documents and new leads of the last 7 days in your inbox

Pro replaces the free plugin when you activate it, and every document and statistic keeps working. The block shows the Pro panels with a short note; they do nothing in the free plugin. Compare them on the dashboard's Free vs Pro tab.

Watch it: [Protect your PDFs and turn readers into leads (Pro)](https://www.youtube.com/watch?v=26lTtSrjSpQ) (1:17).

= Privacy =

The viewer on your pages stores nothing about visitors, sets no cookies and contacts no outside service. Your files are read by the visitor's browser straight from your site. If you link a file on another website, the visitor's browser loads it from there. For the statistics, the visitor's browser tells your own site when a document is opened or downloaded; only the counts per document and day are kept, never an IP address, a cookie or anything else about the visitor. To stop too many requests from one address, a one-minute counter is kept under a hash of it. In the admin, the dashboard's videos load from YouTube (youtube-nocookie.com) only when you click one, and one option remembers your answer to the review request. The statistics and the option are removed when you delete the plugin (if SoftIcon Document Viewer Pro is still installed, the statistics stay for it).

In the admin, after activation, the plugin asks once if you want to share basic data with us through Freemius (wp.freemius.com, api.freemius.com). It is optional, and nothing about you or your site is sent unless you click "Allow & Continue". See "Does the plugin collect any data?" below. Freemius [terms](https://freemius.com/terms/) and [privacy policy](https://freemius.com/privacy/).

= Third-party libraries =

* PDF.js 6.5.438 (npm package pdfjs-dist) by Mozilla – [github.com/mozilla/pdf.js](https://github.com/mozilla/pdf.js) – Apache License 2.0. Bundled as build/pdfjs.js and build/pdfjs/pdf.worker.min.js (minified upstream build); license in build/pdfjs/LICENSE.txt.
  Also from the pdfjs-dist package: the JavaScript builds of the OpenJPEG (BSD-2) and JBIG2 (BSD-3) image decoders in build/pdfjs/decoders, the Foxit (BSD-3) and Liberation (GPLv2 with font exception) standard fonts in build/pdfjs/standard_fonts, and the Adobe CMaps (BSD-3) in build/pdfjs/cmaps, each with its license file. The fonts and CMaps are binary data files; the build stores each one unchanged as a base64 string in a .json file, which the plugin decodes back to the original bytes for pdf.js.

* docx-preview 0.4.1 (npm package docx-preview) by Volodymyr Baydalka – [github.com/VolodymyrBaydalka/docxjs](https://github.com/VolodymyrBaydalka/docxjs) – Apache License 2.0. Bundled in build/docx-preview.js; license in build/docx-preview-LICENSE.txt.
* JSZip 3.10.2 (npm package jszip) by Stuart Knightley – [github.com/Stuk/jszip](https://github.com/Stuk/jszip) – MIT License or GPLv3 (used here under the MIT License). Bundled in build/jszip.js, it opens DOCX and PPTX files (zip archives); license in build/jszip-LICENSE.txt.

* SheetJS Community Edition 0.20.3 (package xlsx) by SheetJS LLC – [sheetjs.com](https://sheetjs.com/) / [git.sheetjs.com/sheetjs/sheetjs](https://git.sheetjs.com/sheetjs/sheetjs) – Apache License 2.0. Bundled in build/xlsx.js; license in build/xlsx-LICENSE.txt. Installed from the official SheetJS tarball (cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz, as SheetJS recommends), not from the older npm release.

* Freemius Checkout 1.5.1 (npm package @freemius/checkout) by Freemius – [github.com/Freemius/freemius-checkout-js](https://github.com/Freemius/freemius-checkout-js) – MIT License. Bundled in build/dashboard.js for the Get Pro checkout; license in build/freemius-checkout-LICENSE.txt.

* pptx-renderer 1.4.0 (npm package @aiden0z/pptx-renderer) by aiden0z – [github.com/aiden0z/pptx-renderer](https://github.com/aiden0z/pptx-renderer) – Apache License 2.0. Bundled in build/pptx-renderer.js; license in build/pptx-renderer-LICENSE.txt. It includes mtx-decompressor 1.4.2 by ChristopherVR ([github.com/ChristopherVR/mtx-decompressor](https://github.com/ChristopherVR/mtx-decompressor), Mozilla Public License 2.0, unmodified; license in build/mtx-decompressor-LICENSE.txt), and shape outlines derived from the ECMA-376 standard (notice in build/ecma-376-NOTICE.txt).
  Also in build/pptx-renderer.js, for the charts: Apache ECharts 6.1.0 (npm package echarts, [github.com/apache/echarts](https://github.com/apache/echarts), Apache License 2.0, license in build/echarts-LICENSE.txt), ZRender 6.1.0 (npm package zrender, [github.com/ecomfe/zrender](https://github.com/ecomfe/zrender), BSD 3-Clause, license in build/zrender-LICENSE.txt) and tslib 2.3.0 (npm package tslib, [github.com/microsoft/tslib](https://github.com/microsoft/tslib), 0BSD, license in build/tslib-LICENSE.txt).

The unminified source of this plugin is in the src folder, with package.json and webpack.config.js. Build it with `npm install` and `npm run build`; the build copies the pdf.js files from node_modules/pdfjs-dist.

== External Services ==

This plugin uses two outside services, and only in the WordPress admin. Visitors of your site never load anything from them through this plugin.

* **YouTube** (youtube-nocookie.com) shows the how-to videos on the plugin's dashboard page. A video loads only when you click it; nothing is loaded before that. When it loads, YouTube receives your IP address, your browser's details and the id of the video. Visitors of your site never load anything from YouTube through this plugin. YouTube Terms of Service: https://www.youtube.com/t/terms. Google Privacy Policy: https://policies.google.com/privacy.
* **Freemius** (wp.freemius.com, api.freemius.com) handles the optional opt-in for update emails and basic usage data. Nothing is sent unless an admin clicks "Allow & Continue" on the plugin's opt-in screen; then your name and email, the site address, title and language, an anonymous site ID, the WordPress, PHP and plugin versions, and plugin events (activated, deactivated, updated, deleted) are sent. A reason chosen in the optional form when the plugin is deactivated is sent when the plugin is deleted, with the anonymous site ID only. Freemius Terms: https://freemius.com/terms/. Freemius Privacy Policy: https://freemius.com/privacy/.
* **Freemius plans** (api.freemius.com): when you open the Pricing or Free vs Pro tab of the Document Viewer dashboard, it reads the Pro plans and prices we set in Freemius. The answer is kept for 12 hours (1 hour if Freemius could not be reached or has no Pro plan yet). Only the plugin's public ID is sent, nothing about you or your site, and this happens even if you skipped the opt-in. Same terms and privacy policy.
* **Freemius Checkout** (checkout.freemius.com) opens in a window only when you click a "Get Pro" or free trial button on the Document Viewer dashboard, so you can buy Pro. Nothing is sent before you click, and what you type in the checkout goes to Freemius, which handles the payment. Same terms and privacy policy.

== Installation ==

1. Install the plugin from Plugins → Add New, or upload the zip.
2. Activate it.
3. In the block editor, add the **Document Viewer** block and pick a file.
4. Classic Editor or a page builder: go to **Document Viewer → Add a document**, pick the file, publish, and paste its shortcode where the file goes.

== Frequently Asked Questions ==

= Does it work with the Classic Editor or page builders? =

Yes. Go to **Document Viewer → Add a document**, pick the file, choose the settings and publish. The All Documents list and the block's Shortcode panel show its shortcode, such as `[softicon_document id="123"]`. Paste it in the Classic Editor, a widget, Elementor's Shortcode widget, a Code module in Divi, an HTML module in Beaver Builder, a Text Block in WPBakery or the Shortcode element in Bricks and Oxygen. Only published documents show. In a theme file use `<?php echo do_shortcode( '[softicon_document id="123"]' ); ?>`.

Watch it: [Show documents in Elementor and the Classic Editor](https://www.youtube.com/watch?v=xHkl9MWn5ZU) (0:53).

= Can I show only part of a spreadsheet? =

Yes. Under Spreadsheet in the block's settings, write the cells in **Cells to show**, the way Excel does: A1:F20, whole columns (A:F) or whole rows (5:40). Only those cells of the sheet shown first appear, with their own row numbers, and without the other sheets' tabs. Leave it empty for the whole sheet.

Watch it: [Show only part of an Excel sheet](https://www.youtube.com/watch?v=mIB4ggRL6XE) (0:47).

= Do the links inside a PDF work? =

Yes. Web and email links open, a web link in a new tab, and a link to another page of the PDF (like a contents page) scrolls to that page. Only web, email and phone links are kept; any other kind a PDF can hold is left out. Visitors can also select the text and copy it. A scanned PDF (pictures of pages) has no text to select.

Watch it: [Make the links in your PDFs work](https://www.youtube.com/watch?v=ZIe8-LA_EBc) (0:57).

= Can visitors jump to a part of a long document? =

Yes. Turn on the Contents button under Toolbar. It opens a list beside the pages: a PDF's bookmarks and a small picture of every page, or a Word file's headings (Heading 1 to 3). One click takes the visitor there. A PDF without bookmarks still has the page pictures. On a narrow screen the list lies over the pages and closes after a click.

Watch it: [Find any page fast: contents, page links and print](https://www.youtube.com/watch?v=Ujg3swx4SeY) (1:02).

= Can I link to a page of a PDF? =

Yes. Add #page=12 to the address of the page that shows the document, like example.com/handbook/#page=12, and the PDF opens at page 12 (for a PowerPoint file, slide 12). With more than one PDF or PowerPoint file on the page, #page=12&doc=2 opens the second one. Visitors get this link from the link button next to the page number. In a box with a fixed height, or in a lightbox, Open at page under Pages makes the document start at a page you choose.

= Can visitors print a document? =

Yes, PDF, Word, Excel and CSV files. Turn on the Print button under Toolbar. Only the document is printed, not your theme or menus. A PDF prints each page on its own sheet (up to 500 pages; for a longer file, visitors can use Download); a Word file keeps its page size and margins; a spreadsheet prints the sheet on view as a table, with the header row on every sheet of paper. The button is hidden on phones. If you do not want visitors to print, leave it off; the browser's own print then prints the web page.

= Does the plugin collect any data? =

**From your visitors: nothing about them.** The viewer sets no cookies and tracks no one. For the Statistics tab, the visitor's browser tells your own site when a document is opened or downloaded, and only those counts are kept; nothing is sent to us or to any other website.

**From you, the site admin: only if you say yes.** After activation, the plugin asks once if you would like to opt in. Click "Skip" and nothing about you or your site is ever sent; the plugin works exactly the same either way.

If you click "Allow & Continue", this is shared with us through [Freemius](https://freemius.com), the service we use to manage our users:

* **Your profile:** your first name, last name and email address.
* **Your site:** the site address, title and language, and an anonymous site ID (a one-way code made on your site, so the same site is not counted twice).
* **Versions:** your WordPress, PHP and SoftIcon Document Viewer versions.
* **Plugin events:** when the plugin is activated, deactivated, updated or deleted.

We never collect your posts, pages or files, anything about your visitors, or the list of your other plugins and themes.

**Why we ask:** to email you about security fixes and important new features, to know which WordPress and PHP versions we must keep supporting, and to learn what to improve.

**Changed your mind?** Click "Opt Out" under SoftIcon Document Viewer on the Plugins page and nothing more is sent. To have your data deleted, email us at softiconai@gmail.com.

**When you deactivate the plugin**, a short form asks why. Answering is optional ("Skip & Deactivate" is always there). If you choose a reason, it is sent only when you delete the plugin. If you never opted in, only the reason and the anonymous site ID are sent, never your name or email.

The opt-in is a small built-in client (vendor/fs-lite/fs-lite.php) instead of the full Freemius SDK. It connects to wp.freemius.com and api.freemius.com and nowhere else. If your server is not allowed to reach Freemius, your browser sends the same opt-in to wp.freemius.com instead, and Freemius sends you back to the plugin's page.

= How do I show a list of my documents? =

Add the **Document Library** block. It lists the published documents of Document Viewer → All Documents, newest first, and any Media Library files you add in its settings, as a grid or a list. Visitors search by title, pick a file type and sort, and a click opens the document in the viewer, with the settings of its own block. There is no limit on the number of documents (up to 500 in one list). In the Classic Editor or a page builder use `[softicon_document_library]`; the block's Shortcode panel shows the shortcode with your settings, such as `[softicon_document_library layout="list" files="12,34"]`.

= How often is a document opened? =

Document Viewer → Dashboard → Statistics shows the opens and downloads of each document since counting began, and the All Documents list has an Opens and a Downloads column. An open counts when the viewer shows the document (on the page, or when a visitor opens the lightbox); a download counts when a visitor clicks a Download button. Your own visits while logged in as someone who can edit posts are left out. Opens per day, date ranges, the pages read and a CSV export are in SoftIcon Document Viewer Pro.

= I updated the plugin: why are there no new buttons? =

Contents, Print and the page link are on in documents you add from 1.7.0. Documents added before keep the toolbar they had, so your pages do not change on their own. To add the buttons, open the document's block and turn them on under Toolbar and Pages.

= Can visitors search inside a document? =

Yes, in PDF, Word and PowerPoint files. The magnifier in the toolbar opens a search box; every result is marked, Enter goes to the next one and Shift+Enter back. Ctrl+F (Cmd+F on a Mac) after clicking in the viewer opens it too. A scanned PDF (pictures of pages, no text) has nothing to find. Turn the button off under Toolbar → Search button.

Watch it: [Search inside PDF and Word files](https://www.youtube.com/watch?v=8ZLpnEgAgtE) (0:42).

= Can the document open in a popup? =

Yes. Turn on **Open in a lightbox** under Lightbox in the block's settings. The page then shows only the file card with a button, and the document opens over the page when a visitor clicks it. Change the button's text under **Button text**; empty, it says View.

Watch it: [Open files in a lightbox](https://www.youtube.com/watch?v=HveN2ydERG0) (0:46).

= Is there a video tutorial? =

Yes, short ones:

* [Every setting, explained](https://www.youtube.com/watch?v=kznWWJ8LBRU) (1:32), also linked from the Help panel in the block's settings.
* [Protect your PDFs and turn readers into leads (Pro)](https://www.youtube.com/watch?v=26lTtSrjSpQ) (1:17)
* [Find any page fast: contents, page links and print](https://www.youtube.com/watch?v=Ujg3swx4SeY) (1:02)
* [Make the links in your PDFs work](https://www.youtube.com/watch?v=ZIe8-LA_EBc) (0:57)
* [Show PowerPoint slides on your pages](https://www.youtube.com/watch?v=uDn6O7eZrvw) (0:51)
* [Show documents in Elementor and the Classic Editor](https://www.youtube.com/watch?v=xHkl9MWn5ZU) (0:53)
* [Show only part of an Excel sheet](https://www.youtube.com/watch?v=mIB4ggRL6XE) (0:47)
* [Open files in a lightbox](https://www.youtube.com/watch?v=HveN2ydERG0) (0:46)
* [Search inside PDF and Word files](https://www.youtube.com/watch?v=8ZLpnEgAgtE) (0:42)

The Spreadsheet, Lightbox, Toolbar and Shortcode panels in the block's settings link to their own video (the File panel too, for a PowerPoint file), and the Document Viewer dashboard plays them all.

= Which files can it show? =

PDF, Word (DOCX), Excel (XLSX and XLS), PowerPoint (PPTX) and CSV. The older Word and PowerPoint formats (DOC, PPT) are not supported; save the file as DOCX or PPTX.

= Does it send my files anywhere? =

No. The plugin does not use Google Docs Viewer, Microsoft Office Online or any other outside service. Files from your Media Library are read from your own site. A file you link from another website is loaded from that website by the visitor's browser, the same way an image from another site would be.

= A file from another website does not open =

The visitor's browser reads the file itself, so the other website has to allow that (a CORS header). Most do not. Upload the file to your Media Library instead; the block then shows a message and the Download button for such a file.

= Does a Word file look exactly like in Word? =

Text, headings, lists, tables, images, headers and footers come through well. Complex layouts (text boxes, SmartArt, charts, columns) may look different, and pages break only where the file says so. When the look matters, a PDF is the safer choice; the Download button gives visitors the original file either way.

= Does a PowerPoint file look exactly like in PowerPoint? =

Slides show one below the other with their text, bullets, shapes, pictures, tables and charts. Animations, transitions, videos and sounds do not play, and fonts the visitor does not have are replaced by similar ones. Pictures linked from other websites are left out, so nothing loads from outside your site. When the look matters, save the slides as a PDF; the Download button gives visitors the original file either way.

Watch it: [Show PowerPoint slides on your pages](https://www.youtube.com/watch?v=uDn6O7eZrvw) (0:51).

= How big can a spreadsheet be? =

Files up to 50 MB open. A sheet shows up to 20,000 rows and 1,000 columns, and more rows appear as visitors scroll; the Download button gives them the whole file. A note under the table says when a sheet is bigger than that.

= Does it work with my theme and page builder? =

It is a block, so it works wherever the block editor does: block themes, classic themes and the Site Editor. For the Classic Editor and page builders, use a document's shortcode (see above).

= A file with a password does not open =

The block cannot show a PDF, Word, Excel or PowerPoint file that needs a password. Save it without one, or leave the Download button on so visitors can open it on their device.

== Screenshots ==

1. A PDF on the page. The toolbar with zoom, the page number, fullscreen and Download stays in view while you scroll.
2. A Word file as real, searchable text, with its headings, lists, tables, images, headers and footers.
3. An Excel file with sheet tabs, Excel's number and date formats, and a header row and row numbers that stay in view.
4. On phones: PDF pages fit the screen, Word text flows to the screen width, and tables scroll sideways.
5. Fullscreen, here with the PDF zoomed in.
6. The live preview in the block editor, with the spreadsheet settings.
7. A fixed height: the document scrolls inside the block.

== Changelog ==

= 1.8.1 =
* New: a video for SoftIcon Document Viewer Pro on the dashboard's Videos list and in this readme.

= 1.8.0 =
* New: the Document Library block and `[softicon_document_library]` list your documents as a grid or list, with search, a file type menu and sorting; a click opens the document in the viewer. No limit on the number of documents.
* New: Statistics. How often each document is opened and downloaded, on the dashboard's Statistics tab and in two new columns of All Documents. Counted on your own site, without cookies.
* New: the dashboard's Pricing and Free vs Pro tabs, and a Free vs Pro link on the Plugins page.
* New: works with the new SoftIcon Document Viewer Pro. Activating one turns the other off, and every document keeps working.
* New: the block's General tab shows the Pro options (Protection, Watermark, Lead gate, Who can see, Password, Logo) as locked panels with a short note. Their "Unlock with Pro" link opens the Pricing tab. Your existing documents look and work as before.

= 1.7.1 =
* Fixed: the optional opt-in screen now opens on its own page, like other plugins.

= 1.7.0 =
* New: a Contents button opens a list beside the pages: a PDF's bookmarks and a small picture of every page, or a Word file's headings. On a narrow screen the list lies over the pages.
* New: links to a page. #page=12 in the address opens the PDF or PowerPoint file at page 12 (#page=12&doc=2 for the second one on the page), also in a lightbox. A link button next to the page number copies that link.
* New: Open at page, for a document with a fixed height or in a lightbox.
* New: a Print button for PDF, Word, Excel and CSV files. Only the document is printed; a spreadsheet prints as a table with its header row on every sheet of paper.
* Contents, Print and the page link are on in new documents. Documents made before 1.7.0 keep the toolbar they had; turn the buttons on in the block's settings.
* A link to another page of a PDF now brings that page fully below the toolbar.
* A video for the new buttons: [Find any page fast: contents, page links and print](https://www.youtube.com/watch?v=Ujg3swx4SeY) (1:02). The block's Toolbar and Pages panels link to it, and the dashboard plays it.
* New: an optional opt-in after activation for security and feature update emails, through Freemius. Nothing about you or your site is sent unless you click "Allow & Continue"; visitors are never tracked. See "Does the plugin collect any data?" in the FAQ.

= 1.6.1 =
* A video for PDF links and text selection: [Make the links in your PDFs work](https://www.youtube.com/watch?v=ZIe8-LA_EBc) (0:57). The block's File panel links to it when the file is a PDF, the dashboard plays it, and the readme links it from the feature list and the FAQ.

= 1.6.0 =
* New: links inside a PDF work. Web and email links open, and a link to another page (like a contents page) scrolls to it.
* New: visitors can select and copy the text of a PDF, and screen readers read each page's words.

= 1.5.1 =
* A video for PowerPoint files: [Show PowerPoint slides on your pages](https://www.youtube.com/watch?v=uDn6O7eZrvw) (0:51). The block's File panel links to it when the file is a PPTX, the dashboard plays it, and the readme links it from the feature list and the FAQ.

= 1.5.0 =
* New: PowerPoint (PPTX) files. The slides show one below the other with their text, shapes, pictures, tables and charts, drawn in the visitor's browser. Zoom, the slide number, search and fullscreen work as for PDF and Word, in the editor's live preview too.
* The library code for PowerPoint loads only on pages with a PowerPoint file. JSZip now has its own file (build/jszip.js), shared by the Word and PowerPoint viewers.

= 1.4.1 =
* A video for the shortcode: Elementor and the Classic Editor. The Shortcode panel, the dashboard's Getting started (Classic Editor, page builders, theme) and the readme link to it.

= 1.4.0 =
* New: Shortcode. Set up a document under Document Viewer → All Documents and paste `[softicon_document id="123"]` in the Classic Editor, a widget or any page builder. Elementor's preview shows it too.
* New: The Document Viewer dashboard in the admin menu: getting started for the block editor, the Classic Editor and page builders, every page that shows a document, the videos, and help.

= 1.3.1 =
* Short videos: the Spreadsheet, Lightbox and Toolbar panels in the block's settings link to a video of their feature (Cells to show, Lightbox, Search), and so does the readme.

= 1.3.0 =
* New: Search inside PDF and Word files. Every result is marked, Enter jumps to the next one, and Ctrl+F (Cmd+F) in the viewer opens it. Turn it off under Toolbar → Search button.

= 1.2.0 =
* New: Lightbox. The page shows only the file card with a button, and the document opens over the page when a visitor clicks it. The button's text is yours to choose.

= 1.1.0 =
* New: Cells to show, for Excel and CSV files. Show only part of a sheet, such as A1:F20, whole columns (A:F) or whole rows (5:40).

= 1.0.3 =
* The block is easier to find in the inserter: it also answers to viewer, embed, file and reader.

= 1.0.2 =
* A video tutorial: the Help panel in the block's settings and the readme link to "Every setting, explained".

= 1.0.1 =
* The plugin's full name: SoftIcon Document Viewer – Embed PDF, Word & Excel Files.

= 1.0.0 =
* First release: PDF, Word (DOCX), Excel (XLSX, XLS) and CSV viewer block with live preview, toolbar (zoom, page number, fullscreen, download), fixed or automatic height and colors.

== Upgrade Notice ==

= 1.8.1 =
Adds the Document Viewer Pro video to the dashboard. Nothing else changes.

= 1.7.0 =
Contents panel, links to a page and a Print button. Your existing blocks stay exactly as they were: turn the new buttons on in the block's settings (Toolbar and Pages).
