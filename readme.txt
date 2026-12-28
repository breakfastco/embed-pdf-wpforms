=== Embed PDF for WPForms ===

Contributors: salzano
Tags: wpforms, wp forms, pdf, inkless
Requires at least: 5.0
Tested up to: 7.1.4
Requires PHP: 7.0
Stable tag: 1.2.2
License: GPLv3
License URI: https://www.gnu.org/licenses/gpl-3.0.html
 
An add-on for WPForms. Provides a PDF Viewer field.


== Description ==
 
Embed PDF for WPForms provides a PDF Viewer field type. Include PDF files in forms without requiring users to download the PDF. Supports multi-page documents for PDF flipbooks in WPForms. Provides zoom controls.

= Features =

* Drag a PDF Viewer field onto any WPForm
* Choose PDF from Media Library or provide local URL
* Set default zoom level
* Supports multi-page PDFs
* Show one page at a time or all pages stacked vertically
* Previews PDFs in the block editor
* Supports Dynamic Population

= Demo =

[https://breakfastco.xyz/embed-pdf-wpforms/](https://breakfastco.xyz/embed-pdf-wpforms/)

Have an idea for a new feature? Please create an Issue on Github or Support Topic on wordpress.org.


== Installation ==
 
1. Search for Embed PDF for WPForms in the Add New tab of the dashboard plugins page and press the Install Now button
1. Activate the plugin through the 'Plugins' menu in WordPress
1. Open the form editor through the 'WPForms' menu in WordPress
1. Add a 'PDF Viewer' field from the Standard Fields tab in the form editor.

= pdfjs-dist package =

This plugin includes https://www.npmjs.com/package/pdfjs-dist (Mozilla PDF.js). No unusual or additional action is required to download or install this plugin. To rebuild the vendored scripts from the plugin directory:

npm install
npm run build

== Frequently Asked Questions ==
 
= How can I suggest a new feature for this plugin? =
 
Please create an [Issue on Github](https://github.com/breakfastco/embed-pdf-wpforms/issues) or Support Topic on wordpress.org.


== Screenshots ==

1. Screenshot of a PDF embedded in a WPForm. 
1. Screenshot of a PDF Viewer field type in the WPForms form builder.
1. Screenshot of the form builder sidebar showing the PDF Viewer field settings.


== Changelog ==

= 1.2.2 =
* [Fixed] Loads translations for text in JavaScript files, including PDF error messages and form editor buttons.
* [Fixed] Stops looking for translations in a folder that does not exist.
* [Fixed] Corrects links to the plugin's page in the readme and in the error message shown when a PDF fails to load.
* [Changed] Updates the translation files.
* [Changed] Raises the minimum WordPress version to 5.0.

= 1.2.1 =
* [Fixed] Fixes blurry PDFs on phones and other high resolution screens.
* [Fixed] Fixes pages left at the wrong size after pressing the zoom buttons quickly.

= 1.2.0 =
* [Added] Adds a "Show all pages" setting to the PDF Viewer field. Stacks all pages vertically and replaces the previous and next buttons with a page count. Off by default.
* [Fixed] Loads PDFs in the block editor when a WPForms block contains a PDF Viewer field.
* [Fixed] Fixes viewers on pages containing two or more forms when the PDF Viewer fields have the same field ID.
* [Fixed] Shows an error message in the form when a PDF fails to load.
* [Fixed] Fixes a fatal error when the Initial Scale setting is empty.
* [Fixed] Renames the JavaScript event sent when zooming out from epdf_scale_value to epdf_wf_scale_value to match zooming in.
* [Fixed] Fixes viewers not loading when pdf.js finishes loading before the viewer script.
* [Fixed] Stops this plugin from trying to load viewers that belong to Embed PDF for Gravity Forms when both are active.
* [Changed] Updates the translation files.
* [Changed] Corrects the minimum PHP version to 7.0.
* [Changed] Bumps tested up to version to 7.1.4.

= 1.1.7 =
* [Fixed] Updates pdf.js to 6.2.108.
* [Fixed] Stops using the wpforms-page-button CSS class on viewer controls so WPForms pagebreak scripts do not treat them as form page navigation.
* [Changed] Bumps tested up to version to 7.0.2.

= 1.1.6 =
* [Fixed] Bug fixes for uploading PDFs in the form builder.

= 1.1.5 =
* [Fixed] Bug fix to suppress the notice "Function _load_textdomain_just_in_time was called incorrectly."

= 1.1.4 =
* [Added] Includes all translation files in a folder /languages.
* [Changed] Bumps tested up to version to 6.7.1.

= 1.1.3 =
* [Fixed] Adds compatibility with language packs for translation. For real this time.

= 1.1.2 =
* [Fixed] Adds compatibility with language packs for translation.
* [Changed] Changes the detail sent in JavaScript event epdf_gf_render_page from an integer to an object.
* [Changed] Changes tested up to version to 6.4.2.

= 1.1.1 =
* [Added] Adds comments explaining what pdfjs-dist is and where the unminimized files are available.
* [Changed] Changes tested up to version to 6.4.1.

= 1.1.0 =
* [Added] Adds a Download PDF into Media Library button to the CORS error messages for users that have the upload_files capability.
* [Fixed] Fixes the Choose PDF button not working for users without access to the Media Library by telling users why it does not work. The upload_files capability is required to use the Media Library dashboard features like the modal this button opens.
* [Fixed] Avoid errors when two copies of this plugin are activated at the same time.
* [Fixed] Adds a "file not found" error to the form editor so users know that PDF files are missing without previewing the form.
* [Fixed] Changes CSS so the previous, next, zoom in, and zoom out buttons look better on smaller screens.
* [Changed] Changes the tested up to version to 6.3.2.

= 1.0.1 =
* [Fixed] Moves inline JavaScript required for each PDF Viewer field to the wpforms_frontend_js hook.
* [Fixed] Stops writing errors to the browser developer console unless SCRIPT_DEBUG is enabled.

= 1.0.0 =
* [Added] First version.


== Upgrade Notice ==

= 1.2.2 =
Translates PDF error messages and form editor buttons. Requires WordPress 5.0 or newer.

= 1.2.1 =
Fixes blurry PDFs on phones and other high resolution screens.

= 1.2.0 =
Adds a setting to show all pages of a PDF stacked vertically. Fixes viewers in the block editor and on pages with more than one form. Bumps tested up to version to 7.1.4.

= 1.1.7 =
Upgrades pdf.js to address 6.2.108. Bumps tested up to version to 7.0.2.

= 1.1.6 =
Bug fixes for uploading PDFs in the form builder.

= 1.1.5 =
Bug fix to suppress the notice "Function _load_textdomain_just_in_time was called incorrectly."

= 1.1.4 =
Includes all translation files in a folder /languages. Bumps tested up to version to 6.7.1.

= 1.1.3 =
Adds compatibility with language packs for translation.

= 1.1.2 =
Adds compatibility with language packs for translation. Changes the detail sent in JavaScript event epdf_gf_render_page from an integer to an object. Changes tested up to version to 6.4.2.

= 1.1.1 =
Adds comments explaining what pdfjs-dist is and where the unminimized files are available. Changes tested up to version to 6.4.1.

= 1.0.0 =
First version.